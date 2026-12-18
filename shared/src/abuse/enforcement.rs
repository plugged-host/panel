// plugged.host: a committed suspension must also stop the workload on Wings.
use super::{Server, WATCH_TIMEOUT};
use crate::models::ByUuid;
use futures_util::StreamExt;
use uuid::Uuid;
use wings_api::ServerState;

fn offline(state: ServerState) -> bool {
    matches!(state, ServerState::Offline)
}

// Recheck the primary after network calls. Never act on a stale node or a lifted suspension.
async fn current(state: &crate::State, id: Uuid, node: Uuid) -> Result<bool, anyhow::Error> {
    Ok(sqlx::query_scalar(
        "SELECT EXISTS(SELECT 1 FROM servers WHERE uuid=$1 AND node_uuid=$2 AND suspended)",
    )
    .bind(id)
    .bind(node)
    .fetch_one(state.database.write())
    .await?)
}

async fn reconcile(state: &crate::State, id: Uuid) -> Result<(), anyhow::Error> {
    let Some(server) = Server::by_uuid_optional(&state.database, id).await? else {
        return Ok(());
    };
    let node = server.node.uuid;
    if !server.suspended || !current(state, id, node).await? {
        return Ok(());
    }
    let client = server
        .node
        .fetch_cached(&state.database)
        .await?
        .api_client(&state.database)
        .await?;
    // A missed sync can leave an offline workload startable. Verify both properties.
    if let Ok(remote) = client.get_servers_server(id).await
        && remote.is_suspended
        && offline(remote.state)
    {
        return Ok(());
    }
    if !current(state, id, node).await? {
        return Ok(());
    }
    if let Err(err) = server.sync(state).await {
        tracing::warn!(server=%id,"suspension sync failed, checking power separately: {err:#}");
    }
    let remote = client.get_servers_server(id).await?;
    if !offline(remote.state) && current(state, id, node).await? {
        client
            .post_servers_server_power(
                id,
                &wings_api::servers_server_power::post::RequestBody {
                    action: wings_api::ServerPowerAction::Kill,
                    wait_seconds: Some(5),
                },
            )
            .await?;
        let verified = client.get_servers_server(id).await?;
        anyhow::ensure!(
            verified.is_suspended && offline(verified.state),
            "Wings did not confirm shutdown"
        );
    } else {
        anyhow::ensure!(remote.is_suspended, "Wings did not confirm suspension");
    }
    Ok(())
}

pub async fn verify(state: &crate::State, ids: Vec<Uuid>) {
    futures_util::stream::iter(ids)
        .for_each_concurrent(8, |id| async move {
            match tokio::time::timeout(WATCH_TIMEOUT, reconcile(state, id)).await {
                Ok(Ok(())) => {}
                Ok(Err(err)) => {
                    tracing::warn!(server=%id,"will retry suspension enforcement: {err:#}")
                }
                Err(_) => {
                    tracing::warn!(server=%id,"suspension verification timed out, will retry")
                }
            }
        })
        .await;
}

// Local account bans are distinct from a missing central account, which has its own
// restoration and deletion policy. Do not overwrite any existing suspension.
pub async fn local_ban(state: &crate::State, owner: Option<Uuid>) -> Result<(), anyhow::Error> {
    let ids:Vec<Uuid>=sqlx::query_scalar("UPDATE servers s SET suspended=TRUE,suspension_kind='manual',
        suspension_reason='Owner account suspended',suspended_at=NOW()
        FROM users u WHERE u.uuid=s.owner_uuid AND u.suspended AND NOT s.suspended
        AND ($1::uuid IS NULL OR u.uuid=$1)
        AND NOT EXISTS (SELECT 1 FROM user_noprofit_accounts a WHERE a.user_uuid=u.uuid AND (a.user_suspended OR a.deleted IS NOT NULL))
        RETURNING s.uuid")
        .bind(owner).fetch_all(state.database.write()).await?;
    if owner.is_some() {
        verify(state, ids).await;
    }
    Ok(())
}

// Independent of scanner mode: even a manual ban must survive a node outage or a restart.
pub async fn retry(state: &crate::State) -> Result<(), anyhow::Error> {
    // plugged.host: HTTP authorization checks expiry inline. Refresh live Wings sessions too.
    let expired=sqlx::query_scalar::<_,Uuid>("UPDATE server_staff_requests SET status='expired' WHERE status='approved' AND expires<=now() RETURNING staff_uuid").fetch_all(state.database.write()).await?;
    crate::models::node::Node::invalidate_permissions_everywhere(
        &state.database,
        crate::models::node::PermissionsInvalidation {
            users: expired,
            ..Default::default()
        },
    );
    local_ban(state, None).await?;
    sqlx::query("DELETE FROM server_start_queue q USING servers s WHERE q.server_uuid=s.uuid AND s.suspended")
        .execute(state.database.write()).await?;
    let ids=sqlx::query_scalar("SELECT uuid FROM servers WHERE suspended AND (limbo_state IS NULL OR limbo_state='stopped') ORDER BY suspended_at DESC")
        .fetch_all(state.database.write()).await?;
    verify(state, ids).await;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_offline_confirms_shutdown() {
        assert!(offline(ServerState::Offline));
        for state in [
            ServerState::Running,
            ServerState::Starting,
            ServerState::Stopping,
        ] {
            assert!(!offline(state));
        }
    }
}
