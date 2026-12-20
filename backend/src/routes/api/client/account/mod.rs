use super::State;
use utoipa_axum::{router::OpenApiRouter, routes};

mod activity;
mod ads; // plugged.host
mod announcements; // plugged.host
mod api_keys;
mod avatar;
mod backups; // plugged.host
mod badges; // plugged.host
mod balance; // plugged.host
mod command_snippets;
mod credits; // plugged.host
mod day_pass; // plugged.host
mod devboxes; // plugged.host
mod discord; // plugged.host
mod email;
mod logout;
mod membership; // plugged.host
mod mining; // plugged.host: the desktop app's AFK page
pub(crate) mod neo; // plugged.host
mod noprofit;
mod notifications; // plugged.host
mod oauth_links;
mod panel_access; // plugged.host
mod partners; // plugged.host
mod password;
mod password_login;
mod promo; // plugged.host
mod security_keys;
mod sessions;
mod settings;
mod ssh_keys;
mod standing; // plugged.host
mod suggestions; // plugged.host
mod tickets; // plugged.host
mod tokens; // plugged.host
mod tour; // plugged.host
mod two_factor;

mod get {
    use serde::Serialize;
    use shared::{
        GetState,
        models::user::GetUser,
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {
        user: shared::models::user::ApiFullUser,
    }

    #[utoipa::path(get, path = "/", responses(
        (status = OK, body = inline(Response)),
    ))]
    pub async fn route(state: GetState, user: GetUser) -> ApiResponseResult {
        ApiResponse::new_serialized(Response {
            user: user
                .0
                .into_api_full_object(&state, &state.storage.retrieve_urls().await?)
                .await?,
        })
        .ok()
    }
}

mod patch {
    use axum::http::StatusCode;
    use garde::Validate;
    use serde::{Deserialize, Serialize};
    use shared::{
        ApiError, GetState,
        models::{
            UpdatableModel,
            user::{GetPermissionManager, GetUser, UpdateUserOptions},
            user_activity::GetUserActivityLogger,
        },
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Validate, Deserialize)]
    pub struct Payload {
        #[garde(length(chars, min = 3, max = 15), pattern("^[a-zA-Z0-9_]+$"))]
        #[schema(min_length = 3, max_length = 15)]
        #[schema(pattern = "^[a-zA-Z0-9_]+$")]
        username: Option<compact_str::CompactString>,
        #[garde(length(chars, min = 1, max = 255))]
        #[schema(min_length = 1, max_length = 255)]
        #[serde(
            default,
            skip_serializing_if = "Option::is_none",
            with = "::serde_with::rust::double_option"
        )]
        name_first: Option<Option<compact_str::CompactString>>,
        #[garde(length(chars, min = 1, max = 255))]
        #[schema(min_length = 1, max_length = 255)]
        #[serde(
            default,
            skip_serializing_if = "Option::is_none",
            with = "::serde_with::rust::double_option"
        )]
        name_last: Option<Option<compact_str::CompactString>>,

        #[garde(
            length(chars, min = 2, max = 15),
            inner(custom(shared::utils::validate_language))
        )]
        #[schema(min_length = 2, max_length = 15)]
        language: Option<compact_str::CompactString>,
    }

    #[derive(ToSchema, Serialize)]
    struct Response {}

    #[utoipa::path(patch, path = "/", responses(
        (status = OK, body = inline(Response)),
    ), request_body = inline(Payload))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        mut user: GetUser,
        activity_logger: GetUserActivityLogger,
        shared::Payload(mut data): shared::Payload<Payload>,
    ) -> ApiResponseResult {
        if let Err(errors) = shared::utils::validate_data(&data) {
            return ApiResponse::new_serialized(ApiError::new_strings_value(errors))
                .with_status(StatusCode::BAD_REQUEST)
                .ok();
        }

        permissions.has_user_permission("account.infos")?;

        if user.frozen {
            return ApiResponse::error("account is frozen")
                .with_status(StatusCode::CONFLICT)
                .ok();
        }
        if user.suspended {
            return ApiResponse::error("account is suspended")
                .with_status(StatusCode::CONFLICT)
                .ok();
        }

        if !state.settings.get().await?.user.allow_changing_language {
            data.language = None;
        }

        user.update(
            &state,
            UpdateUserOptions {
                username: data.username,
                name_first: data.name_first,
                name_last: data.name_last,
                language: data.language,
                ..Default::default()
            },
        )
        .await?;

        activity_logger
            .log(
                "account:update",
                serde_json::json!({
                    "username": user.username,
                    "name_first": user.name_first,
                    "name_last": user.name_last,
                    "language": user.language,
                }),
            )
            .await;

        ApiResponse::new_serialized(Response {}).ok()
    }
}

