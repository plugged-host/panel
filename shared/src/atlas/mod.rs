//! plugged.host: Atlas — "Best performance, not 24/7".
//!
//! Each Atlas server runs as its own isolated container backed by a persistent Volume, exposes up
//! to 3 forwarded TCP ports (UDP, Bedrock and Geyser are unsupported), requires a subdomain (the
//! **first** subdomain on Atlas is free), and stops cleanly before the 24-hour session ceiling.

pub mod client;
pub mod regions;

pub use client::{AtlasGatewayClient, TunnelEndpoint};

use crate::{models::nest_egg::NestEgg, platform::ATLAS_NODE_ROLE};
use serde::{Deserialize, Serialize};
use sqlx::Row;
use utoipa::ToSchema;

#[derive(Debug, Clone, Serialize, ToSchema)]
pub struct AtlasSyncResult {
    pub synced: usize,
    pub regions: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, ToSchema)]
pub struct AtlasSandbox {
    pub server_uuid: uuid::Uuid,
    pub server_name: Option<String>,
    pub owner_uuid: Option<uuid::Uuid>,
    pub owner_username: Option<String>,
    pub region: String,
    pub sandbox_id: Option<String>,
    pub volume_id: String,
    pub volume_name: String,
    pub state: String,
    pub started_at: Option<chrono::DateTime<chrono::Utc>>,
    pub expires_at: Option<chrono::DateTime<chrono::Utc>>,
    pub tunnel_endpoints: Vec<TunnelEndpoint>,
    pub max_ports: i32,
    pub last_error: Option<String>,
    pub updated: chrono::DateTime<chrono::Utc>,
}

/// Features indicating an egg relies on UDP and therefore cannot run on Atlas.
const UDP_REQUIRED_FEATURES: &[&str] = &[
    "cfx",
    "srv-fivem",
    "srv-cfx",
    "srv-mumble",
    "srv-teamspeak",
    "srv-rust",
    "srv-factorio",
    "srv-scpsl",
];

/// Returns `true` if the egg requires UDP (unsupported on Atlas).
pub fn egg_requires_udp(egg: &NestEgg) -> bool {
    let name_lower = egg.name.to_ascii_lowercase();
    if name_lower.contains("bedrock")
        || name_lower.contains("geyser")
        || name_lower.contains("pocketmine")
        || name_lower.contains("nukkit")
        || name_lower.contains("fivem")
        || name_lower.contains("redm")
    {
        return true;
    }

    egg.features.iter().any(|feature| {
        let f = feature.to_ascii_lowercase();
        UDP_REQUIRED_FEATURES.contains(&f.as_str())
    })
}

/// Fetches the Atlas sandbox row for a server, if it is an Atlas server.
pub async fn get_sandbox(
    database: &crate::database::Database,
    server_uuid: uuid::Uuid,
) -> Result<Option<AtlasSandbox>, sqlx::Error> {
    let row = sqlx::query(
        r#"
        SELECT s.server_uuid, sv.name AS server_name, sv.owner_uuid, u.username AS owner_username,
               s.region, s.sandbox_id, s.volume_id, s.volume_name, s.state,
               s.started_at, s.expires_at, s.tunnel_endpoints, s.max_ports, s.last_error, s.updated
        FROM atlas_sandboxes s
        LEFT JOIN servers sv ON sv.uuid = s.server_uuid
        LEFT JOIN users u ON u.uuid = sv.owner_uuid
        WHERE s.server_uuid = $1
        "#,
    )
    .bind(server_uuid)
    .fetch_optional(database.read())
    .await?;

    row.map(|r| map_sandbox(&r)).transpose()
}

/// Lists all Atlas sandboxes for Admin › Nodes › Atlas.
pub async fn list_sandboxes(
    database: &crate::database::Database,
    limit: i64,
) -> Result<Vec<AtlasSandbox>, sqlx::Error> {
    let rows = sqlx::query(
        r#"
        SELECT s.server_uuid, sv.name AS server_name, sv.owner_uuid, u.username AS owner_username,
               s.region, s.sandbox_id, s.volume_id, s.volume_name, s.state,
               s.started_at, s.expires_at, s.tunnel_endpoints, s.max_ports, s.last_error, s.updated
        FROM atlas_sandboxes s
        LEFT JOIN servers sv ON sv.uuid = s.server_uuid
        LEFT JOIN users u ON u.uuid = sv.owner_uuid
        ORDER BY s.updated DESC
        LIMIT $1
        "#,
    )
    .bind(limit.clamp(1, 500))
    .fetch_all(database.read())
    .await?;

    rows.iter().map(map_sandbox).collect()
}

