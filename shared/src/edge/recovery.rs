//! plugged.host: reconcile durable work after panel restarts without replaying server creation.
use crate::models::{ByUuid, node::Node};
use sqlx::Row;
use uuid::Uuid;

pub(super) async fn reconcile(state: &crate::State) -> anyhow::Result<()> {
    let db = state.database.write();
    // A one-shot setup callback can be lost. Require recent authenticated Wings stats,
    // a known machine, seeded ports and the same capacity reserve as remote/setup.
    let enrolled: Vec<Uuid> = sqlx::query_scalar(
        "UPDATE nodes n SET deployment_enabled=true, memory=(t.memory_total/1048576)*9/10,
            disk=((t.disk_total-t.disk_used)/1048576)*9/10
         FROM edge_provision_jobs j,node_telemetry t
         WHERE j.node_uuid=n.uuid AND j.state='running' AND j.step='enrolling'
         AND j.updated<NOW()-interval '3 minutes' AND n.platform='edge' AND n.role='game'
         AND n.provision_state='enrolling' AND n.provider_ref->>'machine_id' IS NOT NULL
         AND NOT n.deployment_enabled AND NOT n.maintenance_enabled AND NOT n.deployment_paused
         AND t.node_uuid=n.uuid AND t.reachable AND t.last_reachable>NOW()-interval '90 seconds'
         AND t.memory_total>=2097152 AND t.disk_total-t.disk_used>=2097152
         AND EXISTS (SELECT FROM node_allocations WHERE node_uuid=n.uuid)
         AND NOT EXISTS (SELECT FROM servers WHERE node_uuid=n.uuid) RETURNING n.uuid",
    )
    .fetch_all(db)
    .await?;
    for id in enrolled {
        Node::invalidate_cached(&state.database, id).await;
    }
    // The setup callback can commit immediately before the provisioning worker exits.
    let ready: Vec<Uuid> = sqlx::query_scalar(
        "UPDATE nodes n SET provision_state='ready', provision_error=NULL
         FROM edge_provision_jobs j WHERE j.node_uuid=n.uuid AND j.state='running'
         AND j.step IN ('booting','enrolling') AND n.platform='edge'
         AND n.provision_state IN ('booting','enrolling') AND n.deployment_enabled
         AND j.updated < NOW()-interval '7 minutes' RETURNING n.uuid",
    )
    .fetch_all(db)
    .await?;
    for id in ready {
        Node::invalidate_cached(&state.database, id).await;
    }
    sqlx::query(
        "UPDATE edge_provision_jobs j SET state='ready',step='ready',error=NULL,updated=NOW()
        FROM nodes n WHERE n.uuid=j.node_uuid AND n.platform='edge' AND n.provision_state='ready'
        AND j.state='running' AND j.updated < NOW()-interval '7 minutes'",
    )
    .execute(db)
    .await?;
    // Quarantine incomplete machines. Never destroy provider resources in the watchdog.
    sqlx::query("WITH stale AS (
        UPDATE edge_provision_jobs SET state='failed',step='failed',error='Provisioning timed out',updated=NOW()
        WHERE state IN ('queued','running') AND updated < NOW()-interval '8 minutes'
        RETURNING node_uuid)
        UPDATE nodes SET provision_state='failed',provision_error='Provisioning timed out'
        WHERE uuid IN (SELECT node_uuid FROM stale) AND platform='edge'
        AND provision_state IN ('booting','enrolling') AND NOT deployment_enabled")
        .execute(db).await?;
    sqlx::query("UPDATE pending_edge_creates p SET
        state=CASE WHEN server_uuid IS NULL THEN 'failed' ELSE 'ready' END,
        error=CASE WHEN server_uuid IS NULL THEN 'Deployment expired or capacity unavailable. Please try again.' END,
        updated=NOW() FROM edge_provision_jobs j WHERE p.job_uuid=j.uuid AND
        ((p.state='waiting' AND (j.state='failed' OR p.created <= NOW()-interval '10 minutes'))
        OR (p.state='creating' AND p.updated <= NOW()-interval '2 minutes'))")
        .execute(db).await?;
    let jobs: Vec<Uuid> = sqlx::query_scalar("SELECT DISTINCT j.uuid FROM edge_provision_jobs j
        JOIN pending_edge_creates p ON p.job_uuid=j.uuid WHERE j.state='ready' AND p.state='waiting'")
        .fetch_all(db).await?;
    for id in jobs {
        let bg = state.clone();
        tokio::spawn(async move {
            super::provisioner::fulfill_pending_creates(&bg, id).await;
        });
    }
    Ok(())
}

pub(super) async fn machines(state: &crate::State, token: &str) -> anyhow::Result<()> {
    let rows=sqlx::query("SELECT n.uuid,n.provider_ref->>'app' AS app,n.provider_ref->>'machine_id' AS machine
        FROM nodes n JOIN node_telemetry t ON t.node_uuid=n.uuid
        WHERE n.platform='edge' AND n.provision_state='ready' AND NOT n.maintenance_enabled
        AND n.provider_ref->>'machine_id' IS NOT NULL AND n.provider_ref->>'app' IS NOT NULL
        AND NOT t.reachable AND t.consecutive_failures>=3 AND t.sampled>NOW()-interval '2 minutes'
        AND COALESCE(t.last_reachable,n.created)<NOW()-interval '3 minutes'
        AND EXISTS (SELECT FROM node_telemetry other_node JOIN nodes peer ON peer.uuid=other_node.node_uuid
            WHERE peer.platform='edge' AND other_node.reachable AND other_node.sampled>NOW()-interval '2 minutes')
        ORDER BY t.last_reachable NULLS FIRST").fetch_all(state.database.write()).await?;
    let http = reqwest::Client::new();
    let provider = super::fly::EdgeProviderClient::new(&http, token);
    for row in rows {
        let id: Uuid = row.try_get("uuid")?;
        let key = format!("edge_recovery::{id}");
        let Ok(_lock) = state
            .cache
            .lock(format!("{key}::lock"), Some(90), Some(100))
            .await
        else {
            continue;
        };
        if state.cache.get::<bool>(&key).await?.is_some() {
            continue;
        }
        let Some(node) = Node::by_uuid_optional(&state.database, id).await? else {
            continue;
        };
        if node.maintenance_enabled
            || crate::node_telemetry::probe(&state.database, &node)
                .await
                .0
                .reachable
        {
            continue;
        }
        let app: String = row.try_get("app")?;
        let machine: String = row.try_get("machine")?;
        state.cache.set(&key, 1800, &true).await?;
        if let Err(err) = provider.recover(&app, &machine).await {
            tracing::warn!(node=%id, "Edge recovery failed: {err}");
        }
        // Limit the impact of a regional network failure.
        break;
    }
    Ok(())
}
