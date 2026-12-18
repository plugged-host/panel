use super::State;
use axum::{
    extract::{Path, Request},
    http::StatusCode,
    middleware::Next,
    response::{IntoResponse, Response},
};
use shared::{
    GetState,
    models::{server::Server, user::GetPermissionManager},
    response::ApiResponse,
};
use utoipa_axum::{router::OpenApiRouter, routes};

mod allocations;
mod backups;
mod clear_state;
mod databases;
// plugged.host: devices removed (docs/upstream.md)
// mod devices;
mod logs;
mod subdomains; // plugged.host
// plugged.host: mounts removed (docs/upstream.md)
// mod mounts;
mod transfer;
mod variables;

// plugged.host: only the individually authorized detail response carries private fields.
#[derive(Clone)]
struct PrivateAccess(bool);

pub async fn auth(
    state: GetState,
    permissions: GetPermissionManager,
    Path(server): Path<Vec<String>>,
    mut req: Request,
    next: Next,
) -> Result<Response, StatusCode> {
    if let Err(err) = permissions.has_admin_permission("servers.read") {
        return Ok(err.into_response());
    }

    let server = Server::by_identifier(&state.database, &server[0]).await;
    let server = match server {
        Ok(Some(server)) => server,
        Ok(None) => {
            return Ok(ApiResponse::error("server not found")
                .with_status(StatusCode::NOT_FOUND)
                .into_response());
        }
        Err(err) => return Ok(ApiResponse::from(err).into_response()),
    };

    // plugged.host: only metadata and network reads remain public to staff.
    let path = req
        .extensions()
        .get::<axum::extract::MatchedPath>()
        .map(|p| p.as_str())
        .unwrap_or_default();
    let root = path.trim_end_matches('/').ends_with("/{server}");
    let metadata = req.method() == axum::http::Method::GET
        && (root
            || path.contains("/{server}/allocations")
            || path.contains("/{server}/subdomains"));
    let patch = root && req.method() == axum::http::Method::PATCH;
    let allowed = Server::staff_allowed(&state.database, server.uuid, permissions.user_uuid())
        .await
        .map_err(|_| StatusCode::SERVICE_UNAVAILABLE)?;
    if !allowed && !metadata && !patch {
        return Err(StatusCode::FORBIDDEN);
    }
    req.extensions_mut().insert(PrivateAccess(allowed));
    req.extensions_mut().insert(server);

    Ok(next.run(req).await)
}

mod get {
    use serde::Serialize;
    use shared::{
        ApiError, GetState,
        models::{IntoAdminApiObject, server::GetServer, user::GetPermissionManager},
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {
        server: shared::models::server::AdminApiServer,
        private_access: bool, // plugged.host
    }

    #[utoipa::path(get, path = "/", responses(
        (status = OK, body = inline(Response)),
        (status = NOT_FOUND, body = ApiError),
    ), params(
        (
            "server" = uuid::Uuid,
            description = "The server ID",
            example = "123e4567-e89b-12d3-a456-426614174000",
        ),
    ))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        server: GetServer,
        axum::Extension(super::PrivateAccess(private_access)): axum::Extension<
            super::PrivateAccess,
        >,
    ) -> ApiResponseResult {
        permissions.has_admin_permission("servers.read")?;
        let fields = private_access.then(|| (server.startup.clone(), server.labels.clone()));
        let mut server = server
            .0
            .into_admin_api_object(&state, &state.storage.retrieve_urls().await?)
            .await?;
        if let Some((startup, labels)) = fields {
            server.startup = startup;
            server.labels = labels;
        }
        ApiResponse::new_serialized(Response {
            server,
            private_access,
        })
        .ok()
    }
}

mod delete {
    use axum::http::StatusCode;
    use serde::{Deserialize, Serialize};
    use shared::{
        ApiError, GetState,
        models::{
            DeletableModel, admin_activity::GetAdminActivityLogger, server::GetServer,
            server_backup::ServerBackup, user::GetPermissionManager,
        },
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Deserialize)]
    pub struct Payload {
        #[serde(default)]
        force: bool,
        #[serde(default)]
        delete_backups: bool,
    }

    #[derive(ToSchema, Serialize)]
    struct Response {}

    #[utoipa::path(delete, path = "/", responses(
        (status = OK, body = inline(Response)),
        (status = NOT_FOUND, body = ApiError),
        (status = EXPECTATION_FAILED, body = ApiError),
    ), params(
        (
            "server" = uuid::Uuid,
            description = "The server ID",
            example = "123e4567-e89b-12d3-a456-426614174000",
        ),
    ), request_body = inline(Payload))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        server: GetServer,
        activity_logger: GetAdminActivityLogger,
        shared::Payload(data): shared::Payload<Payload>,
    ) -> ApiResponseResult {
        permissions.has_admin_permission("servers.delete")?;

        let backups = if data.delete_backups {
            ServerBackup::all_by_server_uuid(&state.database, server.uuid).await?
        } else {
            Vec::new()
        };

        if let Err(err) = server
            .delete(
                &state,
                shared::models::server::DeleteServerOptions {
                    force: data.force,
                    ..Default::default()
                },
            )
            .await
        {
            tracing::error!("failed to delete server: {:?}", err);

            let (err, status) = shared::response::extract_readable_message(&err)
                .unwrap_or_else(|| (err.to_string(), StatusCode::EXPECTATION_FAILED));

            return ApiResponse::error(format!("failed to delete server: {err}"))
                .with_status(status)
                .ok();
        }

        if data.delete_backups {
            for backup in backups {
                let backup_uuid = backup.uuid;

                if let Err(err) = backup.delete(&state, Default::default()).await {
                    tracing::error!(server = %server.uuid, backup = %backup_uuid, "failed to delete backup: {:?}", err);

                    let (err, status) = shared::response::extract_readable_message(&err)
                        .unwrap_or_else(|| (err.to_string(), StatusCode::EXPECTATION_FAILED));

                    if !data.force {
                        return ApiResponse::error(format!("failed to delete backup: {err}"))
                            .with_status(status)
                            .ok();
                    }
                }
            }
        }

        activity_logger
            .log(
                "server:delete",
                serde_json::json!({
                    "uuid": server.uuid,
                    "name": server.name,
                }),
            )
            .await;

        ApiResponse::new_serialized(Response {}).ok()
    }
}

