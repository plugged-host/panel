// plugged.host: Admin endpoints for Edge (DSS) and Atlas (per-server sandboxes/volumes).
// User-facing APIs never mention underlying provider names.

use super::State;
use utoipa_axum::{router::OpenApiRouter, routes};

mod edge_sync {
    use serde::Serialize;
    use shared::{
        GetState,
        models::user::GetPermissionManager,
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {
        result: shared::edge::EdgeSyncResult,
    }

    #[utoipa::path(post, path = "/edge/sync", responses((status = OK, body = inline(Response))))]
    pub async fn route(state: GetState, permissions: GetPermissionManager) -> ApiResponseResult {
        permissions.has_admin_permission("locations.create")?;
        let result = shared::edge::sync_locations(&state).await?;
        ApiResponse::new_serialized(Response { result }).ok()
    }
}

mod edge_overview {
    use serde::Serialize;
    use shared::{
        GetState,
        models::{IntoAdminApiObject, node::Node, user::GetPermissionManager},
        response::{ApiResponse, ApiResponseResult},
    };
    use sqlx::Row;
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {
        configured: bool,
        pause_percent: i32,
        idle_reap_minutes: i32,
        max_nodes_per_location: i32,
        last_synced_at: Option<String>,
        nodes: Vec<shared::models::node::AdminApiNode>,
        jobs: Vec<shared::edge::EdgeProvisionJob>,
    }

    #[utoipa::path(get, path = "/edge/overview", responses((status = OK, body = inline(Response))))]
    pub async fn route(state: GetState, permissions: GetPermissionManager) -> ApiResponseResult {
        permissions.has_admin_permission("nodes.read")?;
        let edge = state.settings.get_as(|s| s.edge.clone()).await?;
        let ids: Vec<uuid::Uuid> = sqlx::query(
            "SELECT uuid FROM nodes WHERE platform = 'edge' ORDER BY created DESC LIMIT 200",
        )
        .fetch_all(state.database.read())
        .await?
        .into_iter()
        .filter_map(|r| r.try_get("uuid").ok())
        .collect();

        let mut nodes = Vec::with_capacity(ids.len());
        for id in ids {
            if let Ok(Some(node)) =
                shared::models::ByUuid::by_uuid_optional(&state.database, id).await
            {
                let node: Node = node;
                nodes.push(node.into_admin_api_object(&state, ()).await?);
            }
        }
        let jobs = shared::edge::list_jobs(&state.database, 50).await?;

        ApiResponse::new_serialized(Response {
            configured: edge.active(),
            pause_percent: edge.pause_percent,
            idle_reap_minutes: edge.idle_reap_minutes,
            max_nodes_per_location: edge.max_nodes_per_location,
            last_synced_at: edge.last_synced_at.map(Into::into),
            nodes,
            jobs,
        })
        .ok()
    }
}

mod edge_destroy {
    use axum::{extract::Path, http::StatusCode};
    use shared::{
        GetState,
        models::user::GetPermissionManager,
        response::{ApiResponse, ApiResponseResult},
    };

    #[utoipa::path(post, path = "/edge/nodes/{node}/destroy", responses((status = OK)))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        Path(node_uuid): Path<uuid::Uuid>,
    ) -> ApiResponseResult {
        permissions.has_admin_permission("nodes.delete")?;
        if let Err(err) = shared::edge::destroy_node(&state, node_uuid).await {
            return ApiResponse::error(format!("{err:#}"))
                .with_status(StatusCode::BAD_REQUEST)
                .ok();
        }
        ApiResponse::new_serialized(serde_json::json!({ "deleted": true })).ok()
    }
}

mod edge_provision {
    use axum::extract::Path;
    use serde::Serialize;
    use shared::{
        GetState,
        models::user::{GetPermissionManager, GetUser},
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {
        job: shared::edge::EdgeProvisionJob,
    }

    #[utoipa::path(post, path = "/edge/locations/{location}/provision", responses((status = OK, body = inline(Response))))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        user: GetUser,
        Path(location_uuid): Path<uuid::Uuid>,
    ) -> ApiResponseResult {
        permissions.has_admin_permission("nodes.create")?;
        let job =
            shared::edge::enqueue_node_provision(&state, location_uuid, Some(user.uuid)).await?;
        ApiResponse::new_serialized(Response { job }).ok()
    }
}

