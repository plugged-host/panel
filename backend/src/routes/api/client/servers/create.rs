// plugged.host: players creating their own servers (docs/features/create-server.md).

use super::State;
use utoipa_axum::{router::OpenApiRouter, routes};

mod get {
    use axum::extract::Query;
    use serde::{Deserialize, Serialize};
    use shared::{
        GetState,
        allowance::Resources,
        models::user::{GetPermissionManager, GetUser},
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    /// The size the page has picked so far; with all three, the locations say whether they have
    /// room for it.
    #[derive(ToSchema, Deserialize)]
    pub struct Params {
        cpu: Option<i64>,
        memory: Option<i64>,
        disk: Option<i64>,
    }

    #[derive(ToSchema, Serialize)]
    struct Response {
        #[schema(inline)]
        options: shared::server_creation::ApiCreateOptions,
    }

    #[utoipa::path(get, path = "/", responses(
        (status = OK, body = inline(Response)),
    ), params(
        ("cpu" = Option<i64>, Query, description = "CPU of the server to place, in percent"),
        ("memory" = Option<i64>, Query, description = "Memory of the server to place, in MiB"),
        ("disk" = Option<i64>, Query, description = "Disk of the server to place, in MiB"),
    ))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        user: GetUser,
        Query(params): Query<Params>,
    ) -> ApiResponseResult {
        permissions.has_user_permission("servers.deploy")?;

        let size = match (params.cpu, params.memory, params.disk) {
            (Some(cpu), Some(memory), Some(disk)) => Some(Resources::new(cpu, memory, disk)),
            _ => None,
        };

        ApiResponse::new_serialized(Response {
            options: shared::server_creation::options(&state, &user, size).await?,
        })
        .ok()
    }
}

pub mod post {
    use axum::http::StatusCode;
    use garde::Validate;
    use serde::{Deserialize, Serialize};
    use shared::{
        ApiError, GetState,
        allowance::Resources,
        models::{
            IntoApiObject,
            user::{GetPermissionManager, GetUser},
            user_activity::GetUserActivityLogger,
        },
        response::{ApiResponse, ApiResponseResult},
        server_creation::CreateRequest,
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Validate, Deserialize)]
    pub struct Payload {
        #[garde(length(chars, min = 1, max = 191))]
        #[schema(min_length = 1, max_length = 191)]
        name: compact_str::CompactString,
        #[garde(skip)]
        egg_uuid: uuid::Uuid,
        #[garde(skip)]
        location_uuid: uuid::Uuid,
        /// A plan to take the size from; without one, `cpu`, `memory` and `disk`.
        #[garde(skip)]
        #[serde(default)]
        plan_uuid: Option<uuid::Uuid>,
        /// CPU in percent of one thread.
        #[garde(inner(range(min = 1)))]
        #[serde(default)]
        cpu: Option<i32>,
        /// Memory in MiB.
        #[garde(inner(range(min = 1)))]
        #[serde(default)]
        memory: Option<i64>,
        /// Disk in MiB.
        #[garde(inner(range(min = 1)))]
        #[serde(default)]
        disk: Option<i64>,
        #[garde(inner(length(chars, min = 1, max = 64)))]
        #[serde(default)]
        variant: Option<compact_str::CompactString>,
        #[garde(skip)]
        #[serde(default)]
        eula: bool,
        /// plugged.host: mandatory first subdomain on Atlas (free of token deposit).
        #[garde(inner(length(chars, min = 2, max = 63)))]
        #[serde(default)]
        subdomain: Option<compact_str::CompactString>,
        #[garde(skip)]
        #[serde(default)]
        subdomain_domain_uuid: Option<uuid::Uuid>,
    }

    #[derive(ToSchema, Serialize)]
    struct Response {
        server: Option<shared::models::server::ApiServer>,
        #[serde(skip_serializing_if = "Option::is_none")]
        pending_uuid: Option<uuid::Uuid>,
        #[serde(skip_serializing_if = "Option::is_none")]
        job_uuid: Option<uuid::Uuid>,
        #[serde(skip_serializing_if = "Option::is_none")]
        step: Option<compact_str::CompactString>,
    }

    #[utoipa::path(post, path = "/", responses(
        (status = OK, body = inline(Response)),
        (status = ACCEPTED, body = inline(Response)),
        (status = BAD_REQUEST, body = ApiError),
        (status = FORBIDDEN, body = ApiError),
        (status = CONFLICT, body = ApiError),
        (status = TOO_MANY_REQUESTS, body = ApiError),
    ), request_body = inline(Payload))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        user: GetUser,
        activity_logger: GetUserActivityLogger,
        shared::Payload(data): shared::Payload<Payload>,
    ) -> ApiResponseResult {
        if let Err(errors) = shared::utils::validate_data(&data) {
            return ApiResponse::new_serialized(ApiError::new_strings_value(errors))
                .with_status(StatusCode::BAD_REQUEST)
                .ok();
        }

        permissions.has_user_permission("servers.deploy")?;

        let server = match shared::server_creation::create_or_queue(
            &state,
            &user,
            CreateRequest {
                name: data.name.trim().into(),
                egg_uuid: data.egg_uuid,
                location_uuid: data.location_uuid,
                plan_uuid: data.plan_uuid,
                size: match (data.cpu, data.memory, data.disk) {
                    (Some(cpu), Some(memory), Some(disk)) => {
                        Some(Resources::new(cpu as i64, memory, disk))
                    }
                    _ => None,
                },
                variant: data.variant,
                eula: data.eula,
                subdomain: data.subdomain,
                subdomain_domain_uuid: data.subdomain_domain_uuid,
            },
        )
        .await
        {
            Ok(shared::server_creation::CreateOutcome::Created(server)) => server,
            Ok(shared::server_creation::CreateOutcome::Pending {
                pending_uuid,
                job_uuid,
                step,
            }) => {
                return ApiResponse::new_serialized(Response {
                    server: None,
                    pending_uuid: Some(pending_uuid),
                    job_uuid: Some(job_uuid),
                    step: Some(step),
                })
                .with_status(StatusCode::ACCEPTED)
                .ok();
            }
            Err(shared::server_creation::CreateError::Other(err)) => return Err(err.into()),
            Err(err) => {
                return ApiResponse::error(err.message())
                    .with_status(
                        StatusCode::from_u16(err.status()).unwrap_or(StatusCode::BAD_REQUEST),
                    )
                    .ok();
            }
        };

        activity_logger
            .log(
                "server:create",
                serde_json::json!({
                    "uuid": server.uuid,
                    "name": server.name,
                    "egg_uuid": server.egg.uuid,
                    "node_uuid": server.node.uuid,
                    "location_uuid": data.location_uuid,
                    "plan_uuid": data.plan_uuid,
                    "cpu": server.cpu,
                    "memory": server.memory,
                    "disk": server.disk,
                }),
            )
            .await;

        ApiResponse::new_serialized(Response {
            server: Some(server.into_api_object(&state, &user).await?),
            pending_uuid: None,
            job_uuid: None,
            step: None,
        })
        .ok()
    }
}

