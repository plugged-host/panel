// plugged.host: accept successful batches only from the assigned daemon.
use shared::{
    GetState,
    models::node::GetNode,
    response::{ApiResponse, ApiResponseResult},
};
use uuid::Uuid;

#[utoipa::path(post,path="/mirror",responses((status=OK)))]
pub async fn report(
    state: GetState,
    node: GetNode,
    axum::Json(batch): axum::Json<std::collections::BTreeMap<Uuid, Option<u64>>>,
) -> ApiResponseResult {
    if batch.is_empty() || batch.len() > 256 {
        return ApiResponse::error("invalid mirror batch")
            .with_status(axum::http::StatusCode::BAD_REQUEST)
            .ok();
    }
    let ids = sqlx::query_scalar::<_, Uuid>(
        "SELECT uuid FROM servers WHERE node_uuid=$1 AND uuid=ANY($2)",
    )
    .bind(node.uuid)
    .bind(batch.keys().copied().collect::<Vec<_>>())
    .fetch_all(state.database.read())
    .await?;
    let now = chrono::Utc::now().timestamp();
    for id in ids {
        state
            .cache
            .set(
                &format!("mirror::{}::{id}", node.uuid),
                2592000,
                &(now, batch[&id]),
            )
            .await?;
    }
    ApiResponse::new_serialized(serde_json::json!({"ok":true})).ok()
}

#[derive(serde::Deserialize, utoipa::ToSchema)]
pub struct RestoreRequest {
    job: Option<Uuid>,
    success: Option<bool>,
}

// Only the selected destination may claim a queued restore or report its result.
#[utoipa::path(post,path="/mirror/restore",responses((status=OK)))]
pub async fn restore(
    state: GetState,
    node: GetNode,
    axum::Json(body): axum::Json<RestoreRequest>,
) -> ApiResponseResult {
    use hmac::{Hmac, KeyInit, Mac};
    use serde_json::json;
    let empty = || ApiResponse::new_serialized(json!({})).ok();
    let row = sqlx::query_as::<_, (Uuid, Uuid, Uuid, String, bool)>(
        "SELECT f.uuid,s.uuid,s.node_uuid,n.name,p.mode='drill' FROM server_failovers f
        JOIN servers s ON s.uuid=f.server_uuid AND s.node_uuid=f.source_node_uuid
        JOIN nodes n ON n.uuid=s.node_uuid
        JOIN node_failovers p ON p.uuid=f.node_failover_uuid AND p.status='running'
        WHERE f.destination_node_uuid=$1 AND f.status='queued' AND NOT s.suspended
        AND s.destination_node_uuid IS NULL AND (s.limbo_state IS NULL OR s.limbo_state='stopped')
        AND ($2::uuid IS NULL OR f.uuid=$2) ORDER BY f.updated LIMIT 1",
    )
    .bind(node.uuid)
    .bind(body.job)
    .fetch_optional(state.database.write())
    .await?;
    let Some((job, server, source, name, drill)) = row else {
        return empty();
    };
    let proof = format!("verified::{job}::{}", node.uuid);
    if body.job.is_some() {
        if let Some(ok) = body.success {
            state.cache.set(&proof, 7200, &ok).await?;
        }
        return empty();
    }
    if state.cache.get::<bool>(&proof).await?.is_some() {
        return empty();
    }
    let (Ok(host), Ok(port), Ok(public), Ok(key)) = (
        std::env::var("RECOVERY_HOST"),
        std::env::var("RECOVERY_PORT"),
        std::env::var("RECOVERY_PUBLIC"),
        std::env::var("RECOVERY_KEY"),
    ) else {
        return empty();
    };
    if key.len() < 32 {
        return empty();
    }
    let legacy = if name.bytes().all(|c| c.is_ascii_alphanumeric()) {
        name.to_ascii_lowercase()
    } else {
        "_".to_owned()
    };
    let payload = format!(
        "restore.{}.{}.{}.{}.{server}",
        chrono::Utc::now().timestamp() + 3600,
        job.simple(),
        source.simple(),
        legacy
    );
    let mut mac = Hmac::<sha2::Sha256>::new_from_slice(key.as_bytes()).expect("valid HMAC key");
    mac.update(payload.as_bytes());
    let password = format!("{payload}.{}", hex::encode(mac.finalize().into_bytes()));
    ApiResponse::new_serialized(json!({"drill":drill,"server":server,"job":job,"host":host,"port":port,"public":public,"password":password})).ok()
}
