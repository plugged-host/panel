//! plugged.host: Edge DSS (Dynamic Stock System) provisioner and reconciler.
//!
//! Lifecycle for an Edge node:
//! 1. First server request in an empty Edge location (or when all ready Edge nodes hit >=90%
//!    or lack capacity) coalesces onto a single `edge_provision_jobs` row per location.
//! 2. Background worker executes: create app → allocate dedicated IPv4 → create DNS A record
//!    → create 500 GB persistent volume → create node row (`pause_percent_override = 90`) →
//!    boot machine with one-time `NodeEnrollment` code → wait for Wings `/api/remote/setup`
//!    → mark node `ready` → fulfill waiting `pending_edge_creates` rows.
//! 3. Any failure cleans up created provider resources and DNS records, and records a safe error.

use super::fly::{
    CreateMachineSpec, EdgeProviderClient, MachineGuest, MachineMount, MachinePort, MachineService,
};
use crate::{
    models::{
        ByUuid, CreatableModel,
        node::{CreateNodeOptions, Node, NodeEnrollment},
    },
    platform::Platform,
    subdomains::cloudflare::Cloudflare,
};
use serde::{Deserialize, Serialize};
use sqlx::Row;
use std::collections::BTreeMap;
use utoipa::ToSchema;

#[derive(Debug, Clone, Serialize, Deserialize, ToSchema)]
pub struct EdgeProvisionJob {
    pub uuid: uuid::Uuid,
    pub location_uuid: uuid::Uuid,
    pub node_uuid: Option<uuid::Uuid>,
    pub state: String,
    pub step: String,
    pub error: Option<String>,
    pub attempts: i32,
    pub created: chrono::DateTime<chrono::Utc>,
    pub updated: chrono::DateTime<chrono::Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EdgeProviderRef {
    pub app: String,
    pub region: String,
    #[serde(default)]
    pub ip: Option<String>,
    #[serde(default)]
    pub ip_id: Option<String>,
    #[serde(default)]
    pub volume_id: Option<String>,
    #[serde(default)]
    pub machine_id: Option<String>,
    #[serde(default)]
    pub domain_zone_id: Option<String>,
    #[serde(default)]
    pub dns_record_id: Option<String>,
    #[serde(default)]
    pub fqdn: Option<String>,
}

/// Lists recent Edge provisioning jobs for the Admin › Nodes › Edge tab.
pub async fn list_jobs(
    database: &crate::database::Database,
    limit: i64,
) -> Result<Vec<EdgeProvisionJob>, sqlx::Error> {
    let rows = sqlx::query(
        r#"
        SELECT uuid, location_uuid, node_uuid, state, step, error, attempts, created, updated
        FROM edge_provision_jobs
        ORDER BY created DESC
        LIMIT $1
        "#,
    )
    .bind(limit.clamp(1, 200))
    .fetch_all(database.read())
    .await?;

    rows.into_iter()
        .map(|row| {
            let created: chrono::NaiveDateTime = row.try_get("created")?;
            let updated: chrono::NaiveDateTime = row.try_get("updated")?;
            Ok(EdgeProvisionJob {
                uuid: row.try_get("uuid")?,
                location_uuid: row.try_get("location_uuid")?,
                node_uuid: row.try_get("node_uuid")?,
                state: row.try_get("state")?,
                step: row.try_get("step")?,
                error: row.try_get("error")?,
                attempts: row.try_get("attempts")?,
                created: created.and_utc(),
                updated: updated.and_utc(),
            })
        })
        .collect()
}

/// Checks whether a single Edge node of the configured size can host a server with the given
/// memory/disk limits (prevents infinite provisioning loops for oversized servers or transfers).
pub fn fits_single_node(
    edge: &crate::settings::edge::AppSettingsEdge,
    memory_mb: i64,
    disk_mb: i64,
) -> Result<(), String> {
    let max_mem = edge.node_memory_mb;
    let max_disk = edge.node_volume_gb as i64 * 1024;
    if memory_mb > max_mem {
        return Err(format!(
            "This server requires {memory_mb} MiB RAM, which exceeds the current Edge node memory ({max_mem} MiB)."
        ));
    }
    if disk_mb > max_disk {
        return Err(format!(
            "This server requires {disk_mb} MiB disk, which exceeds the current Edge node disk ({max_disk} MiB)."
        ));
    }
    Ok(())
}

/// Coalesces concurrent provisioning requests for `location_uuid`: returns an existing
/// `queued`/`running` job if one is already active, otherwise creates a new one.
pub async fn enqueue_node_provision(
    state: &crate::State,
    location_uuid: uuid::Uuid,
    requested_by: Option<uuid::Uuid>,
) -> Result<EdgeProvisionJob, anyhow::Error> {
    let edge = state.settings.get_as(|s| s.edge.clone()).await?;
    if !edge.active() {
        anyhow::bail!("Edge provisioning is not configured");
    }

    // Serialize the lookup and insert across web and task processes.
    let _guard = state
        .cache
        .lock(
            format!("edge_enqueue::{location_uuid}"),
            Some(30),
            Some(5000),
        )
        .await?;
    if edge.max_nodes_per_location > 0 {
        let count: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM nodes WHERE location_uuid = $1 AND platform = 'edge' AND COALESCE(provision_state, 'ready') NOT IN ('failed', 'deleting')",
        )
        .bind(location_uuid)
        .fetch_one(state.database.write())
        .await?;
        let inflight: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM edge_provision_jobs WHERE location_uuid = $1 AND state IN ('queued', 'running')",
        )
        .bind(location_uuid)
        .fetch_one(state.database.write())
        .await?;
        if count + inflight >= edge.max_nodes_per_location as i64 && inflight == 0 {
            anyhow::bail!("maximum Edge nodes reached for this location");
        }
    }

    let existing = sqlx::query(
        r#"
        SELECT uuid, location_uuid, node_uuid, state, step, error, attempts, created, updated
        FROM edge_provision_jobs
        WHERE location_uuid = $1 AND state IN ('queued', 'running')
        ORDER BY created ASC
        LIMIT 1
        "#,
    )
    .bind(location_uuid)
    .fetch_optional(state.database.write())
    .await?;

    if let Some(row) = existing {
        let created: chrono::NaiveDateTime = row.try_get("created")?;
        let updated: chrono::NaiveDateTime = row.try_get("updated")?;
        return Ok(EdgeProvisionJob {
            uuid: row.try_get("uuid")?,
            location_uuid: row.try_get("location_uuid")?,
            node_uuid: row.try_get("node_uuid")?,
            state: row.try_get("state")?,
            step: row.try_get("step")?,
            error: row.try_get("error")?,
            attempts: row.try_get("attempts")?,
            created: created.and_utc(),
            updated: updated.and_utc(),
        });
    }

    let row = sqlx::query(
        r#"
        INSERT INTO edge_provision_jobs (location_uuid, state, step, requested_by)
        VALUES ($1, 'queued', 'queued', $2)
        RETURNING uuid, location_uuid, node_uuid, state, step, error, attempts, created, updated
        "#,
    )
    .bind(location_uuid)
    .bind(requested_by)
    .fetch_one(state.database.write())
    .await?;

    let created: chrono::NaiveDateTime = row.try_get("created")?;
    let updated: chrono::NaiveDateTime = row.try_get("updated")?;
    let job = EdgeProvisionJob {
        uuid: row.try_get("uuid")?,
        location_uuid: row.try_get("location_uuid")?,
        node_uuid: row.try_get("node_uuid")?,
        state: row.try_get("state")?,
        step: row.try_get("step")?,
        error: row.try_get("error")?,
        attempts: row.try_get("attempts")?,
        created: created.and_utc(),
        updated: updated.and_utc(),
    };

    let bg = state.clone();
    let job_uuid = job.uuid;
    tokio::spawn(async move {
        if let Err(err) = run_provision_job(&bg, job_uuid).await {
            tracing::error!(job = %job_uuid, "Edge node provision failed: {err:#}");
        }
    });

    Ok(job)
}

