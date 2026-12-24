// plugged.host: the sidebar's card: the allowance and the balances (docs/features/economy.md).

use super::State;
use utoipa_axum::{router::OpenApiRouter, routes};

mod get {
    use serde::Serialize;
    use shared::{
        ApiError, GetState,
        economy::ApiBalance,
        models::user::{GetPermissionManager, GetUser},
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {
        balance: ApiBalance,
    }

    #[utoipa::path(get, path = "/", responses(
        (status = OK, body = inline(Response)),
        (status = UNAUTHORIZED, body = ApiError),
        (status = FORBIDDEN, body = ApiError),
    ))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        user: GetUser,
        headers: axum::http::HeaderMap,
    ) -> ApiResponseResult {
        permissions.has_user_permission("economy.read")?;

        // plugged.host: accounts on the China site can only earn outside mainland China.
        let mut balance = shared::economy::balance(&state, &user).await?;
        if let Some(central) = &mut balance.central_plan
            && central.plans_url.contains(".cv/")
            && headers
                .get("cf-ipcountry")
                .and_then(|v| v.to_str().ok())
                .is_some_and(|cc| {
                    !matches!(
                        cc.trim().to_ascii_uppercase().as_str(),
                        "CN" | "" | "XX" | "T1"
                    )
                })
        {
            central.plan.offers.clear();
        }
        ApiResponse::new_serialized(Response { balance }).ok()
    }
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .routes(routes!(get::route))
        .with_state(state.clone())
}