/// plugged.host: an account on a central plan (docs/features/central-plans.md) earns, buys and
/// renews on the central service, so the panel's own earning, mining and memberships only read.
async fn central_plan_reads_only(
    req: axum::extract::Request,
    next: axum::middleware::Next,
) -> axum::response::Response {
    use axum::response::IntoResponse;

    let central = req
        .extensions()
        .get::<shared::models::user::User>()
        .is_some_and(|user| user.central_plan);
    if central && req.method() != axum::http::Method::GET {
        return shared::response::ApiResponse::error(
            "your plan and tokens are managed on your central account",
        )
        .with_status(axum::http::StatusCode::CONFLICT)
        .into_response();
    }

    next.run(req).await
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .routes(routes!(get::route))
        .routes(routes!(patch::route))
        .nest("/logout", logout::router(state))
        .nest("/avatar", avatar::router(state))
        .nest("/email", email::router(state))
        .nest("/password", password::router(state))
        .nest("/password-login", password_login::router(state))
        .nest("/two-factor", two_factor::router(state))
        // plugged.host: no security keys or OAuth links while noprofit.space owns sign-in
        .nest(
            "/security-keys",
            security_keys::router(state).route_layer(axum::middleware::from_fn_with_state(
                state.clone(),
                crate::routes::api::auth::noprofit::off_while_connected,
            )),
        )
        .nest(
            "/oauth-links",
            oauth_links::router(state).route_layer(axum::middleware::from_fn_with_state(
                state.clone(),
                crate::routes::api::auth::noprofit::off_while_connected,
            )),
        )
        .nest("/noprofit", noprofit::router(state))
        .nest("/command-snippets", command_snippets::router(state))
        .nest("/api-keys", api_keys::router(state))
        .nest("/ssh-keys", ssh_keys::router(state))
        .nest("/sessions", sessions::router(state))
        .nest("/settings", settings::router(state))
        .nest("/activity", activity::router(state))
        .nest("/announcements", announcements::router(state)) // plugged.host
        .nest("/tour", tour::router(state)) // plugged.host
        .nest("/backups", backups::router(state)) // plugged.host
        .nest("/balance", balance::router(state)) // plugged.host
        .nest("/ads", ads::router(state)) // plugged.host
        .nest("/credits", credits::router(state)) // plugged.host
        .nest(
            "/tokens",
            tokens::router(state).route_layer(axum::middleware::from_fn(central_plan_reads_only)),
        ) // plugged.host
        .nest(
            "/mining",
            mining::router(state).route_layer(axum::middleware::from_fn(central_plan_reads_only)),
        ) // plugged.host: the desktop app's AFK page
        .nest(
            "/membership",
            membership::router(state)
                .route_layer(axum::middleware::from_fn(central_plan_reads_only)),
        ) // plugged.host
        .nest("/panel-access", panel_access::router(state)) // plugged.host
        .nest("/discord", discord::router(state)) // plugged.host
        .nest("/devboxes", devboxes::router(state)) // plugged.host
        .nest("/neo", neo::router(state)) // plugged.host
        .nest("/notifications", notifications::router(state)) // plugged.host
        .nest("/standing", standing::router(state)) // plugged.host
        .nest("/suggestions", suggestions::router(state)) // plugged.host
        .nest("/tickets", tickets::router(state)) // plugged.host
        .nest("/partners", partners::router(state)) // plugged.host
        .nest("/day-pass", day_pass::router(state)) // plugged.host
        .nest("/promo", promo::router(state)) // plugged.host
        .nest("/badges", badges::router(state)) // plugged.host
        .with_state(state.clone())
}