async fn update_job(
    database: &crate::database::Database,
    job_uuid: uuid::Uuid,
    state: &str,
    step: &str,
    node_uuid: Option<uuid::Uuid>,
    error: Option<&str>,
) -> Result<(), sqlx::Error> {
    let changed = sqlx::query(
        r#"
        UPDATE edge_provision_jobs
        SET state = $2, step = $3, node_uuid = COALESCE($4, node_uuid), error = $5, updated = NOW()
        WHERE uuid = $1 AND state = 'running'
        "#,
    )
    .bind(job_uuid)
    .bind(state)
    .bind(step)
    .bind(node_uuid)
    .bind(error)
    .execute(database.write())
    .await?;
    if changed.rows_affected() == 0 {
        return Err(sqlx::Error::RowNotFound);
    }
    Ok(())
}

fn build_services(port_ranges: &str) -> Vec<MachineService> {
    let mut services = vec![
        MachineService {
            protocol: "tcp",
            internal_port: 80,
            ports: vec![MachinePort {
                port: 80,
                handlers: vec![],
            }],
        },
        MachineService {
            protocol: "tcp",
            internal_port: 443,
            ports: vec![MachinePort {
                port: 443,
                handlers: vec![],
            }],
        },
        MachineService {
            protocol: "tcp",
            internal_port: 2022,
            ports: vec![MachinePort {
                port: 2022,
                handlers: vec![],
            }],
        },
        MachineService {
            protocol: "tcp",
            internal_port: 8080,
            ports: vec![MachinePort {
                port: 8080,
                handlers: vec![],
            }],
        },
    ];

    if let Ok(ranges) = crate::allocations::parse_ranges(port_ranges) {
        // Keep port exposure bounded safely per Machine service list.
        let mut added = 0usize;
        for (start, end) in ranges {
            for port in start..=end {
                if added >= crate::allocations::EDGE_MAX_EXPOSED_PORTS {
                    break;
                }
                services.push(MachineService {
                    protocol: "tcp",
                    internal_port: port,
                    ports: vec![MachinePort {
                        port,
                        handlers: vec![],
                    }],
                });
                services.push(MachineService {
                    protocol: "udp",
                    internal_port: port,
                    ports: vec![MachinePort {
                        port,
                        handlers: vec![],
                    }],
                });
                added += 1;
            }
        }
    }

    services
}

