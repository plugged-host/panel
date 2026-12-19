// plugged.host: one domain of Admin › Domains (docs/features/subdomains.md).

use super::State;
use utoipa_axum::{router::OpenApiRouter, routes};

mod sync {
    use axum::{extract::Path, http::StatusCode};
    use serde::Serialize;
    use shared::{
        ApiError, GetState,
        models::{admin_activity::GetAdminActivityLogger, user::GetPermissionManager},
        response::{ApiResponse, ApiResponseResult},
        subdomains::ApiDomain,
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {
        domain: ApiDomain,
    }

    #[utoipa::path(post, path = "/", responses(
        (status = OK, body = inline(Response)),
        (status = BAD_REQUEST, body = ApiError),
        (status = UNAUTHORIZED, body = ApiError),
        (status = NOT_FOUND, body = ApiError),
        (status = BAD_GATEWAY, body = ApiError),
    ), params(
        (
            "domain" = uuid::Uuid,
            description = "The domain ID",
            example = "123e4567-e89b-12d3-a456-426614174000",
        ),
    ))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        activity_logger: GetAdminActivityLogger,
        Path(domain): Path<uuid::Uuid>,
    ) -> ApiResponseResult {
        permissions.has_admin_permission("domains.update")?;

        if shared::subdomains::domain(&state.database, domain)
            .await?
            .is_none()
        {
            return ApiResponse::error("domain not found")
                .with_status(StatusCode::NOT_FOUND)
                .ok();
        }

        let domain = match shared::subdomains::sync_domain(&state, domain).await {
            Ok(domain) => domain,
            Err(err) => return err.response().ok(),
        };

        activity_logger
            .log(
                "domain:sync",
                serde_json::json!({ "uuid": domain.uuid, "name": domain.name }),
            )
            .await;

        ApiResponse::new_serialized(Response { domain }).ok()
    }
}

mod delete {
    use axum::{extract::Path, http::StatusCode};
    use serde::Serialize;
    use shared::{
        ApiError, GetState,
        models::{admin_activity::GetAdminActivityLogger, user::GetPermissionManager},
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {}

    #[utoipa::path(delete, path = "/", responses(
        (status = OK, body = inline(Response)),
        (status = UNAUTHORIZED, body = ApiError),
        (status = NOT_FOUND, body = ApiError),
    ), params(
        (
            "domain" = uuid::Uuid,
            description = "The domain ID",
            example = "123e4567-e89b-12d3-a456-426614174000",
        ),
    ))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        activity_logger: GetAdminActivityLogger,
        Path(domain): Path<uuid::Uuid>,
    ) -> ApiResponseResult {
        permissions.has_admin_permission("domains.delete")?;

        let Some(domain) = shared::subdomains::domain(&state.database, domain).await? else {
            return ApiResponse::error("domain not found")
                .with_status(StatusCode::NOT_FOUND)
                .ok();
        };

        shared::subdomains::delete_domain(&state, domain.uuid).await?;

        activity_logger
            .log(
                "domain:delete",
                serde_json::json!({
                    "uuid": domain.uuid,
                    "name": domain.name,
                    "subdomains": domain.subdomains,
                }),
            )
            .await;

        ApiResponse::new_serialized(Response {}).ok()
    }
}

mod patch {
    use axum::{extract::Path, http::StatusCode};
    use garde::Validate;
    use serde::{Deserialize, Serialize};
    use shared::{
        ApiError, GetState,
        models::{admin_activity::GetAdminActivityLogger, user::GetPermissionManager},
        response::{ApiResponse, ApiResponseResult},
        subdomains::ApiDomain,
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Validate, Deserialize)]
    pub struct Payload {
        #[garde(inner(inner(length(chars, max = 255))))]
        #[serde(default, with = "::serde_with::rust::double_option")]
        cloudflare_token: Option<Option<String>>,
        #[garde(skip)]
        #[serde(default)]
        allow_subdomains: Option<bool>,
    }

    #[derive(ToSchema, Serialize)]
    struct Response {
        domain: ApiDomain,
    }

    #[utoipa::path(patch, path = "/", responses(
        (status = OK, body = inline(Response)),
        (status = BAD_REQUEST, body = ApiError),
        (status = UNAUTHORIZED, body = ApiError),
        (status = NOT_FOUND, body = ApiError),
        (status = BAD_GATEWAY, body = ApiError),
    ), params(
        (
            "domain" = uuid::Uuid,
            description = "The domain ID",
            example = "123e4567-e89b-12d3-a456-426614174000",
        ),
    ), request_body = inline(Payload))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        activity_logger: GetAdminActivityLogger,
        Path(domain_uuid): Path<uuid::Uuid>,
        shared::Payload(data): shared::Payload<Payload>,
    ) -> ApiResponseResult {
        if let Err(errors) = shared::utils::validate_data(&data) {
            return ApiResponse::new_serialized(ApiError::new_strings_value(errors))
                .with_status(StatusCode::BAD_REQUEST)
                .ok();
        }

        permissions.has_admin_permission("domains.update")?;

        if shared::subdomains::domain(&state.database, domain_uuid)
            .await?
            .is_none()
        {
            return ApiResponse::error("domain not found")
                .with_status(StatusCode::NOT_FOUND)
                .ok();
        }

        let token_opt = data.cloudflare_token.as_ref().map(|inner| inner.as_deref());
        let domain = match shared::subdomains::update_domain(
            &state,
            domain_uuid,
            token_opt,
            data.allow_subdomains,
        )
        .await
        {
            Ok(domain) => domain,
            Err(err) => return err.response().ok(),
        };

        activity_logger
            .log(
                "domain:update",
                serde_json::json!({
                    "uuid": domain.uuid,
                    "name": domain.name,
                    "allow_subdomains": domain.allow_subdomains,
                    "has_token": domain.has_token,
                }),
            )
            .await;

        ApiResponse::new_serialized(Response { domain }).ok()
    }
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .routes(routes!(patch::route, delete::route))
        .nest(
            "/sync",
            OpenApiRouter::new()
                .routes(routes!(sync::route))
                .with_state(state.clone()),
        )
        .with_state(state.clone())
}
