// plugged.host: the models neo and rux run on, to pick one for tickets or for rux: the panel's, or noprofit.space's while it runs neo.

use super::State;
use utoipa_axum::{router::OpenApiRouter, routes};

mod get {
    use serde::Serialize;
    use shared::{
        GetState,
        models::user::GetPermissionManager,
        response::{ApiResponse, ApiResponseResult},
        rux::ai::{self, Source},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Model {
        slot: u8,
        label: String,
        /// everyone, plus or plusplus.
        access: String,
    }

    #[derive(ToSchema, Serialize)]
    struct Response {
        source: Source,
        /// The models that can answer, in slot order (image models left out).
        models: Vec<Model>,
    }

    #[utoipa::path(get, path = "/", responses(
        (status = OK, body = inline(Response)),
    ))]
    pub async fn route(state: GetState, permissions: GetPermissionManager) -> ApiResponseResult {
        permissions.has_admin_permission("settings.read")?;

        let (neo, source) = ai::providers(&state).await?;
        let models = neo
            .usable_providers()
            .map(|provider| Model {
                slot: provider.slot,
                label: provider.label.to_string(),
                access: provider.access.as_str().into(),
            })
            .collect();

        ApiResponse::new_serialized(Response { source, models }).ok()
    }
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .routes(routes!(get::route))
        .with_state(state.clone())
}
