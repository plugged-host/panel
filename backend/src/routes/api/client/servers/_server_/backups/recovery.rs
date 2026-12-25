// plugged.host: authorize current-file recovery independently of Wings.
use hmac::{Hmac, KeyInit, Mac};
use serde_json::json;
use shared::{
    GetState,
    models::{
        server::{GetServer, GetServerActivityLogger},
        user::{GetPermissionManager, GetUser},
    },
    response::{ApiResponse, ApiResponseResult},
};

#[derive(serde::Deserialize, utoipa::ToSchema)]
pub struct Params {
    download: bool,
}

#[utoipa::path(post,path="/recovery",responses((status=OK)))]
pub async fn route(
    state: GetState,
    user: GetUser,
    permissions: GetPermissionManager,
    server: GetServer,
    activity: GetServerActivityLogger,
    axum::Json(params): axum::Json<Params>,
) -> ApiResponseResult {
    permissions.has_server_permission("backups.download")?;
    let unavailable = || ApiResponse::new_serialized(json!({"available":false})).ok();
    let Some((origin, key)) = crate::recovery_settings() else {
        return unavailable();
    };
    if server.owner.uuid != user.uuid {
        return unavailable();
    }
    let Some((synced, bytes)) = state
        .cache
        .get::<(i64, Option<u64>)>(&format!("mirror::{}::{}", server.node.uuid, server.uuid))
        .await?
    else {
        return unavailable();
    };
    let name = sqlx::query_scalar::<_, String>(
        "SELECT n.name FROM servers s JOIN nodes n ON n.uuid=s.node_uuid JOIN node_telemetry t ON t.node_uuid=n.uuid
        WHERE s.uuid=$1 AND s.owner_uuid=$2 AND n.uuid=$3 AND NOT s.suspended AND s.destination_node_uuid IS NULL
        AND (s.limbo_state IS NULL OR s.limbo_state='stopped') AND NOT t.reachable AND t.consecutive_failures>=3 AND t.sampled>NOW()-interval '2 minutes'",
    )
    .bind(server.uuid)
    .bind(user.uuid)
    .bind(server.node.uuid)
    .fetch_optional(state.database.read())
    .await?;
    let Some(name) = name else {
        return unavailable();
    };
    if !params.download {
        return ApiResponse::new_serialized(
            json!({"available":true,"synced":synced,"bytes":bytes}),
        )
        .ok();
    }
    let legacy = if !name.is_empty()
        && name.len() <= 64
        && name.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'-')
    {
        name.to_ascii_lowercase()
    } else {
        String::from("_")
    };
    let payload = format!(
        "v1.{}.{}.{}.{}.{}",
        chrono::Utc::now().timestamp() + 90,
        uuid::Uuid::new_v4().simple(),
        server.node.uuid.simple(),
        legacy,
        server.uuid
    );
    let mut mac = Hmac::<sha2::Sha256>::new_from_slice(key.as_bytes()).expect("valid HMAC key");
    mac.update(payload.as_bytes());
    let ticket = format!("{payload}.{}", hex::encode(mac.finalize().into_bytes()));
    activity
        .log("server:recovery.download", json!({"synced":synced}))
        .await;
    ApiResponse::new_serialized(
        json!({"available":true,"url":format!("{origin}/download"),"ticket":ticket}),
    )
    .ok()
}