/// Runs a single provisioning job end-to-end with rollback on failure.
pub async fn run_provision_job(
    state: &crate::State,
    job_uuid: uuid::Uuid,
) -> Result<(), anyhow::Error> {
    let claimed = sqlx::query(
        r#"
        UPDATE edge_provision_jobs
        SET state = 'running', step = 'preparing', attempts = attempts + 1, updated = NOW()
        WHERE uuid = $1 AND state = 'queued'
        RETURNING location_uuid
        "#,
    )
    .bind(job_uuid)
    .fetch_optional(state.database.write())
    .await?;

    let Some(row) = claimed else {
        return Ok(());
    };
    let location_uuid: uuid::Uuid = row.try_get("location_uuid")?;

    let result = execute_provision(state, job_uuid, location_uuid).await;
    if let Err(err) = result {
        let msg = format!("{err:#}");
        if msg.to_ascii_lowercase().contains("is deprecated") {
            sqlx::query("UPDATE locations SET enabled = FALSE, public = FALSE WHERE uuid = $1 AND platform = 'edge'")
                .bind(location_uuid)
                .execute(state.database.write())
                .await
                .ok();
            tracing::warn!(location = %location_uuid, "auto-disabled deprecated Edge location");
        }
        update_job(
            &state.database,
            job_uuid,
            "failed",
            "failed",
            None,
            Some(&msg),
        )
        .await
        .ok();
        sqlx::query(
            r#"
            UPDATE pending_edge_creates
            SET state = 'failed', error = 'Edge capacity could not be prepared right now. Please try again shortly.', updated = NOW()
            WHERE job_uuid = $1 AND state='waiting' AND EXISTS (SELECT FROM edge_provision_jobs WHERE uuid=$1 AND state='failed')
            "#,
        )
        .bind(job_uuid)
        .execute(state.database.write())
        .await
        .ok();
        return Err(err);
    }

    Ok(())
}

fn country_prefix(flag: Option<&str>, region: &str) -> String {
    let valid_cc = |s: &str| {
        let lower = s.trim().to_ascii_lowercase();
        (lower.len() == 2 && lower.chars().all(|c| c.is_ascii_alphabetic()) && lower != "un")
            .then_some(lower)
    };
    if let Some(f) = flag.and_then(valid_cc) {
        return f;
    }
    let described = super::regions::describe(region, None);
    if let Some(f) = valid_cc(&described.flag) {
        return f;
    }
    let fallback: String = region
        .trim()
        .to_ascii_lowercase()
        .chars()
        .filter(|c| c.is_ascii_alphabetic())
        .take(2)
        .collect();
    if fallback.len() == 2 {
        fallback
    } else {
        "edge".into()
    }
}

fn collect_used_indices(
    names: impl IntoIterator<Item = String>,
    prefix: &str,
    domain_name: &str,
) -> std::collections::BTreeSet<u32> {
    let suffix = format!(".{}", domain_name.trim().to_ascii_lowercase());
    let mut used = std::collections::BTreeSet::new();
    for raw in names {
        let lower = raw.trim().to_ascii_lowercase();
        let label = lower.strip_suffix(&suffix).unwrap_or(&lower);
        if let Some(rest) = label.strip_prefix(prefix)
            && !rest.is_empty()
            && rest.chars().all(|c| c.is_ascii_digit())
            && let Ok(n) = rest.parse::<u32>()
            && n > 0
        {
            used.insert(n);
        }
    }
    used
}

fn next_free_index(used: &std::collections::BTreeSet<u32>, start: u32) -> u32 {
    let mut candidate = start.max(1);
    while used.contains(&candidate) {
        candidate += 1;
    }
    candidate
}

