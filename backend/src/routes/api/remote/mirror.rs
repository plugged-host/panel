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
