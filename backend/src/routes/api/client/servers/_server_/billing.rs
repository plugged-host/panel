// plugged.host: a paid server's month, paid with noprofit.space Funds, its renewal and paying the
// next month ahead (shared/src/dedicated.rs, docs/features/dedicated.md). Reachable while it is
// suspended for an unpaid month, so its owner can pay.
use super::State;
use utoipa_axum::{router::OpenApiRouter, routes};

mod get {
    use serde::Serialize;
    use shared::{
        ApiError, GetState,
        models::server::GetServer,
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {
        /// `None` for a server nobody pays for here.
        subscription: Option<shared::dedicated::ApiSubscription>,
    }

    #[utoipa::path(get, path = "/", responses(
        (status = OK, body = inline(Response)),
        (status = UNAUTHORIZED, body = ApiError),
    ), params(
        (
            "server" = uuid::Uuid,
            description = "The server ID",
            example = "123e4567-e89b-12d3-a456-426614174000",
        ),
    ))]
    pub async fn route(state: GetState, server: GetServer) -> ApiResponseResult {
        ApiResponse::new_serialized(Response {
            subscription: shared::dedicated::subscription(&state, server.uuid).await?,
        })
        .ok()
    }
}

mod post {
    use axum::http::StatusCode;
    use garde::Validate;
    use serde::{Deserialize, Serialize};
    use shared::{
        ApiError, GetState,
        dedicated::Renewal,
        models::{
            server::{GetServer, GetServerActivityLogger},
            user::GetUser,
        },
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Validate, Deserialize)]
    pub struct Payload {
        /// Pay the next month from the owner's Funds when this one ends. Turned on after the month
        /// ended, it pays now and lifts the unpaid suspension.
        #[garde(skip)]
        renews: bool,
        /// Price in euro cents accepted for each 30-day renewal. Omit when cancelling.
        #[garde(skip)]
        accepted_price: Option<i32>,
    }

    #[derive(ToSchema, Serialize)]
    struct Response {
        subscription: Option<shared::dedicated::ApiSubscription>,
    }

    #[utoipa::path(post, path = "/", responses(
        (status = OK, body = inline(Response)),
        (status = FORBIDDEN, body = ApiError),
        (status = NOT_FOUND, body = ApiError),
        (status = PAYMENT_REQUIRED, body = ApiError),
        (status = SERVICE_UNAVAILABLE, body = ApiError),
    ), params(
        (
            "server" = uuid::Uuid,
            description = "The server ID",
            example = "123e4567-e89b-12d3-a456-426614174000",
        ),
    ), request_body = inline(Payload))]
    pub async fn route(
        state: GetState,
        user: GetUser,
        server: GetServer,
        activity_logger: GetServerActivityLogger,
        shared::Payload(data): shared::Payload<Payload>,
    ) -> ApiResponseResult {
        // Paid billing is disabled for China (.cv) accounts.
        if shared::noprofit::Link::by_user_uuid(&state.database, user.uuid)
            .await?
            .is_some_and(|link| link.is_cn())
        {
            return ApiResponse::error("Paid plans are not available for this account region.")
                .with_status(StatusCode::FORBIDDEN)
                .ok();
        }
        // it is the owner's money
        if server.owner.uuid != user.uuid {
            return ApiResponse::error("only the server's owner can change what it is paid with")
                .with_status(StatusCode::FORBIDDEN)
                .ok();
        }
        let Some(subscription) = shared::dedicated::subscription(&state, server.uuid).await? else {
            return ApiResponse::error("this server is not paid for here")
                .with_status(StatusCode::NOT_FOUND)
                .ok();
        };
        if data.renews && data.accepted_price != Some(subscription.price) {
            return ApiResponse::error("review and confirm the current 30-day renewal price")
                .with_status(StatusCode::CONFLICT)
                .ok();
        }

        let renewal = shared::dedicated::set_renews(&state, server.uuid, data.renews).await?;
        activity_logger
            .log(
                "server:billing.renews",
                serde_json::json!({
                    "renews": data.renews,
                    "paid": renewal == Some(Renewal::Paid),
                    "price_cents": subscription.price,
                    "period_days": shared::dedicated::MONTH_DAYS,
                    "paid_until": subscription.paid_until,
                    "terms_version": "2026-12-17.3",
                }),
            )
            .await;

        match renewal {
            Some(Renewal::Short) => {
                return ApiResponse::error("not enough Funds: add Funds on Zaleris")
                    .with_status(StatusCode::PAYMENT_REQUIRED)
                    .ok();
            }
            Some(Renewal::Unavailable) => {
                return ApiResponse::error("Zaleris did not answer, try again in a moment")
                    .with_status(StatusCode::SERVICE_UNAVAILABLE)
                    .ok();
            }
            _ => {}
        }

        ApiResponse::new_serialized(Response {
            subscription: shared::dedicated::subscription(&state, server.uuid).await?,
        })
        .ok()
    }
}