async fn allocate_node_name(
    state: &crate::State,
    cf: &Cloudflare<'_>,
    zone_id: &str,
    domain_name: &str,
    prefix: &str,
) -> Result<(String, String), anyhow::Error> {
    let rows = sqlx::query(
        r#"
        SELECT name, sftp_host, provider_ref->>'fqdn' AS fqdn
        FROM nodes
        "#,
    )
    .fetch_all(state.database.write())
    .await?;

    let mut names = Vec::with_capacity(rows.len() * 3);
    for row in rows {
        if let Ok(name) = row.try_get::<String, _>("name") {
            names.push(name);
        }
        if let Ok(Some(host)) = row.try_get::<Option<String>, _>("sftp_host") {
            names.push(host);
        }
        if let Ok(Some(fqdn)) = row.try_get::<Option<String>, _>("fqdn") {
            names.push(fqdn);
        }
    }

    let mut used = collect_used_indices(names, prefix, domain_name);
    let mut candidate = next_free_index(&used, 1);

    for _ in 0..200 {
        let node_name = format!("{prefix}{candidate}");
        let fqdn = format!("{node_name}.{domain_name}");
        let existing = cf
            .records(zone_id, &fqdn, None)
            .await
            .map_err(|err| anyhow::anyhow!("DNS lookup failed while naming Edge node: {err}"))?;
        if existing.is_empty() {
            return Ok((node_name, fqdn));
        }
        used.insert(candidate);
        candidate = next_free_index(&used, candidate + 1);
    }

    anyhow::bail!("could not allocate a free {prefix}<n>.{domain_name} hostname for Edge node")
}