mod atlas_sync {
    use serde::Serialize;
    use shared::{
        GetState,
        models::user::GetPermissionManager,
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {
        result: shared::atlas::AtlasSyncResult,
    }

    #[utoipa::path(post, path = "/atlas/sync", responses((status = OK, body = inline(Response))))]
    pub async fn route(state: GetState, permissions: GetPermissionManager) -> ApiResponseResult {
        permissions.has_admin_permission("locations.create")?;
        let result = shared::atlas::sync_locations(&state).await?;
        ApiResponse::new_serialized(Response { result }).ok()
    }
}

mod atlas_overview {
    use serde::Serialize;
    use shared::{
        GetState,
        models::user::GetPermissionManager,
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {
        configured: bool,
        gateway_healthy: bool,
        max_ports: i32,
        max_session_minutes: i32,
        last_synced_at: Option<String>,
        sandboxes: Vec<shared::atlas::AtlasSandbox>,
    }

    #[utoipa::path(get, path = "/atlas/overview", responses((status = OK, body = inline(Response))))]
    pub async fn route(state: GetState, permissions: GetPermissionManager) -> ApiResponseResult {
        permissions.has_admin_permission("nodes.read")?;
        let atlas = state.settings.get_as(|s| s.atlas.clone()).await?;
        let gateway_healthy = if let Some(secret) = atlas
            .gateway_shared_secret
            .as_deref()
            .filter(|s| !s.is_empty())
        {
            shared::atlas::AtlasGatewayClient::new(&state.client, &atlas.gateway_url, secret)
                .health()
                .await
                .unwrap_or(false)
        } else {
            false
        };
        let sandboxes = shared::atlas::list_sandboxes(&state.database, 200).await?;

        ApiResponse::new_serialized(Response {
            configured: atlas.active(),
            gateway_healthy,
            max_ports: atlas.max_ports,
            max_session_minutes: atlas.max_session_minutes,
            last_synced_at: atlas.last_synced_at.map(Into::into),
            sandboxes,
        })
        .ok()
    }
}

mod atlas_stop {
    use axum::extract::Path;
    use shared::{
        GetState,
        models::user::GetPermissionManager,
        response::{ApiResponse, ApiResponseResult},
    };

    #[utoipa::path(post, path = "/atlas/sandboxes/{server}/stop", responses((status = OK)))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        Path(server_uuid): Path<uuid::Uuid>,
    ) -> ApiResponseResult {
        permissions.has_admin_permission("servers.update")?;
        let atlas = state.settings.get_as(|s| s.atlas.clone()).await?;
        let secret = atlas
            .gateway_shared_secret
            .as_deref()
            .filter(|s| !s.is_empty())
            .ok_or_else(|| anyhow::anyhow!("Atlas gateway secret is not configured"))?;
        let res = shared::atlas::AtlasGatewayClient::new(&state.client, &atlas.gateway_url, secret)
            .stop_sandbox(server_uuid)
            .await?;
        sqlx::query(
            "UPDATE atlas_sandboxes SET state = 'stopped', sandbox_id = NULL, tunnel_endpoints = '[]'::jsonb, updated = NOW() WHERE server_uuid = $1",
        )
        .bind(server_uuid)
        .execute(state.database.write())
        .await?;
        ApiResponse::new_serialized(res).ok()
    }
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .routes(routes!(edge_sync::route))
        .routes(routes!(edge_overview::route))
        .routes(routes!(edge_destroy::route))
        .routes(routes!(edge_provision::route))
        .routes(routes!(atlas_sync::route))
        .routes(routes!(atlas_overview::route))
        .routes(routes!(atlas_stop::route))
        .with_state(state.clone())
}