mod pay {
    use axum::http::StatusCode;
    use serde::Serialize;
    use shared::{
        ApiError, GetState,
        dedicated::Renewal,
        models::{
            server::{GetServer, GetServerActivityLogger},
            user::GetUser,
        },
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {
        subscription: Option<shared::dedicated::ApiSubscription>,
    }

    /// Pays the next month now from the owner's Funds (or the unpaid one, which lifts the unpaid
    /// suspension). The settle task never takes that month again.
    #[utoipa::path(post, path = "/pay", responses(
        (status = OK, body = inline(Response)),
        (status = FORBIDDEN, body = ApiError),
        (status = NOT_FOUND, body = ApiError),
        (status = PAYMENT_REQUIRED, body = ApiError),
        (status = CONFLICT, body = ApiError),
        (status = SERVICE_UNAVAILABLE, body = ApiError),
    ), params(
        (
            "server" = uuid::Uuid,
            description = "The server ID",
            example = "123e4567-e89b-12d3-a456-426614174000",
        ),
    ))]
    pub async fn route(
        state: GetState,
        user: GetUser,
        server: GetServer,
        activity_logger: GetServerActivityLogger,
    ) -> ApiResponseResult {
        // Paid billing is disabled for China (.cv) accounts.
        if shared::noprofit::Link::by_user_uuid(&state.database, user.uuid)
            .await?
            .is_some_and(|link| link.is_cn())
        {
            return ApiResponse::error("Paid plans are not available for this account region.")
                .with_status(StatusCode::FORBIDDEN)
                .ok();
        }
        // it is the owner's money
        if server.owner.uuid != user.uuid {
            return ApiResponse::error("only the server's owner can change what it is paid with")
                .with_status(StatusCode::FORBIDDEN)
                .ok();
        }

        let (status, message) = match shared::dedicated::pay_ahead(&state, server.uuid).await? {
            None => (StatusCode::NOT_FOUND, "this server is not paid for here"),
            Some(Renewal::Short) => (
                StatusCode::PAYMENT_REQUIRED,
                "not enough Funds: add Funds on Zaleris",
            ),
            Some(Renewal::Unavailable) => (
                StatusCode::SERVICE_UNAVAILABLE,
                "Zaleris did not answer, try again in a moment",
            ),
            Some(Renewal::NotDue) => (StatusCode::CONFLICT, "the next month is paid already"),
            Some(Renewal::Paid) => (StatusCode::OK, ""),
        };
        if status != StatusCode::OK {
            return ApiResponse::error(message).with_status(status).ok();
        }

        activity_logger
            .log("server:billing.pay", serde_json::json!({}))
            .await;

        ApiResponse::new_serialized(Response {
            subscription: shared::dedicated::subscription(&state, server.uuid).await?,
        })
        .ok()
    }
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .routes(routes!(get::route))
        .routes(routes!(post::route))
        .routes(routes!(pay::route))
        .with_state(state.clone())
}