async fn execute_provision(
    state: &crate::State,
    job_uuid: uuid::Uuid,
    location_uuid: uuid::Uuid,
) -> Result<(), anyhow::Error> {
    let (edge, panel_url) = state
        .settings
        .get_as(|s| (s.edge.clone(), s.app.url.clone()))
        .await?;

    let token = edge
        .api_token
        .as_deref()
        .filter(|s| !s.is_empty())
        .ok_or_else(|| anyhow::anyhow!("Edge API token is missing"))?;
    if edge.node_image.trim().is_empty() {
        anyhow::bail!("Edge node image is not configured");
    }
    let domain_uuid = edge
        .node_domain_uuid
        .ok_or_else(|| anyhow::anyhow!("Edge node domain is not configured"))?;
    let cf_token = crate::subdomains::domain_token(state, domain_uuid)
        .await?
        .ok_or_else(|| anyhow::anyhow!("Cloudflare API token is required for Edge DNS records"))?;

    let domain_row = sqlx::query("SELECT name, zone_id FROM domains WHERE uuid = $1")
        .bind(domain_uuid)
        .fetch_optional(state.database.read())
        .await?
        .ok_or_else(|| anyhow::anyhow!("Configured Edge node domain no longer exists"))?;
    let domain_name: String = domain_row.try_get("name")?;
    let zone_id: String = domain_row
        .try_get::<Option<String>, _>("zone_id")?
        .ok_or_else(|| {
            anyhow::anyhow!("Configured Edge node domain is not linked to a DNS zone")
        })?;

    let loc_row =
        sqlx::query("SELECT name, platform, provider_region, flag FROM locations WHERE uuid = $1")
            .bind(location_uuid)
            .fetch_one(state.database.read())
            .await?;
    let platform = Platform::parse(loc_row.try_get::<String, _>("platform")?.as_str());
    if platform != Platform::Edge {
        anyhow::bail!("Location is not an Edge location");
    }
    let region: String = loc_row
        .try_get::<Option<String>, _>("provider_region")?
        .ok_or_else(|| anyhow::anyhow!("Edge location is missing provider region"))?;
    let flag: Option<String> = loc_row.try_get("flag").ok().flatten();

    let http = reqwest::Client::new();
    let provider = EdgeProviderClient::new(&http, token);
    let cf = Cloudflare::new(&http, &cf_token);

    let prefix = country_prefix(flag.as_deref(), &region);
    let (node_name, fqdn) = allocate_node_name(state, &cf, &zone_id, &domain_name, &prefix).await?;

    // Keep provider app name globally unique across the cloud account.
    let short_id = &job_uuid.simple().to_string()[..8];
    let app_name = format!("{}-{}-{}", edge.app_prefix, region, short_id);

    let mut pref = EdgeProviderRef {
        app: app_name.clone(),
        region: region.clone(),
        ip: None,
        ip_id: None,
        volume_id: None,
        machine_id: None,
        domain_zone_id: Some(zone_id.clone()),
        dns_record_id: None,
        fqdn: Some(fqdn.clone()),
    };

    let cleanup = |http: reqwest::Client,
                   token: String,
                   cf_token: String,
                   pref: EdgeProviderRef| async move {
        let provider = EdgeProviderClient::new(&http, &token);
        let cf = Cloudflare::new(&http, &cf_token);
        if let (Some(zone), Some(rec)) = (&pref.domain_zone_id, &pref.dns_record_id) {
            let _ = cf.delete(zone, rec).await;
        }
        let _ = provider.delete_app(&pref.app).await;
    };

    // 1. Create isolated app for dedicated IPv4 ownership
    update_job(
        &state.database,
        job_uuid,
        "running",
        "creating_app",
        None,
        None,
    )
    .await?;
    if let Err(err) = provider.create_app(&app_name, &edge.org_slug).await {
        return Err(err);
    }

    // 2. Allocate dedicated IPv4
    update_job(
        &state.database,
        job_uuid,
        "running",
        "allocating_ip",
        None,
        None,
    )
    .await?;
    let ip = match provider.allocate_dedicated_ipv4(&app_name).await {
        Ok(ip) => ip,
        Err(err) => {
            cleanup(http.clone(), token.into(), cf_token.clone(), pref).await;
            return Err(err);
        }
    };
    pref.ip = Some(ip.address.clone());
    pref.ip_id = (!ip.id.is_empty()).then_some(ip.id);

    // 3. Create Cloudflare DNS A record (DNS-only so Wings + game ports hit IP directly)
    update_job(
        &state.database,
        job_uuid,
        "running",
        "creating_dns",
        None,
        None,
    )
    .await?;
    let record = match cf
        .create(
            &zone_id,
            &serde_json::json!({
                "type": "A",
                "name": fqdn,
                "content": ip.address,
                "ttl": 1,
                "proxied": false,
                "comment": format!("plugged.host Edge node {node_name}"),
            }),
        )
        .await
    {
        Ok(rec) => rec,
        Err(err) => {
            cleanup(http.clone(), token.into(), cf_token.clone(), pref).await;
            return Err(anyhow::anyhow!("DNS record creation failed: {err}"));
        }
    };
    pref.dns_record_id = Some(record.id);

    // 4. Create persistent NVMe volume (500 GB default)
    update_job(
        &state.database,
        job_uuid,
        "running",
        "creating_volume",
        None,
        None,
    )
    .await?;
    let vol = match provider
        .create_volume(&app_name, "edge_data", &region, edge.node_volume_gb)
        .await
    {
        Ok(vol) => vol,
        Err(err) => {
            cleanup(http.clone(), token.into(), cf_token.clone(), pref).await;
            return Err(err);
        }
    };
    pref.volume_id = Some(vol.id.clone());

    // 5. Create panel node record (disabled until Wings enrolls, 90% pause override)
    let node_url = format!("https://{fqdn}:8080");
    let usable_memory = (edge.node_memory_mb * 9) / 10;
    let usable_disk = ((edge.node_volume_gb as i64 * 1024) * 9) / 10;
    let node = match Node::create(
        state,
        CreateNodeOptions {
            location_uuid,
            backup_configuration_uuid: None,
            name: node_name.clone().into(),
            description: Some("Auto-provisioned Edge node".into()),
            deployment_enabled: false,
            maintenance_enabled: false,
            public_url: Some(node_url.clone().into()),
            url: node_url.into(),
            sftp_host: Some(fqdn.clone().into()),
            sftp_port: 2022,
            memory: usable_memory,
            disk: usable_disk,
            role: "game".into(),
            tags: vec!["edge".into()],
            srv_target: Some(fqdn.clone().into()),
            cpu_model: None,
            memory_type: None,
        },
    )
    .await
    {
        Ok(node) => node,
        Err(err) => {
            cleanup(http.clone(), token.into(), cf_token.clone(), pref).await;
            return Err(anyhow::anyhow!("Failed to create Edge node row: {err}"));
        }
    };

    sqlx::query(
        r#"
        UPDATE nodes
        SET platform = 'edge',
            provider_ref = $2,
            provision_state = 'booting',
            pause_percent_override = $3
        WHERE uuid = $1
        "#,
    )
    .bind(node.uuid)
    .bind(serde_json::to_value(&pref)?)
    .bind(edge.pause_percent)
    .execute(state.database.write())
    .await?;

    // Seed allocations from Edge port range
    if let Ok(ranges) = crate::allocations::parse_ranges(&edge.port_ranges) {
        let mut ports = Vec::new();
        for (start, end) in ranges {
            for port in start..=end {
                if ports.len() >= 100 {
                    break;
                }
                ports.push(port as i32);
            }
        }
        if !ports.is_empty() {
            sqlx::query(
                r#"
                INSERT INTO node_allocations (node_uuid, ip, port, ip_alias)
                SELECT $1, '0.0.0.0'::inet, p, $2
                FROM UNNEST($3::int[]) AS p
                ON CONFLICT DO NOTHING
                "#,
            )
            .bind(node.uuid)
            .bind(&fqdn)
            .bind(&ports)
            .execute(state.database.write())
            .await?;
        }
    }

    let (enroll_code, _) =
        NodeEnrollment::create(state, &node, Some(panel_url.as_str()), true).await?;

    // 6. Boot machine with enrollment code
    update_job(
        &state.database,
        job_uuid,
        "running",
        "booting",
        Some(node.uuid),
        None,
    )
    .await?;
    let mut env = BTreeMap::new();
    env.insert("PANEL_URL".into(), panel_url.trim_end_matches('/').into());
    env.insert("NODE_DOMAIN".into(), fqdn.clone());
    env.insert("ENROLL_CODE".into(), enroll_code);

    let machine = match provider
        .create_machine(
            &app_name,
            &CreateMachineSpec {
                name: node_name,
                region: region.clone(),
                image: edge.node_image.to_string(),
                guest: MachineGuest {
                    cpu_kind: edge.node_cpu_kind.to_string(),
                    cpus: edge.node_vcpus,
                    memory_mb: edge.node_memory_mb,
                },
                env,
                mounts: vec![MachineMount {
                    volume: vol.id.clone(),
                    path: "/data".into(),
                }],
                services: build_services(&edge.port_ranges),
            },
        )
        .await
    {
        Ok(m) => m,
        Err(err) => {
            sqlx::query("DELETE FROM nodes WHERE uuid = $1 AND platform = 'edge' AND NOT EXISTS (SELECT 1 FROM servers WHERE node_uuid = $1)")
                .bind(node.uuid)
                .execute(state.database.write())
                .await
                .ok();
            Node::invalidate_cached(&state.database, node.uuid).await;
            cleanup(http.clone(), token.into(), cf_token.clone(), pref).await;
            return Err(err);
        }
    };
    pref.machine_id = Some(machine.id);
    sqlx::query(
        "UPDATE nodes SET provider_ref = $2, provision_state = 'enrolling' WHERE uuid = $1",
    )
    .bind(node.uuid)
    .bind(serde_json::to_value(&pref)?)
    .execute(state.database.write())
    .await?;

    // 7. Wait for Wings enrollment & /api/remote/setup completion (up to 6 minutes)
    update_job(
        &state.database,
        job_uuid,
        "running",
        "enrolling",
        Some(node.uuid),
        None,
    )
    .await?;
    let mut ready = false;
    for _ in 0..72 {
        tokio::time::sleep(std::time::Duration::from_secs(5)).await;
        let enabled: bool =
            sqlx::query_scalar("SELECT deployment_enabled FROM nodes WHERE uuid = $1")
                .bind(node.uuid)
                .fetch_optional(state.database.write())
                .await?
                .unwrap_or(false);
        if enabled {
            ready = true;
            break;
        }
    }

    if !ready {
        let removed = sqlx::query(
            "DELETE FROM nodes WHERE uuid=$1 AND platform='edge'
            AND provision_state='enrolling' AND NOT deployment_enabled AND NOT maintenance_enabled
            AND NOT EXISTS (SELECT FROM servers WHERE node_uuid=$1)
            AND EXISTS (SELECT FROM edge_provision_jobs WHERE uuid=$2 AND state='running')",
        )
        .bind(node.uuid)
        .bind(job_uuid)
        .execute(state.database.write())
        .await?;
        if removed.rows_affected() == 1 {
            Node::invalidate_cached(&state.database, node.uuid).await;
            cleanup(http.clone(), token.into(), cf_token.clone(), pref).await;
        } else if sqlx::query_scalar::<_, bool>(
            "SELECT deployment_enabled FROM nodes WHERE uuid=$1",
        )
        .bind(node.uuid)
        .fetch_optional(state.database.write())
        .await?
        .unwrap_or(false)
        {
            ready = true;
        }
    }
    if !ready {
        anyhow::bail!("Edge node did not finish enrollment in time");
    }

    sqlx::query(
        "UPDATE nodes SET provision_state = 'ready', provision_error = NULL WHERE uuid = $1",
    )
    .bind(node.uuid)
    .execute(state.database.write())
    .await?;
    Node::invalidate_cached(&state.database, node.uuid).await;
    update_job(
        &state.database,
        job_uuid,
        "ready",
        "ready",
        Some(node.uuid),
        None,
    )
    .await?;

    // Fulfill any pending server creates waiting on this job
    fulfill_pending_creates(state, job_uuid).await;
    Ok(())
}