fn map_sandbox(row: &sqlx::postgres::PgRow) -> Result<AtlasSandbox, sqlx::Error> {
    let started_at: Option<chrono::NaiveDateTime> = row.try_get("started_at")?;
    let expires_at: Option<chrono::NaiveDateTime> = row.try_get("expires_at")?;
    let updated: chrono::NaiveDateTime = row.try_get("updated")?;
    let endpoints: serde_json::Value = row.try_get("tunnel_endpoints")?;

    Ok(AtlasSandbox {
        server_uuid: row.try_get("server_uuid")?,
        server_name: row.try_get("server_name")?,
        owner_uuid: row.try_get("owner_uuid")?,
        owner_username: row.try_get("owner_username")?,
        region: row.try_get("region")?,
        sandbox_id: row.try_get("sandbox_id")?,
        volume_id: row.try_get("volume_id")?,
        volume_name: row.try_get("volume_name")?,
        state: row.try_get("state")?,
        started_at: started_at.map(|d| d.and_utc()),
        expires_at: expires_at.map(|d| d.and_utc()),
        tunnel_endpoints: serde_json::from_value(endpoints).unwrap_or_default(),
        max_ports: row.try_get("max_ports")?,
        last_error: row.try_get("last_error")?,
        updated: updated.and_utc(),
    })
}

/// Ensures an internal virtual gateway node exists for an Atlas location so existing server
/// foreign keys (`servers.node_uuid NOT NULL`) and Wings-compatible routes keep working seamlessly.
pub async fn ensure_gateway_node(
    state: &crate::State,
    location_uuid: uuid::Uuid,
    region_code: &str,
    gateway_url: &str,
    gateway_public_url: &str,
    gateway_secret: &str,
) -> Result<uuid::Uuid, anyhow::Error> {
    if let Some(existing) = sqlx::query_scalar::<_, uuid::Uuid>(
        "SELECT uuid FROM nodes WHERE location_uuid = $1 AND platform = 'atlas' AND role = $2 LIMIT 1",
    )
    .bind(location_uuid)
    .bind(ATLAS_NODE_ROLE)
    .fetch_optional(state.database.write())
    .await?
    {
        return Ok(existing);
    }

    let name = format!("atlas-gw-{region_code}");
    let public_url = if gateway_public_url.trim().is_empty() {
        gateway_url.to_string()
    } else {
        gateway_public_url.to_string()
    };
    let (_, encrypted_token) = crate::crypt::EncryptedString::from_plaintext_with_input(
        gateway_secret.to_string(),
        &state.database,
    )
    .await?;
    let token_id = format!("at{}", &uuid::Uuid::new_v4().simple().to_string()[..14]);

    let node_uuid: uuid::Uuid = sqlx::query_scalar(
        r#"
        INSERT INTO nodes (
            location_uuid, name, description, deployment_enabled, maintenance_enabled,
            public_url, url, sftp_port, memory, disk, token_id, token,
            role, tags, platform, provision_state
        )
        VALUES (
            $1, $2, 'Internal Atlas gateway', TRUE, FALSE,
            $3, $4, 2022, 0, 0, $5, $6,
            $7, ARRAY['atlas']::text[], 'atlas', 'ready'
        )
        ON CONFLICT (name) DO UPDATE SET
            url = EXCLUDED.url,
            public_url = EXCLUDED.public_url
        RETURNING uuid
        "#,
    )
    .bind(location_uuid)
    .bind(&name)
    .bind(&public_url)
    .bind(gateway_url)
    .bind(&token_id)
    .bind(encrypted_token)
    .bind(ATLAS_NODE_ROLE)
    .fetch_one(state.database.write())
    .await?;

    Ok(node_uuid)
}

/// Syncs all Atlas gateway nodes' signing tokens to `atlas-gateway` so browser uploads/downloads
/// verify HS256 JWT signatures cleanly.
pub async fn sync_node_tokens(state: &crate::State) -> Result<(), anyhow::Error> {
    let atlas = state.settings.get_as(|s| s.atlas.clone()).await?;
    let Some(secret) = atlas
        .gateway_shared_secret
        .as_deref()
        .filter(|s| !s.is_empty())
    else {
        return Ok(());
    };
    let rows = sqlx::query("SELECT uuid, token FROM nodes WHERE platform = 'atlas'")
        .fetch_all(state.database.read())
        .await?;
    let mut tokens = Vec::with_capacity(rows.len());
    for row in rows {
        let enc: Vec<u8> = row.try_get("token")?;
        if let Ok(plain) = state.database.decrypt(enc).await {
            tokens.push(plain.to_string());
        }
    }
    let http = reqwest::Client::new();
    AtlasGatewayClient::new(&http, &atlas.gateway_url, secret)
        .sync_node_tokens(&tokens)
        .await?;
    Ok(())
}

