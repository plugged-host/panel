// plugged.host: why the central anti-alt review suspended the owner's account, for the owner of a
// server suspended for it (docs/features/suspension.md#anti-alt-suspensions). Reachable while the
// server is suspended.
use super::State;
use utoipa_axum::{router::OpenApiRouter, routes};

mod get {
    use axum::http::StatusCode;
    use serde::Serialize;
    use shared::{
        ApiError, GetState,
        models::{
            server::{GetServer, suspension::SuspensionKind},
            user::GetUser,
        },
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {
        /// When, whether a person decided and the kinds of signal; `null` when the server is not
        /// suspended for this, or the central service did not say (the page then shows the
        /// general text). Never another account, an address, a browser or a score.
        alt: Option<shared::anti_alt::AltSuspension>,
    }

    #[utoipa::path(get, path = "/", responses(
        (status = OK, body = inline(Response)),
        (status = FORBIDDEN, body = ApiError),
    ), params(
        (
            "server" = uuid::Uuid,
            description = "The server ID",
            example = "123e4567-e89b-12d3-a456-426614174000",
        ),
    ))]
    pub async fn route(state: GetState, user: GetUser, server: GetServer) -> ApiResponseResult {
        // it is about the owner's own account: subusers only see that the server is suspended
        if server.owner.uuid != user.uuid {
            return ApiResponse::error("only the server's owner can see this")
                .with_status(StatusCode::FORBIDDEN)
                .ok();
        }

        let is_alt = server.suspended
            && server
                .suspension
                .as_ref()
                .is_some_and(|suspension| suspension.kind == SuspensionKind::Alt);

        let alt = match is_alt {
            true => shared::anti_alt::status(&state, server.owner.uuid)
                .await
                .and_then(|status| status.suspension),
            false => None,
        };

        ApiResponse::new_serialized(Response { alt }).ok()
    }
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .routes(routes!(get::route))
        .with_state(state.clone())
}