mod patch {
    use axum::http::StatusCode;
    use serde::Serialize;
    use shared::{
        ApiError, GetState,
        models::{
            UpdatableModel,
            admin_activity::GetAdminActivityLogger,
            server::{GetServer, UpdateServerOptions},
            user::{GetPermissionManager, GetUser},
        },
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {}

    #[utoipa::path(patch, path = "/", responses(
        (status = OK, body = inline(Response)),
        (status = NOT_FOUND, body = ApiError),
        (status = BAD_REQUEST, body = ApiError),
        (status = CONFLICT, body = ApiError),
    ), params(
        (
            "server" = uuid::Uuid,
            description = "The server ID",
            example = "123e4567-e89b-12d3-a456-426614174000",
        ),
    ), request_body = inline(UpdateServerOptions))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        user: GetUser, // plugged.host
        mut server: GetServer,
        activity_logger: GetAdminActivityLogger,
        shared::Payload(mut data): shared::Payload<UpdateServerOptions>, // plugged.host: mut
    ) -> ApiResponseResult {
        permissions.has_admin_permission("servers.update")?;

        // plugged.host: isolate review from arbitrary changes in the same PATCH.
        if data.suspended == Some(true) {
            permissions.has_admin_permission("servers.request-suspension")?;
            let Some(reason) = data
                .suspension_reason
                .clone()
                .flatten()
                .filter(|s| !s.trim().is_empty())
            else {
                return ApiResponse::error("a suspension reason is required")
                    .with_status(StatusCode::BAD_REQUEST)
                    .ok();
            };
            if server.suspended || !shared::abuse::review_manual(&state, &server, &reason).await? {
                return ApiResponse::error("Neo did not confirm a violation. Server unchanged.")
                    .with_status(StatusCode::CONFLICT)
                    .ok();
            }
            data = UpdateServerOptions {
                suspended: Some(true),
                suspension_reason: Some(Some(reason)),
                suspension_delete_at: data.suspension_delete_at,
                ..Default::default()
            };
        } else if !shared::models::server::Server::staff_allowed(
            &state.database,
            server.uuid,
            user.uuid,
        )
        .await?
        {
            return ApiResponse::error("owner approval required")
                .with_status(StatusCode::FORBIDDEN)
                .ok();
        }
        data.suspended_by = Some(user.uuid); // plugged.host: who suspended it, if this suspends it

        let limits = data.limits;
        let feature_limits = data.feature_limits.clone();
        let egg_changed = data
            .egg_uuid
            .is_some_and(|egg_uuid| egg_uuid != server.egg.uuid);
        match server.update(&state, data).await {
            Ok(_) => {}
            Err(err) if err.is_unique_violation() => {
                return ApiResponse::error("server with external id already exists")
                    .with_status(StatusCode::CONFLICT)
                    .ok();
            }
            Err(err) => return ApiResponse::from(err).ok(),
        }

        activity_logger
            .log(
                "server:update",
                serde_json::json!({
                    "uuid": server.uuid,
                    "owner_uuid": server.owner.uuid,
                    "egg_uuid": server.egg.uuid,

                    "external_id": server.external_id,
                    "name": server.name,
                    "description": server.description,
                    "limits": limits,
                    "pinned_cpus": server.pinned_cpus,
                    "startup": server.startup,
                    "image": server.image,
                    "labels": server.labels,
                    "timezone": server.timezone,
                    "trash": server.trash,

                    "hugepages_passthrough_enabled": server.hugepages_passthrough_enabled,
                    "kvm_passthrough_enabled": server.kvm_passthrough_enabled,

                    "feature_limits": feature_limits,

                    // plugged.host: the suspension and its reason
                    "suspended": server.suspended,
                    "suspension_reason": server.suspension.as_ref().and_then(|suspension| suspension.reason.as_ref()),
                    "suspension_delete_at": server.suspension.as_ref().and_then(|suspension| suspension.delete_at),
                }),
            )
            .await;

        if egg_changed {
            shared::tunnel::poke_nodes(&state.database).await;
        }

        tokio::spawn(async move {
            if let Err(err) = server.0.sync(&state).await {
                tracing::error!("failed to sync server on node: {:?}", err);
            }
        });

        ApiResponse::new_serialized(Response {}).ok()
    }
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .routes(routes!(get::route))
        .routes(routes!(delete::route))
        .routes(routes!(patch::route))
        .nest("/variables", variables::router(state))
        // .nest("/mounts", mounts::router(state))
        // .nest("/devices", devices::router(state))
        .nest("/transfer", transfer::router(state))
        .nest("/allocations", allocations::router(state))
        .nest("/clear-state", clear_state::router(state))
        .nest("/logs", logs::router(state))
        .nest("/backups", backups::router(state))
        .nest("/databases", databases::router(state))
        .nest("/subdomains", subdomains::router(state)) // plugged.host
        .route_layer(axum::middleware::from_fn_with_state(state.clone(), auth))
        .with_state(state.clone())
}
