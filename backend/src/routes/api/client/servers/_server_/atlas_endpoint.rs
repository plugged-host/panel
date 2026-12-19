use super::State;
use utoipa_axum::{router::OpenApiRouter, routes};

mod get {
    use serde::Serialize;
    use shared::{
        GetState,
        models::server::GetServer,
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {
        state: String,
        endpoint: Option<String>,
        host: Option<String>,
        port: Option<i32>,
    }

    #[utoipa::path(get, path = "/", responses(
        (status = OK, body = inline(Response)),
    ), params(
        (
            "server" = uuid::Uuid,
            description = "The server ID",
            example = "123e4567-e89b-12d3-a456-426614174000",
        ),
    ))]
    pub async fn route(state: GetState, server: GetServer) -> ApiResponseResult {
        if server.platform != shared::platform::Platform::Atlas {
            return ApiResponse::new_serialized(Response {
                state: "unsupported".into(),
                endpoint: None,
                host: None,
                port: None,
            })
            .ok();
        }

        let sandbox = shared::atlas::get_sandbox(&state.database, server.uuid).await?;
        let Some(sandbox) = sandbox else {
            return ApiResponse::new_serialized(Response {
                state: "stopped".into(),
                endpoint: None,
                host: None,
                port: None,
            })
            .ok();
        };

        let primary = if sandbox.state == "running" {
            sandbox.tunnel_endpoints.first()
        } else {
            None
        };

        ApiResponse::new_serialized(Response {
            state: sandbox.state,
            endpoint: primary.map(|ep| format!("{}:{}", ep.host, ep.port)),
            host: primary.map(|ep| ep.host.clone()),
            port: primary.map(|ep| ep.port),
        })
        .ok()
    }
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .routes(routes!(get::route))
        .with_state(state.clone())
}
