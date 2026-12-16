use super::State;
use utoipa_axum::{router::OpenApiRouter, routes};

mod post {
    use axum::http::StatusCode;
    use garde::Validate;
    use serde::{Deserialize, Serialize};
    use shared::{
        ApiError, GetState,
        models::{
            admin_activity::GetAdminActivityLogger,
            node::{GetNode, NodeEnrollment},
            user::GetPermissionManager,
        },
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Validate, Deserialize)]
    pub struct Payload {
        #[garde(length(chars, min = 3, max = 255), url)]
        #[schema(min_length = 3, max_length = 255, format = "uri")]
        remote: Option<compact_str::CompactString>,
        #[serde(default)] // plugged.host
        #[garde(skip)]
        quick_setup: bool,
    }

    #[derive(ToSchema, Serialize)]
    struct Response {
        code: String,
        expires: chrono::DateTime<chrono::Utc>,
    }

    #[utoipa::path(post, path = "/", responses(
        (status = OK, body = inline(Response)),
        (status = BAD_REQUEST, body = ApiError),
        (status = NOT_FOUND, body = ApiError),
    ), params(
        (
            "node" = uuid::Uuid,
            description = "The node ID",
            example = "123e4567-e89b-12d3-a456-426614174000",
        ),
    ), request_body = inline(Payload))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        node: GetNode,
        activity_logger: GetAdminActivityLogger,
        shared::Payload(data): shared::Payload<Payload>,
    ) -> ApiResponseResult {
        if let Err(errors) = shared::utils::validate_data(&data) {
            return ApiResponse::new_serialized(ApiError::new_strings_value(errors))
                .with_status(StatusCode::BAD_REQUEST)
                .ok();
        }

        permissions.has_admin_permission("nodes.reset-token")?;

        if node.is_all_in_one_node() && state.container_type.is_all_in_one() {
            return ApiResponse::error("the aio node is configured automatically")
                .with_status(StatusCode::BAD_REQUEST)
                .ok();
        }

        // plugged.host: authorize the deferred capacity update and deployment.
        if data.quick_setup {
            for permission in ["nodes.create", "nodes.update", "nodes.allocations"] {
                permissions.has_admin_permission(permission)?;
            }
            if node.deployment_enabled || node.role != "game" || node.url.scheme() != "https" {
                return ApiResponse::error("quick setup requires an inactive HTTPS game node")
                    .with_status(StatusCode::BAD_REQUEST)
                    .ok();
            }
        }
        let (code, expires) =
            NodeEnrollment::create(&state, &node, data.remote.as_deref(), data.quick_setup).await?; // plugged.host

        activity_logger
            .log(
                "node:create-enrollment",
                serde_json::json!({
                    "node_uuid": node.uuid,
                    "remote": data.remote,
                    "quick_setup": data.quick_setup, // plugged.host
                }),
            )
            .await;

        ApiResponse::new_serialized(Response { code, expires }).ok()
    }
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .routes(routes!(post::route))
        .with_state(state.clone())
}
