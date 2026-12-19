use super::State;
use axum::{
    extract::Request,
    http::StatusCode,
    middleware::Next,
    response::{IntoResponse, Response},
};
use shared::{
    GetState,
    models::{
        admin_activity::AdminActivityLogger,
        user::{GetAuthMethod, GetUser, GetUserImpersonator},
    },
    response::ApiResponse,
};
use std::sync::Arc;
use utoipa_axum::router::OpenApiRouter;

mod abuse; // plugged.host
mod activity;
mod announcements;
mod assets;
mod backup_configurations;
// plugged.host: managed database instances removed (docs/upstream.md)
// mod database_agent_hosts;
// plugged.host: managed database instances removed (docs/upstream.md)
// mod database_agent_templates;
mod database_hosts;
mod discord; // plugged.host
mod domains; // plugged.host
// plugged.host: devices removed (docs/upstream.md)
// mod devices;
mod egg_configurations;
mod egg_repositories;
mod eggs;
// plugged.host: the Extensions page removed (docs/upstream.md)
// mod extensions;
mod locations;
// plugged.host: mounts removed (docs/upstream.md)
// mod mounts;
mod ad_banners; // plugged.host
mod nests;
mod nodes;
mod oauth_providers;
mod partners; // plugged.host
mod plans; // plugged.host
mod platforms; // plugged.host: Edge & Atlas management
mod roles;
mod rux; // plugged.host
mod servers;
mod settings;
mod stats;
mod status; // plugged.host
mod suggestions; // plugged.host
mod system;
mod system_backup_policies;
mod tickets; // plugged.host
mod users;

pub async fn auth(
    state: GetState,
    ip: shared::GetIp,
    user: GetUser,
    user_impersonator: GetUserImpersonator,
    auth: GetAuthMethod,
    mut req: Request,
    next: Next,
) -> Result<Response, StatusCode> {
    if !user.admin
        && user
            .role
            .as_ref()
            .is_none_or(|r| r.admin_permissions.is_empty())
    {
        return Ok(ApiResponse::error("unauthorized")
            .with_status(StatusCode::UNAUTHORIZED)
            .into_response());
    }

    req.extensions_mut().insert(AdminActivityLogger {
        state: Arc::clone(&state),
        user_uuid: user.uuid,
        impersonator_uuid: user_impersonator.as_ref().map(|i| i.uuid),
        api_key_uuid: auth.api_key_uuid(),
        ip: ip.0,
    });
    req.extensions_mut().insert(user.0);
    req.extensions_mut().insert(user_impersonator.0);
    req.extensions_mut().insert(auth.0);

    Ok(next.run(req).await)
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .nest("/system", system::router(state))
        .nest("/stats", stats::router(state))
        .nest("/settings", settings::router(state))
        .nest("/assets", assets::router(state))
        .nest("/locations", locations::router(state))
        .nest("/plans", plans::router(state)) // plugged.host
        .nest("/platforms", platforms::router(state)) // plugged.host: Edge & Atlas
        .nest("/ad-banners", ad_banners::router(state)) // plugged.host
        .nest("/servers", servers::router(state))
        .nest("/nodes", nodes::router(state))
        .nest("/nests", nests::router(state))
        .nest("/egg-repositories", egg_repositories::router(state))
        .nest("/egg-configurations", egg_configurations::router(state))
        .nest("/eggs", eggs::router(state))
        .nest("/database-hosts", database_hosts::router(state))
        .nest("/domains", domains::router(state)) // plugged.host
        .nest("/discord", discord::router(state)) // plugged.host
        .nest("/rux", rux::router(state)) // plugged.host
        // .nest("/database-agent-hosts", database_agent_hosts::router(state))
        // .nest("/database-agent-templates", database_agent_templates::router(state))
        .nest(
            "/backup-configurations",
            backup_configurations::router(state),
        )
        .nest(
            "/system-backup-policies",
            system_backup_policies::router(state),
        )
        .nest("/oauth-providers", oauth_providers::router(state))
        // .nest("/mounts", mounts::router(state))
        // .nest("/devices", devices::router(state))
        .nest("/users", users::router(state))
        .nest("/roles", roles::router(state))
        // .nest("/extensions", extensions::router(state))
        .nest("/activity", activity::router(state))
        .nest("/announcements", announcements::router(state))
        .nest("/status", status::router(state)) // plugged.host
        .nest("/abuse", abuse::router(state)) // plugged.host
        .nest("/partners", partners::router(state)) // plugged.host
        .nest("/tickets", tickets::router(state)) // plugged.host
        .nest("/suggestions", suggestions::router(state)) // plugged.host
        .route_layer(axum::middleware::from_fn_with_state(state.clone(), auth))
        .route_layer(axum::middleware::from_fn_with_state(
            state.clone(),
            super::client::auth,
        ))
        .with_state(state.clone())
}