/// Completes servers queued behind a cold Edge provision job.
pub(super) async fn fulfill_pending_creates(state: &crate::State, job_uuid: uuid::Uuid) {
    let rows = match sqlx::query(
        "SELECT uuid, user_uuid, payload FROM pending_edge_creates WHERE job_uuid = $1 AND state = 'waiting' ORDER BY created ASC",
    )
    .bind(job_uuid)
    .fetch_all(state.database.write())
    .await
    {
        Ok(rows) => rows,
        Err(err) => {
            tracing::warn!(job = %job_uuid, "failed to load pending Edge creates: {err:#}");
            return;
        }
    };

    for row in rows {
        let pending_uuid: uuid::Uuid = match row.try_get("uuid") {
            Ok(v) => v,
            Err(_) => continue,
        };
        let user_uuid: uuid::Uuid = match row.try_get("user_uuid") {
            Ok(v) => v,
            Err(_) => continue,
        };
        let payload: serde_json::Value = match row.try_get("payload") {
            Ok(v) => v,
            Err(_) => continue,
        };

        let claim = sqlx::query(
            "UPDATE pending_edge_creates SET state='creating',updated=NOW()
            WHERE uuid=$1 AND state='waiting' AND created>NOW()-interval '10 minutes'
            AND EXISTS (SELECT FROM edge_provision_jobs WHERE uuid=$2 AND state='ready')",
        )
        .bind(pending_uuid)
        .bind(job_uuid)
        .execute(state.database.write())
        .await;
        if !matches!(claim,Ok(ref result) if result.rows_affected()==1) {
            continue;
        }

        let created = async {
            let user = crate::models::user::User::by_uuid(&state.database, user_uuid).await?;
            let req = crate::server_creation::CreateRequest::from_json(&payload)?;
            crate::server_creation::create_inner_ready(state, &user, req, pending_uuid).await
        }
        .await;

        match created {
            Ok(server) => {
                sqlx::query(
                    "UPDATE pending_edge_creates SET state = 'ready', server_uuid = $2, error = NULL, updated = NOW() WHERE uuid = $1 AND state='creating'",
                )
                .bind(pending_uuid)
                .bind(server.uuid)
                .execute(state.database.write())
                .await
                .ok();
            }
            Err(err) => {
                sqlx::query(
                    "UPDATE pending_edge_creates SET state = CASE WHEN server_uuid IS NULL THEN 'failed' ELSE 'ready' END, error = CASE WHEN server_uuid IS NULL THEN $2 END, updated = NOW() WHERE uuid = $1 AND state='creating'",
                )
                .bind(pending_uuid)
                .bind(err.to_string())
                .execute(state.database.write())
                .await
                .ok();
            }
        }
    }
}