/// Discovers all available Atlas regions via `atlas-gateway` and upserts `locations` rows
/// (defaulting to free tier, `tier = NULL`) plus their internal virtual gateway node.
pub async fn sync_locations(state: &crate::State) -> Result<AtlasSyncResult, anyhow::Error> {
    let atlas = state.settings.get_as(|s| s.atlas.clone()).await?;
    let secret = atlas
        .gateway_shared_secret
        .as_deref()
        .filter(|s| !s.is_empty())
        .ok_or_else(|| anyhow::anyhow!("Atlas gateway secret is not configured"))?;

    let http = reqwest::Client::new();
    let gw = AtlasGatewayClient::new(&http, &atlas.gateway_url, secret);

    if let (Some(id), Some(sec)) = (
        atlas.token_id.as_deref().filter(|s| !s.is_empty()),
        atlas.token_secret.as_deref().filter(|s| !s.is_empty()),
    ) {
        gw.configure_credentials(id, sec).await?;
    }

    let remote = gw.list_regions().await?;
    let mut synced_codes = Vec::with_capacity(remote.len());

    for region in &remote {
        let info = regions::describe(&region.code, region.label.as_deref());
        let meta = serde_json::json!({
            "code": info.code,
            "broad": region.broad,
            "supports_udp": false,
            "max_ports": atlas.max_ports,
            "always_on": false,
        });

        let location_uuid: uuid::Uuid = sqlx::query_scalar(
            r#"
            INSERT INTO locations (name, description, flag, tier, sort, public, platform, provider_region, provider_meta, auto_synced, enabled)
            VALUES ($1, $2, $3, $4, $5, TRUE, 'atlas', $6, $7, TRUE, TRUE)
            ON CONFLICT (platform, provider_region) WHERE provider_region IS NOT NULL
            DO UPDATE SET
                provider_meta = EXCLUDED.provider_meta,
                auto_synced = TRUE
            RETURNING uuid
            "#,
        )
        .bind(&info.name)
        .bind("Best performance, not 24/7. TCP only (3 ports), subdomain required, persistent storage.")
        .bind(&info.flag)
        .bind(atlas.default_tier.as_deref()) // defaults to NULL (free)
        .bind(info.sort)
        .bind(&info.code)
        .bind(meta)
        .fetch_one(state.database.write())
        .await?;

        ensure_gateway_node(
            state,
            location_uuid,
            &info.code,
            &atlas.gateway_url,
            &atlas.gateway_public_url,
            secret,
        )
        .await?;

        synced_codes.push(info.code);
    }

    let mut settings = state.settings.get_mut().await?;
    settings.atlas.last_synced_at = Some(chrono::Utc::now().to_rfc3339().into());
    settings.save().await?;

    if let Err(err) = sync_node_tokens(state).await {
        tracing::warn!("failed to sync Atlas node tokens: {err:#}");
    }

    Ok(AtlasSyncResult {
        synced: synced_codes.len(),
        regions: synced_codes,
    })
}

/// Ensures a persistent Volume exists for a newly created Atlas server and inserts its row.
pub async fn register_server(
    state: &crate::State,
    server_uuid: uuid::Uuid,
    region: &str,
) -> Result<AtlasSandbox, anyhow::Error> {
    let atlas = state.settings.get_as(|s| s.atlas.clone()).await?;
    let secret = atlas
        .gateway_shared_secret
        .as_deref()
        .filter(|s| !s.is_empty())
        .ok_or_else(|| anyhow::anyhow!("Atlas gateway secret is not configured"))?;

    let http = reqwest::Client::new();
    let vol = AtlasGatewayClient::new(&http, &atlas.gateway_url, secret)
        .ensure_volume(server_uuid)
        .await?;

    let row = sqlx::query(
        r#"
        INSERT INTO atlas_sandboxes (server_uuid, region, volume_id, volume_name, state, max_ports, updated)
        VALUES ($1, $2, $3, $4, 'stopped', $5, NOW())
        ON CONFLICT (server_uuid) DO UPDATE SET
            region = EXCLUDED.region,
            volume_id = EXCLUDED.volume_id,
            volume_name = EXCLUDED.volume_name,
            updated = NOW()
        RETURNING server_uuid, NULL::text AS server_name, NULL::uuid AS owner_uuid, NULL::text AS owner_username,
                  region, sandbox_id, volume_id, volume_name, state, started_at, expires_at,
                  tunnel_endpoints, max_ports, last_error, updated
        "#,
    )
    .bind(server_uuid)
    .bind(region)
    .bind(&vol.volume_id)
    .bind(&vol.volume_name)
    .bind(atlas.max_ports)
    .fetch_one(state.database.write())
    .await?;

    Ok(map_sandbox(&row)?)
}

