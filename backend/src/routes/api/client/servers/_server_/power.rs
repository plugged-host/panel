use super::State;
use utoipa_axum::{router::OpenApiRouter, routes};

mod post {
    use axum::http::StatusCode;
    use serde::{Deserialize, Serialize};
    use shared::{
        ApiError, GetState,
        models::{
            server::{GetServer, GetServerActivityLogger},
            user::{GetPermissionManager, GetUser},
        },
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Deserialize)]
    pub struct Payload {
        #[serde(alias = "signal")]
        action: wings_api::ServerPowerAction,
    }

    #[derive(ToSchema, Serialize)]
    struct Response {
        /// plugged.host: the start gate that holds this start (202), see shared/src/start_gates.rs
        #[serde(skip_serializing_if = "Option::is_none")]
        gate: Option<&'static str>,
        /// plugged.host: where the user goes instead (202)
        #[serde(skip_serializing_if = "Option::is_none")]
        url: Option<String>,
    }

    #[utoipa::path(post, path = "/", responses(
        (status = OK, body = inline(Response)),
        (status = ACCEPTED, body = inline(Response)),
        (status = UNAUTHORIZED, body = ApiError),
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
        user: GetUser,
        server: GetServer,
        activity_logger: GetServerActivityLogger,
        shared::Payload(data): shared::Payload<Payload>,
    ) -> ApiResponseResult {
        permissions.has_server_permission(match data.action {
            wings_api::ServerPowerAction::Start => "control.start",
            wings_api::ServerPowerAction::Stop => "control.stop",
            wings_api::ServerPowerAction::Kill => "control.stop",
            wings_api::ServerPowerAction::Restart => "control.restart",
        })?;

        // plugged.host: a start gate may hold the start and send the user to its page instead
        if let Some(held) = shared::start_gates::run(&state, &server.0, &user.0, data.action).await
        {
            return ApiResponse::new_serialized(Response {
                gate: Some(held.gate),
                url: Some(held.url),
            })
            .with_status(StatusCode::ACCEPTED)
            .ok();
        }

        tokio::spawn(async move {
            // plugged.host: Atlas servers run as isolated sandboxes backed by persistent Volumes
            if server.platform == shared::platform::Platform::Atlas {
                let atlas = state.settings.get_as(|s| s.atlas.clone()).await?;
                let secret = atlas
                    .gateway_shared_secret
                    .as_deref()
                    .filter(|s| !s.is_empty())
                    .ok_or_else(|| anyhow::anyhow!("Atlas service is not configured"))?;
                let gw = shared::atlas::AtlasGatewayClient::new(
                    &state.client,
                    &atlas.gateway_url,
                    secret,
                );
                match data.action {
                    wings_api::ServerPowerAction::Stop | wings_api::ServerPowerAction::Kill => {
                        gw.stop_sandbox(server.uuid).await?;
                        sqlx::query(
                            "UPDATE atlas_sandboxes SET state = 'stopped', sandbox_id = NULL, tunnel_endpoints = '[]'::jsonb, updated = NOW() WHERE server_uuid = $1",
                        )
                        .bind(server.uuid)
                        .execute(state.database.write())
                        .await?;
                    }
                    wings_api::ServerPowerAction::Start | wings_api::ServerPowerAction::Restart => {
                        if let (Some(id), Some(sec)) = (
                            atlas.token_id.as_deref().filter(|s| !s.is_empty()),
                            atlas.token_secret.as_deref().filter(|s| !s.is_empty()),
                        ) {
                            gw.configure_credentials(id, sec).await?;
                        }
                        let sandbox = shared::atlas::get_sandbox(&state.database, server.uuid)
                            .await?
                            .ok_or_else(|| anyhow::anyhow!("Atlas server record missing"))?;
                        let mut tcp_ports: Vec<i32> = sqlx::query_scalar(
                            r#"
                            SELECT na.port
                            FROM server_allocations sa
                            JOIN node_allocations na ON na.uuid = sa.allocation_uuid
                            WHERE sa.server_uuid = $1
                            ORDER BY (sa.uuid = $2) DESC, na.port ASC
                            LIMIT $3
                            "#,
                        )
                        .bind(server.uuid)
                        .bind(server.allocation.as_ref().map(|a| a.uuid))
                        .bind(atlas.max_ports as i64)
                        .fetch_all(state.database.read())
                        .await?;
                        if tcp_ports.is_empty() {
                            tcp_ports.push(25565);
                        }
                        let primary_port = tcp_ports[0].to_string();

                        // Load egg variable defaults + server overrides so startup placeholders expand cleanly
                        let mut env = std::collections::BTreeMap::new();
                        let default_vars: Vec<(String, String)> = sqlx::query_as(
                            "SELECT env_variable, COALESCE(default_value, '') FROM nest_egg_variables WHERE egg_uuid = $1",
                        )
                        .bind(server.egg.uuid)
                        .fetch_all(state.database.read())
                        .await?;
                        for (k, v) in default_vars {
                            env.insert(k, v);
                        }
                        let server_vars: Vec<(String, String)> = sqlx::query_as(
                            r#"
                            SELECT nev.env_variable, sv.value
                            FROM server_variables sv
                            JOIN nest_egg_variables nev ON nev.uuid = sv.variable_uuid
                            WHERE sv.server_uuid = $1
                            "#,
                        )
                        .bind(server.uuid)
                        .fetch_all(state.database.read())
                        .await?;
                        for (k, v) in server_vars {
                            env.insert(k, v);
                        }
                        env.insert("SERVER_MEMORY".into(), server.memory.max(256).to_string());
                        env.insert("SERVER_IP".into(), "0.0.0.0".into());
                        env.insert("SERVER_PORT".into(), primary_port);
                        env.insert("P_SERVER_UUID".into(), server.uuid.to_string());
                        env.entry("EULA".into()).or_insert_with(|| "TRUE".into());

                        let mut startup = server.startup.to_string();
                        for (k, v) in &env {
                            startup = startup.replace(&format!("{{{{{k}}}}}"), v);
                        }

                        // Load optional egg install script so empty Atlas volumes bootstrap on first start
                        let install_row: Option<(Option<String>, Option<String>, Option<String>)> =
                            sqlx::query_as(
                                r#"
                                SELECT
                                    config_script->>'container',
                                    config_script->>'entrypoint',
                                    config_script->>'content'
                                FROM nest_eggs
                                WHERE uuid = $1
                                "#,
                            )
                            .bind(server.egg.uuid)
                            .fetch_optional(state.database.read())
                            .await?;
                        let (install_image, install_entrypoint, install_script) = install_row
                            .map(|(img, ent, scr)| {
                                (
                                    img.filter(|s| !s.trim().is_empty()),
                                    ent.filter(|s| !s.trim().is_empty()),
                                    scr.filter(|s| !s.trim().is_empty()),
                                )
                            })
                            .unwrap_or((None, None, None));

                        let started = gw
                            .start_sandbox(&shared::atlas::client::StartSandboxRequest {
                                server_uuid: server.uuid,
                                region: &sandbox.region,
                                volume_name: &sandbox.volume_name,
                                image: &server.image,
                                startup: &startup,
                                cpu_millicores: (server.cpu.max(100) * 10),
                                memory_mb: server.memory.max(256),
                                tcp_ports: &tcp_ports,
                                timeout_seconds: atlas.max_session_minutes * 60,
                                env: &env,
                                install_image: install_image.as_deref(),
                                install_entrypoint: install_entrypoint.as_deref(),
                                install_script: install_script.as_deref(),
                            })
                            .await?;
                        shared::atlas::record_tunnels(
                            &state,
                            server.uuid,
                            started.sandbox_id.as_deref(),
                            started.expires_at,
                            &started.tunnel_endpoints,
                        )
                        .await?;
                    }
                }

                activity_logger
                    .log(
                        "server:power.action",
                        serde_json::json!({ "action": data.action }),
                    )
                    .await;

                return ApiResponse::new_serialized(Response {
                    gate: None,
                    url: None,
                })
                .ok();
            }

            server
                .node
                .fetch_cached(&state.database)
                .await?
                .api_client(&state.database)
                .await?
                .post_servers_server_power(
                    server.uuid,
                    &wings_api::servers_server_power::post::RequestBody {
                        action: data.action,
                        wait_seconds: None,
                    },
                )
                .await?;

            activity_logger
                .log(
                    "server:power.action",
                    serde_json::json!({
                        "action": data.action
                    }),
                )
                .await;

            ApiResponse::new_serialized(Response {
                gate: None,
                url: None,
            })
            .ok()
        })
        .await?
    }
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .routes(routes!(post::route))
        .with_state(state.clone())
}