/// Paid servers with CPU threads and memory of their own, apart from the free ones: players build
/// their size on their own page and order it (docs/features/dedicated.md).
mod dedicated {
    pub mod get {
        use serde::Serialize;
        use shared::{
            GetState,
            models::user::{GetPermissionManager, GetUser},
            response::{ApiResponse, ApiResponseResult},
        };
        use utoipa::ToSchema;

        #[derive(ToSchema, Serialize)]
        struct Response {
            /// The per-unit prices and the sizes offered (prices in ten-thousandths of a euro);
            /// `null` while paid servers are not on sale.
            pricing: Option<shared::dedicated::Pricing>,
            /// Where paid servers can go, with the room of each dedicated node there.
            locations: Vec<shared::dedicated::ApiDedicatedLocation>,
            /// Ordered here and paid with noprofit.space Funds; without noprofit.space through a
            /// support ticket.
            self_service: bool,
            /// The account's own paid servers with their months.
            servers: Vec<shared::dedicated::ApiPaidServer>,
        }

        #[utoipa::path(get, path = "/", responses(
            (status = OK, body = inline(Response)),
        ))]
        pub async fn route(
            state: GetState,
            permissions: GetPermissionManager,
            user: GetUser,
        ) -> ApiResponseResult {
            permissions.has_user_permission("servers.read")?;

            let is_cn = shared::noprofit::Link::by_user_uuid(&state.database, user.uuid)
                .await?
                .is_some_and(|link| link.is_cn());
            let (pricing, self_service) = if is_cn {
                (None, false)
            } else {
                let settings = state.settings.get().await?;
                (
                    settings.paid.enabled.then(|| settings.paid.pricing()),
                    settings.noprofit.connected(),
                )
            };

            ApiResponse::new_serialized(Response {
                locations: match pricing {
                    Some(_) => shared::dedicated::locations(&state).await?,
                    None => Vec::new(),
                },
                pricing,
                self_service,
                servers: shared::dedicated::servers_of(&state, user.uuid).await?,
            })
            .ok()
        }
    }

    pub mod post {
        use axum::http::StatusCode;
        use garde::Validate;
        use serde::{Deserialize, Serialize};
        use shared::{
            ApiError, GetState,
            models::{
                IntoApiObject,
                user::{GetPermissionManager, GetUser},
                user_activity::GetUserActivityLogger,
            },
            response::{ApiResponse, ApiResponseResult},
            server_creation::CreateRequest,
        };
        use utoipa::ToSchema;

        #[derive(ToSchema, Validate, Deserialize)]
        pub struct Payload {
            /// The size, one the paid settings offer: CPU threads, memory and disk in MiB (whole
            /// GB).
            #[garde(range(min = 1, max = 1_000_000))]
            cpu_threads: i32,
            #[garde(range(min = 1024))]
            memory: i64,
            #[garde(range(min = 1024))]
            disk: i64,
            #[garde(skip)]
            location_uuid: uuid::Uuid,
            #[garde(length(chars, min = 1, max = 191))]
            #[schema(min_length = 1, max_length = 191)]
            name: compact_str::CompactString,
            #[garde(skip)]
            egg_uuid: uuid::Uuid,
            #[garde(inner(length(chars, min = 1, max = 64)))]
            #[serde(default)]
            variant: Option<compact_str::CompactString>,
            #[garde(skip)]
            #[serde(default)]
            eula: bool,
        }

        #[derive(ToSchema, Serialize)]
        struct Response {
            server: shared::models::server::ApiServer,
        }

        /// Orders a paid server of the size given: the price comes from the paid settings, its first
        /// month is taken from the account's noprofit.space Funds and the server is made (given
        /// back when it cannot be).
        #[utoipa::path(post, path = "/", responses(
            (status = OK, body = inline(Response)),
            (status = BAD_REQUEST, body = ApiError),
            (status = PAYMENT_REQUIRED, body = ApiError),
            (status = CONFLICT, body = ApiError),
        ), request_body = inline(Payload))]
        pub async fn route(
            state: GetState,
            permissions: GetPermissionManager,
            user: GetUser,
            activity_logger: GetUserActivityLogger,
            shared::Payload(data): shared::Payload<Payload>,
        ) -> ApiResponseResult {
            if shared::noprofit::Link::by_user_uuid(&state.database, user.uuid)
                .await?
                .is_some_and(|link| link.is_cn())
            {
                return ApiResponse::error("Paid plans are not available for this account region.")
                    .with_status(StatusCode::FORBIDDEN)
                    .ok();
            }
            if let Err(errors) = shared::utils::validate_data(&data) {
                return ApiResponse::new_serialized(ApiError::new_strings_value(errors))
                    .with_status(StatusCode::BAD_REQUEST)
                    .ok();
            }

            permissions.has_user_permission("servers.deploy")?;

            let gb = shared::dedicated::GB;
            let size = match (
                i32::try_from(data.memory / gb),
                i32::try_from(data.disk / gb),
            ) {
                (Ok(memory), Ok(disk)) if data.memory % gb == 0 && data.disk % gb == 0 => {
                    shared::dedicated::Size {
                        threads: data.cpu_threads,
                        memory,
                        disk,
                    }
                }
                _ => {
                    return ApiResponse::error("memory and disk are whole GB (1024 MiB)")
                        .with_status(StatusCode::BAD_REQUEST)
                        .ok();
                }
            };

            let server = match shared::dedicated::order(
                &state,
                &user,
                CreateRequest {
                    name: data.name.trim().into(),
                    egg_uuid: data.egg_uuid,
                    location_uuid: data.location_uuid,
                    plan_uuid: None,
                    size: None,
                    variant: data.variant,
                    eula: data.eula,
                    subdomain: None,
                    subdomain_domain_uuid: None,
                },
                size,
            )
            .await
            {
                Ok(server) => server,
                Err(shared::dedicated::OrderError::Create(
                    shared::server_creation::CreateError::Other(err),
                )) => return Err(err.into()),
                Err(err) => {
                    return ApiResponse::error(err.message())
                        .with_status(
                            StatusCode::from_u16(err.status()).unwrap_or(StatusCode::BAD_REQUEST),
                        )
                        .ok();
                }
            };

            activity_logger
                .log(
                    "server:create",
                    serde_json::json!({
                        "uuid": server.uuid,
                        "name": server.name,
                        "egg_uuid": server.egg.uuid,
                        "node_uuid": server.node.uuid,
                        "location_uuid": data.location_uuid,
                        "dedicated": true,
                        "cpu": server.cpu,
                        "memory": server.memory,
                        "disk": server.disk,
                    }),
                )
                .await;

            ApiResponse::new_serialized(Response {
                server: server.into_api_object(&state, &user).await?,
            })
            .ok()
        }
    }
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .routes(routes!(get::route))
        .nest(
            "/dedicated",
            OpenApiRouter::new()
                .routes(routes!(dedicated::get::route, dedicated::post::route))
                .with_state(state.clone()),
        )
        .with_state(state.clone())
}