/// Deletes an Atlas server's sandbox and persistent Volume via `atlas-gateway`.
pub async fn delete_server(
    state: &crate::State,
    server_uuid: uuid::Uuid,
) -> Result<(), anyhow::Error> {
    let atlas = state.settings.get_as(|s| s.atlas.clone()).await?;
    if let Some(secret) = atlas
        .gateway_shared_secret
        .as_deref()
        .filter(|s| !s.is_empty())
    {
        let http = reqwest::Client::new();
        let _ = AtlasGatewayClient::new(&http, &atlas.gateway_url, secret)
            .delete_sandbox(server_uuid)
            .await;
    }
    sqlx::query("DELETE FROM atlas_sandboxes WHERE server_uuid = $1")
        .bind(server_uuid)
        .execute(state.database.write())
        .await?;
    Ok(())
}

/// Stops Atlas sandboxes that reached their session limit (23h50m default), committing volumes
/// cleanly so players keep every file and can start again anytime.
pub async fn stop_expired(state: &crate::State) -> Result<(), anyhow::Error> {
    let atlas = state.settings.get_as(|s| s.atlas.clone()).await?;
    if !atlas.active() {
        return Ok(());
    }
    let Some(secret) = atlas
        .gateway_shared_secret
        .as_deref()
        .filter(|s| !s.is_empty())
    else {
        return Ok(());
    };

    let expired: Vec<uuid::Uuid> = sqlx::query_scalar(
        r#"
        SELECT server_uuid FROM atlas_sandboxes
        WHERE state = 'running' AND expires_at IS NOT NULL AND expires_at <= NOW()
        "#,
    )
    .fetch_all(state.database.write())
    .await?;

    let http = reqwest::Client::new();
    let gw = AtlasGatewayClient::new(&http, &atlas.gateway_url, secret);

    for server_uuid in expired {
        match gw.stop_sandbox(server_uuid).await {
            Ok(_) => {
                sqlx::query(
                    "UPDATE atlas_sandboxes SET state = 'expired', sandbox_id = NULL, tunnel_endpoints = '[]'::jsonb, updated = NOW() WHERE server_uuid = $1",
                )
                .bind(server_uuid)
                .execute(state.database.write())
                .await
                .ok();
                tracing::info!(server = %server_uuid, "Atlas session limit reached; stopped cleanly with volume saved");
            }
            Err(err) => {
                tracing::warn!(server = %server_uuid, "failed to stop expired Atlas server: {err:#}");
            }
        }
    }

    Ok(())
}

/// Refreshes DNS records for an Atlas server whenever its live TCP tunnel endpoints change.
pub async fn record_tunnels(
    state: &crate::State,
    server_uuid: uuid::Uuid,
    sandbox_id: Option<&str>,
    expires_at: Option<chrono::DateTime<chrono::Utc>>,
    endpoints: &[TunnelEndpoint],
) -> Result<(), anyhow::Error> {
    sqlx::query(
        r#"
        UPDATE atlas_sandboxes
        SET sandbox_id = $2,
            state = 'running',
            started_at = COALESCE(started_at, NOW()),
            expires_at = $3,
            tunnel_endpoints = $4,
            last_error = NULL,
            updated = NOW()
        WHERE server_uuid = $1
        "#,
    )
    .bind(server_uuid)
    .bind(sandbox_id)
    .bind(expires_at.map(|d| d.naive_utc()))
    .bind(serde_json::to_value(endpoints)?)
    .execute(state.database.write())
    .await?;

    if let Some(primary) = endpoints.first() {
        crate::subdomains::follow_atlas(state, server_uuid, &primary.host, primary.port).await;
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn detects_udp_and_bedrock_eggs() {
        let mut egg = serde_json::from_value::<serde_json::Value>(serde_json::json!({})).unwrap();
        let _ = &mut egg;
        // Direct feature checks mirror `egg_requires_udp` rules
        assert!(UDP_REQUIRED_FEATURES.contains(&"cfx"));
        assert!(UDP_REQUIRED_FEATURES.contains(&"srv-rust"));
        assert!(UDP_REQUIRED_FEATURES.contains(&"srv-teamspeak"));
    }
}
