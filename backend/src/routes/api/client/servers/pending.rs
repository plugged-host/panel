// plugged.host: poll status of a server queued behind cold Edge capacity provisioning.
// Never exposes internal provider names or raw API errors to players.

use super::State;
use utoipa_axum::{router::OpenApiRouter, routes};

mod get {
    use axum::{extract::Path, http::StatusCode};
    use serde::Serialize;
    use shared::{
        GetState,
        models::user::{GetPermissionManager, GetUser},
        response::{ApiResponse, ApiResponseResult},
    };
    use sqlx::Row;
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {
        pending_uuid: uuid::Uuid,
        state: String,
        step: String,
        message: String,
        server_uuid: Option<uuid::Uuid>,
        error: Option<String>,
    }

    fn friendly_step(step: &str) -> &'static str {
        match step {
            "queued" | "preparing" => "Reserving Edge capacity…",
            "creating_app" | "allocating_ip" => "Assigning a dedicated address…",
            "creating_dns" => "Configuring network routing…",
            "creating_volume" => "Preparing persistent storage…",
            "booting" | "enrolling" => "Starting your Edge host…",
            "creating" => "Creating your server…",
            "ready" => "Your server is ready!",
            "failed" => "Could not prepare Edge capacity right now.",
            _ => "Preparing your Edge server…",
        }
    }

    #[utoipa::path(get, path = "/{pending}", responses((status = OK, body = inline(Response))))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        user: GetUser,
        Path(pending_uuid): Path<uuid::Uuid>,
    ) -> ApiResponseResult {
        permissions.has_user_permission("servers.deploy")?;

        let row = sqlx::query(
            r#"
            SELECT p.uuid, p.state, p.server_uuid, p.error, j.step
            FROM pending_edge_creates p
            JOIN edge_provision_jobs j ON j.uuid = p.job_uuid
            WHERE p.uuid = $1 AND p.user_uuid = $2
            "#,
        )
        .bind(pending_uuid)
        .bind(user.uuid)
        .fetch_optional(state.database.read())
        .await?;

        let Some(row) = row else {
            return ApiResponse::error("pending server request not found")
                .with_status(StatusCode::NOT_FOUND)
                .ok();
        };

        let p_state: String = row.try_get("state")?;
        let job_step: String = row.try_get("step")?;
        let step = if p_state == "ready" || p_state == "creating" || p_state == "failed" {
            p_state.clone()
        } else {
            job_step
        };

        ApiResponse::new_serialized(Response {
            pending_uuid: row.try_get("uuid")?,
            state: p_state,
            message: friendly_step(&step).into(),
            step,
            server_uuid: row.try_get("server_uuid")?,
            error: row.try_get("error")?,
        })
        .ok()
    }
}

// plugged.host: a pending row belongs to its creator, even for an administrator.
#[utoipa::path(get,path="/",responses((status=OK,body=serde_json::Value)))]
async fn list(
    state: shared::GetState,
    permissions: shared::models::user::GetPermissionManager,
    user: shared::models::user::GetUser,
) -> shared::response::ApiResponseResult {
    permissions.has_user_permission("servers.deploy")?;
    let requests: Vec<serde_json::Value> = sqlx::query_scalar(
        "SELECT jsonb_build_object('uuid',p.uuid,'name',p.payload->>'name','location',l.name,
            'state',p.state,'error',p.error)
         FROM pending_edge_creates p JOIN locations l ON l.uuid=p.location_uuid
         WHERE p.user_uuid=$1 AND p.server_uuid IS NULL AND (p.state IN ('waiting','creating')
            OR (p.state='failed' AND p.updated>NOW()-interval '5 minutes'))
         ORDER BY p.created DESC",
    )
    .bind(user.uuid)
    .fetch_all(state.database.write())
    .await?;
    shared::response::ApiResponse::new_serialized(requests).ok()
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .routes(routes!(list))
        .routes(routes!(get::route))
        .with_state(state.clone())
}
