// plugged.host: owner decisions are session-only, scoped to the current owner and staff member.
use axum::{Json, http::StatusCode};
use serde_json::json;
use shared::{
    GetState,
    models::user::GetPermissionManager,
    response::{ApiResponse, ApiResponseResult},
};
use uuid::Uuid;

#[derive(serde::Deserialize)]
pub struct Action {
    server: Uuid,
    action: String,
    request: Option<Uuid>,
    reason: Option<String>,
}

pub async fn handle(
    state: GetState,
    permissions: GetPermissionManager,
    Json(input): Json<Action>,
) -> ApiResponseResult {
    permissions.deny_while_impersonating()?;
    let denied = || ApiResponse::error("access denied").with_status(StatusCode::FORBIDDEN);
    if !permissions.scope().is_session() {
        return Err(denied());
    }
    let actor = permissions.user_uuid();
    let mut tx = state.database.write().begin().await?;
    let (owner, suspended, name) = sqlx::query_as::<_, (Uuid, bool, String)>(
        "SELECT owner_uuid,suspended,name FROM servers WHERE uuid=$1 FOR UPDATE",
    )
    .bind(input.server)
    .fetch_optional(&mut *tx)
    .await?
    .ok_or_else(denied)?;
    if actor != owner {
        permissions.has_admin_permission("servers.read")?;
        permissions.has_admin_permission("servers.request-access")?;
    }
    let mut refresh = None; // plugged.host
    match input.action.as_str() {
        "list" => {}
        "request" if actor != owner && !suspended => {
            let reason = input.reason.as_deref().unwrap_or_default().trim();
            if reason.is_empty() || reason.chars().count() > 500 {
                return Err(denied());
            }
            let inserted=sqlx::query("INSERT INTO server_staff_requests (server_uuid,owner_uuid,staff_uuid,reason)
              SELECT $1,$2,$3,$4 WHERE NOT EXISTS (SELECT 1 FROM server_staff_requests WHERE server_uuid=$1 AND owner_uuid=$2 AND staff_uuid=$3 AND status IN ('pending','approved') AND expires>now())")
              .bind(input.server).bind(owner).bind(actor).bind(reason).execute(&mut *tx).await?;
            if inserted.rows_affected() != 1 {
                return Err(
                    ApiResponse::error("request already active").with_status(StatusCode::CONFLICT)
                );
            }
        }
        "approve" | "deny" | "extend" | "revoke" if actor == owner => {
            let updated=sqlx::query_scalar::<_,Uuid>("UPDATE server_staff_requests SET status=CASE $4::text WHEN 'deny' THEN 'denied' WHEN 'revoke' THEN 'revoked' ELSE 'approved' END,
            expires=CASE $4 WHEN 'approve' THEN now()+interval '24 hours' WHEN 'extend' THEN expires+interval '24 hours' ELSE expires END
            WHERE uuid=$1 AND server_uuid=$2 AND owner_uuid=$3 AND expires>now()
            AND status=CASE WHEN $4 IN ('approve','deny') THEN 'pending' ELSE 'approved' END RETURNING staff_uuid")
             .bind(input.request).bind(input.server).bind(actor).bind(&input.action).fetch_optional(&mut *tx).await?;
            refresh = updated;
            if updated.is_none() {
                return Err(ApiResponse::error("request no longer active")
                    .with_status(StatusCode::CONFLICT));
            }
        }
        _ => return Err(denied()),
    }
    let rows=sqlx::query_scalar::<_,serde_json::Value>("SELECT jsonb_build_object('uuid',r.uuid,'staff',u.username,'reason',r.reason,'expires',extract(epoch from r.expires)*1000,
      'status',CASE WHEN r.status IN ('approved','pending') AND r.expires<=now() THEN 'expired' ELSE r.status END)
      FROM server_staff_requests r JOIN users u ON u.uuid=r.staff_uuid WHERE r.server_uuid=$1 AND r.owner_uuid=$2 AND ($2=$3 OR r.staff_uuid=$3)
      ORDER BY (r.status IN ('approved','pending') AND r.expires>now()) DESC,r.created DESC")
      .bind(input.server).bind(owner).bind(actor).fetch_all(&mut *tx).await?;
    tx.commit().await?;
    if let Some(staff) = refresh {
        shared::models::node::Node::invalidate_permissions_everywhere(
            &state.database,
            shared::models::node::PermissionsInvalidation {
                users: vec![staff],
                ..Default::default()
            },
        );
    }
    if input.action == "request" {
        shared::notifications::send(
            &state,
            owner,
            Some(input.server),
            "staffAccess",
            json!({"server":name}),
        )
        .await;
    }
    ApiResponse::new_serialized(json!({"requests":rows})).ok()
}
