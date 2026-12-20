use super::State;
use utoipa_axum::{router::OpenApiRouter, routes};

mod get {
    use serde::Serialize;
    use shared::{
        GetState,
        models::{IntoApiObject, announcement::Announcement, server::GetServer},
        prelude::AsyncIteratorExt,
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {
        announcements: Vec<shared::models::announcement::ApiAnnouncement>,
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
        let announcements = state
            .cache
            .cached(
                &format!("announcements::active::{}", server.uuid),
                60,
                || async { Announcement::all_by_active_server(&state.database, &server).await },
            )
            .await?;

        let mut announcements = announcements
            .into_iter()
            .map(|announcement| announcement.into_api_object(&state, ()))
            .try_collect_async_vec()
            .await?;
        Announcement::attach_images(&state, &mut announcements).await?;

        ApiResponse::new_serialized(Response { announcements }).ok()
    }
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .routes(routes!(get::route))
        .with_state(state.clone())
}
