//! plugged.host: Edge (DSS) dynamic global locations and auto-provisioned nodes.
//!
//! All user-facing names, errors and API responses say **Edge** only.

pub mod fly;
pub mod provisioner;
mod recovery;
pub mod regions;

pub use provisioner::{
    EdgeProviderRef, EdgeProvisionJob, destroy_node, enqueue_node_provision, list_jobs, reconcile,
};

use serde::Serialize;
use utoipa::ToSchema;

#[derive(Debug, Clone, Serialize, ToSchema)]
pub struct EdgeSyncResult {
    pub synced: usize,
    pub regions: Vec<String>,
}

/// Discovers all available Edge regions from the provider API and upserts `locations` rows.
/// Admins never have to create Edge locations by hand.
pub async fn sync_locations(state: &crate::State) -> Result<EdgeSyncResult, anyhow::Error> {
    let edge = state.settings.get_as(|s| s.edge.clone()).await?;
    let token = edge
        .api_token
        .as_deref()
        .filter(|s| !s.is_empty())
        .ok_or_else(|| anyhow::anyhow!("Edge API token is not configured"))?;

    let http = reqwest::Client::new();
    let remote = fly::EdgeProviderClient::new(&http, token)
        .list_regions()
        .await?;

    let mut synced_codes = Vec::with_capacity(remote.len());
    for region in &remote {
        let info = regions::describe(&region.code, region.name.as_deref());
        if regions::is_deprecated(&info.code) {
            sqlx::query(
                "UPDATE locations SET enabled = FALSE, public = FALSE WHERE platform = 'edge' AND provider_region = $1",
            )
            .bind(&info.code)
            .execute(state.database.write())
            .await?;
            continue;
        }
        let meta = serde_json::json!({
            "code": info.code,
            "latitude": region.latitude,
            "longitude": region.longitude,
        });

        sqlx::query(
            r#"
            INSERT INTO locations (name, description, flag, tier, sort, public, platform, provider_region, provider_meta, auto_synced, enabled)
            VALUES ($1, $2, $3, $4, $5, TRUE, 'edge', $6, $7, TRUE, TRUE)
            ON CONFLICT (platform, provider_region) WHERE provider_region IS NOT NULL
            DO UPDATE SET
                provider_meta = EXCLUDED.provider_meta,
                auto_synced = TRUE
            "#,
        )
        .bind(&info.name)
        .bind("Auto-scaling Edge location with dedicated IPv4 and 24/7 uptime.")
        .bind(&info.flag)
        .bind(edge.default_tier.as_deref()) // defaults to NULL (free)
        .bind(info.sort)
        .bind(&info.code)
        .bind(meta)
        .execute(state.database.write())
        .await?;

        synced_codes.push(info.code);
    }

    // Record sync timestamp
    let mut settings = state.settings.get_mut().await?;
    settings.edge.last_synced_at = Some(chrono::Utc::now().to_rfc3339().into());
    settings.save().await?;

    Ok(EdgeSyncResult {
        synced: synced_codes.len(),
        regions: synced_codes,
    })
}