/// Removes an Edge node's provider app, dedicated IPv4, volume, DNS record, and panel row.
pub async fn destroy_node(
    state: &crate::State,
    node_uuid: uuid::Uuid,
) -> Result<(), anyhow::Error> {
    let server_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM servers WHERE node_uuid = $1")
        .bind(node_uuid)
        .fetch_one(state.database.write())
        .await?;
    if server_count > 0 {
        anyhow::bail!("cannot destroy an Edge node that still hosts servers");
    }

    let edge = state.settings.get_as(|s| s.edge.clone()).await?;
    let cf_token = match edge.node_domain_uuid {
        Some(domain_uuid) => crate::subdomains::domain_token(state, domain_uuid)
            .await
            .ok()
            .flatten(),
        None => {
            state
                .settings
                .get_as(|s| s.subdomains.cloudflare_token.clone().map(String::from))
                .await?
        }
    };

    let pref_json: Option<serde_json::Value> =
        sqlx::query_scalar("SELECT provider_ref FROM nodes WHERE uuid = $1 AND platform = 'edge'")
            .bind(node_uuid)
            .fetch_optional(state.database.write())
            .await?
            .flatten();

    if let Some(pref_json) = pref_json
        && let Ok(pref) = serde_json::from_value::<EdgeProviderRef>(pref_json)
    {
        let http = reqwest::Client::new();
        if let (Some(cf_token), Some(zone), Some(rec)) = (
            cf_token.as_deref().filter(|s| !s.is_empty()),
            pref.domain_zone_id.as_deref(),
            pref.dns_record_id.as_deref(),
        ) {
            let _ = Cloudflare::new(&http, cf_token).delete(zone, rec).await;
        }
        if let Some(token) = edge.api_token.as_deref().filter(|s| !s.is_empty()) {
            let _ = EdgeProviderClient::new(&http, token)
                .delete_app(&pref.app)
                .await;
        }
    }

    sqlx::query("DELETE FROM nodes WHERE uuid = $1 AND platform = 'edge'")
        .bind(node_uuid)
        .execute(state.database.write())
        .await?;
    Node::invalidate_cached(&state.database, node_uuid).await;
    Ok(())
}

