//! plugged.host: a fresh game node becomes deployable after Wings answers the panel.
use axum::http::{HeaderMap, StatusCode};
use base64::{Engine, engine::general_purpose::STANDARD};
use shared::models::{
    CreatableModel,
    admin_activity::{AdminActivity, CreateAdminActivityOptions},
};
use shared::{
    GetState,
    models::{
        ByUuid,
        node::{GetNode, Node},
    },
    response::{ApiResponse, ApiResponseResult},
};

#[utoipa::path(get, path="/setup.sh", responses((status=OK, body=String)))]
pub async fn script() -> &'static str {
    include_str!("setup.sh")
}

fn capacity(bytes: u64) -> i64 {
    ((bytes / 1_048_576) * 9 / 10) as i64
}

fn valid_key(key: &str) -> bool {
    key.len() == 68
        && STANDARD.decode(key).is_ok_and(|bytes| {
            bytes.len() == 51 && bytes.starts_with(b"\0\0\0\x0bssh-ed25519\0\0\0\x20")
        })
}

#[utoipa::path(post, path="/setup", responses((status=OK), (status=CONFLICT)))]
pub async fn finish(state: GetState, node: GetNode, headers: HeaderMap) -> ApiResponseResult {
    let key = format!("node_setup::{}::{}", node.uuid, node.token_id);
    if state.cache.get::<String>(&key).await?.as_deref() != Some(node.url.as_str()) {
        return ApiResponse::error("no pending setup for this node")
            .with_status(StatusCode::CONFLICT)
            .ok();
    }
    // plugged.host: a key request never enables placement. Bind it to the authenticated node.
    if let Some(value) = headers.get("x-mirror-key") {
        let public_key = value.to_str().unwrap_or_default();
        if node.platform != shared::platform::Platform::Core
            || node.role.as_str() != "game"
            || !valid_key(public_key)
        {
            return ApiResponse::error("invalid mirror request")
                .with_status(StatusCode::BAD_REQUEST)
                .ok();
        }
        AdminActivity::create(
            &state,
            CreateAdminActivityOptions {
                user_uuid: None,
                impersonator_uuid: None,
                api_key_uuid: None,
                event: "node:mirror-key".into(),
                ip: None,
                data: serde_json::json!({"node_uuid":node.uuid, "public_key":public_key}),
                created: None,
            },
        )
        .await?;
        return ApiResponse::new_serialized(serde_json::json!({"queued":true})).ok();
    }
    let client = node.api_client(&state.database).await?;
    let stats = client.get_system_stats().await?.stats;
    let disk = client.get_public_resources().await?.disk;
    let memory = capacity(stats.memory.total);
    let space = capacity(disk.total.saturating_sub(disk.used));
    if memory == 0 || space == 0 {
        return ApiResponse::error("missing node capacity")
            .with_status(StatusCode::CONFLICT)
            .ok();
    }
    let updated = sqlx::query(
        "UPDATE nodes SET memory = $1, disk = $2, deployment_enabled = TRUE
         WHERE uuid = $3 AND token_id = $4 AND TRIM(TRAILING '/' FROM url) = TRIM(TRAILING '/' FROM $5) AND role = 'game'
         AND NOT deployment_enabled AND NOT maintenance_enabled
         AND NOT EXISTS (SELECT 1 FROM servers WHERE node_uuid = $3)
         AND EXISTS (SELECT 1 FROM node_allocations WHERE node_uuid = $3)",
    )
    .bind(memory)
    .bind(space)
    .bind(node.uuid)
    .bind(node.token_id.as_str())
    .bind(node.url.as_str())
    .execute(state.database.write())
    .await?;
    if updated.rows_affected() != 1 {
        return ApiResponse::error("node changed or has no allocations")
            .with_status(StatusCode::CONFLICT)
            .ok();
    }
    Node::invalidate_cached(&state.database, node.uuid).await;
    state.cache.invalidate(&key).await?;
    tracing::info!(node = %node.uuid, memory, space, "node setup completed");
    ApiResponse::new_serialized(serde_json::json!({"ready": true})).ok()
}

#[cfg(test)]
mod tests {
    #[test]
    fn only_accepts_one_ed25519_blob() {
        use base64::Engine;
        let mut blob = b"\0\0\0\x0bssh-ed25519\0\0\0\x20".to_vec();
        blob.extend([42; 32]);
        let key = super::STANDARD.encode(&blob);
        assert!(super::valid_key(&key));
        assert!(!super::valid_key(&format!("{key}\n")));
        blob[4] = 0;
        assert!(!super::valid_key(&super::STANDARD.encode(blob)));
        assert!(!super::valid_key("invalid"));
    }

    #[test]
    fn reserves_ten_percent_and_rounds_down() {
        assert_eq!(super::capacity(1024 * 1_048_576), 921);
        assert_eq!(super::capacity(0), 0);
        assert_eq!(super::capacity(u64::MAX), 15_832_967_439_973);
    }
}