/// Periodic DSS maintenance: tracks empty nodes, optional idle reap, and proactive scale-out
/// when every ready node in an Edge location is paused/full (at 90%).
pub async fn reconcile(state: &crate::State) -> Result<(), anyhow::Error> {
    super::recovery::reconcile(state).await?;
    let edge = state.settings.get_as(|s| s.edge.clone()).await?;
    if !edge.active() {
        return Ok(());
    }

    if let Some(token) = edge.api_token.as_deref() {
        let bg = state.clone();
        let token = token.to_string();
        tokio::spawn(async move {
            if let Err(err) = super::recovery::machines(&bg, &token).await {
                tracing::warn!("Edge machine check failed: {err}");
            }
        });
    }
    // Track empty_since timestamps
    sqlx::query(
        r#"
        UPDATE nodes
        SET empty_since = CASE
            WHEN EXISTS (SELECT 1 FROM servers WHERE servers.node_uuid = nodes.uuid) THEN NULL
            ELSE COALESCE(empty_since, NOW())
        END
        WHERE platform = 'edge' AND provision_state = 'ready'
        "#,
    )
    .execute(state.database.write())
    .await?;

    // Optional idle reap (default 0 = off)
    if edge.idle_reap_minutes > 0 {
        let idle: Vec<uuid::Uuid> = sqlx::query_scalar(
            r#"
            SELECT uuid FROM nodes
            WHERE platform = 'edge'
              AND provision_state = 'ready'
              AND empty_since IS NOT NULL
              AND empty_since < NOW() - make_interval(mins => $1)
              AND NOT EXISTS (SELECT 1 FROM servers WHERE servers.node_uuid = nodes.uuid)
            "#,
        )
        .bind(edge.idle_reap_minutes)
        .fetch_all(state.database.write())
        .await?;

        for node_uuid in idle {
            if let Err(err) = destroy_node(state, node_uuid).await {
                tracing::warn!(node = %node_uuid, "idle Edge node reap failed: {err:#}");
            }
        }
    }

    // Proactive DSS scale-out: if an Edge location has >=1 ready node and ALL ready nodes
    // are paused (e.g. >=90%), queue the next node automatically.
    let saturated: Vec<uuid::Uuid> = sqlx::query_scalar(
        r#"
        SELECT locations.uuid
        FROM locations
        WHERE locations.platform = 'edge'
          AND locations.enabled
          AND EXISTS (
              SELECT 1 FROM nodes
              WHERE nodes.location_uuid = locations.uuid
                AND nodes.platform = 'edge'
                AND nodes.provision_state = 'ready'
          )
          AND NOT EXISTS (
              SELECT 1 FROM nodes
              WHERE nodes.location_uuid = locations.uuid
                AND nodes.platform = 'edge'
                AND nodes.provision_state = 'ready'
                AND nodes.deployment_enabled
                AND NOT nodes.maintenance_enabled
                AND NOT nodes.deployment_paused
          )
          AND NOT EXISTS (
              SELECT 1 FROM edge_provision_jobs
              WHERE edge_provision_jobs.location_uuid = locations.uuid
                AND edge_provision_jobs.state IN ('queued', 'running')
          )
        "#,
    )
    .fetch_all(state.database.read())
    .await?;

    for location_uuid in saturated {
        if let Err(err) = enqueue_node_provision(state, location_uuid, None).await {
            tracing::warn!(location = %location_uuid, "proactive Edge scale-out skipped: {err:#}");
        }
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn country_prefix_uses_flag_or_region_fallback() {
        assert_eq!(country_prefix(Some("sg"), "sin"), "sg");
        assert_eq!(country_prefix(Some("US"), "iad"), "us");
        assert_eq!(country_prefix(Some("un"), "zzz"), "zz");
        assert_eq!(country_prefix(None, "fra"), "de");
        assert_eq!(country_prefix(None, "sin"), "sg");
        assert_eq!(country_prefix(None, "iad"), "us");
    }

    #[test]
    fn next_free_index_skips_core_and_fqdn_collisions() {
        let used = collect_used_indices(
            vec![
                "fr1".into(),
                "fr2".into(),
                "fr3.plugged.host".into(),
                "FR4".into(),
                "pl1".into(),
                "sg1".into(),
                "edge-sin-6705285c".into(),
            ],
            "fr",
            "plugged.host",
        );
        assert_eq!(next_free_index(&used, 1), 5);

        let sg_used = collect_used_indices(
            vec!["sg1.plugged.host".into(), "sg3".into()],
            "sg",
            "plugged.host",
        );
        assert_eq!(next_free_index(&sg_used, 1), 2);
    }
}
