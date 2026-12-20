//! plugged.host: Account › Announcements (history, server-side dismissals, reactions, replies).

use super::State;
use utoipa_axum::{router::OpenApiRouter, routes};

mod history {
    use serde::Serialize;
    use shared::{
        GetState,
        models::{
            announcement::{Announcement, ApiAnnouncementEntry},
            user::GetUser,
        },
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    pub struct Response {
        announcements: Vec<ApiAnnouncementEntry>,
    }

    #[utoipa::path(get, path = "/", responses(
        (status = OK, body = inline(Response)),
    ))]
    pub async fn route(state: GetState, user: GetUser) -> ApiResponseResult {
        let announcements = Announcement::history_for_user(&state, user.uuid).await?;
        ApiResponse::new_serialized(Response { announcements }).ok()
    }
}

mod dismissed {
    use serde::Serialize;
    use shared::{
        GetState,
        models::{announcement::Announcement, user::GetUser},
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    pub struct Response {
        uuids: Vec<uuid::Uuid>,
    }

    #[utoipa::path(get, path = "/dismissed", responses(
        (status = OK, body = inline(Response)),
    ))]
    pub async fn route(state: GetState, user: GetUser) -> ApiResponseResult {
        let uuids = Announcement::dismissed_uuids(&state.database, user.uuid).await?;
        ApiResponse::new_serialized(Response { uuids }).ok()
    }
}

mod dismiss {
    use axum::{extract::Path, http::StatusCode};
    use serde::Serialize;
    use shared::{
        GetState,
        models::{ByUuid, announcement::Announcement, user::GetUser},
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {}

    #[utoipa::path(post, path = "/{announcement}/dismiss", responses(
        (status = OK, body = inline(Response)),
        (status = NOT_FOUND, body = shared::ApiError),
    ))]
    pub async fn route(
        state: GetState,
        user: GetUser,
        Path(announcement_uuid): Path<uuid::Uuid>,
    ) -> ApiResponseResult {
        let Some(_) = Announcement::by_uuid_optional(&state.database, announcement_uuid).await?
        else {
            return ApiResponse::error("announcement not found")
                .with_status(StatusCode::NOT_FOUND)
                .ok();
        };
        Announcement::dismiss(&state.database, announcement_uuid, user.uuid).await?;
        ApiResponse::new_serialized(Response {}).ok()
    }
}

mod undismiss {
    use axum::extract::Path;
    use serde::Serialize;
    use shared::{
        GetState,
        models::{announcement::Announcement, user::GetUser},
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {}

    #[utoipa::path(delete, path = "/{announcement}/dismiss", responses(
        (status = OK, body = inline(Response)),
    ))]
    pub async fn route(
        state: GetState,
        user: GetUser,
        Path(announcement_uuid): Path<uuid::Uuid>,
    ) -> ApiResponseResult {
        Announcement::undismiss(&state.database, announcement_uuid, user.uuid).await?;
        ApiResponse::new_serialized(Response {}).ok()
    }
}

mod react {
    use axum::{extract::Path, http::StatusCode};
    use serde::{Deserialize, Serialize};
    use shared::{
        GetState,
        models::{
            ByUuid,
            announcement::{ANNOUNCEMENT_REACTIONS, Announcement, ApiAnnouncementReaction},
            user::GetUser,
        },
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Deserialize)]
    pub struct Payload {
        emoji: String,
    }

    #[derive(ToSchema, Serialize)]
    pub struct Response {
        reactions: Vec<ApiAnnouncementReaction>,
    }

    #[utoipa::path(post, path = "/{announcement}/reactions", responses(
        (status = OK, body = inline(Response)),
        (status = BAD_REQUEST, body = shared::ApiError),
        (status = NOT_FOUND, body = shared::ApiError),
    ), request_body = inline(Payload))]
    pub async fn route(
        state: GetState,
        user: GetUser,
        Path(announcement_uuid): Path<uuid::Uuid>,
        shared::Payload(data): shared::Payload<Payload>,
    ) -> ApiResponseResult {
        let emoji = data.emoji.trim();
        if !ANNOUNCEMENT_REACTIONS.contains(&emoji) {
            return ApiResponse::error("invalid reaction")
                .with_status(StatusCode::BAD_REQUEST)
                .ok();
        }
        let Some(announcement) =
            Announcement::by_uuid_optional(&state.database, announcement_uuid).await?
        else {
            return ApiResponse::error("announcement not found")
                .with_status(StatusCode::NOT_FOUND)
                .ok();
        };
        if !announcement.enabled {
            return ApiResponse::error("announcement not found")
                .with_status(StatusCode::NOT_FOUND)
                .ok();
        }
        let reactions =
            Announcement::toggle_reaction(&state.database, announcement_uuid, user.uuid, emoji)
                .await?;
        ApiResponse::new_serialized(Response { reactions }).ok()
    }
}

mod replies_list {
    use axum::{extract::Path, http::StatusCode};
    use serde::Serialize;
    use shared::{
        GetState,
        models::{
            ByUuid,
            announcement::{Announcement, ApiAnnouncementReply},
            user::GetUser,
        },
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    pub struct Response {
        replies: Vec<ApiAnnouncementReply>,
    }

    #[utoipa::path(get, path = "/{announcement}/replies", responses(
        (status = OK, body = inline(Response)),
        (status = NOT_FOUND, body = shared::ApiError),
    ))]
    pub async fn route(
        state: GetState,
        user: GetUser,
        Path(announcement_uuid): Path<uuid::Uuid>,
    ) -> ApiResponseResult {
        let Some(announcement) =
            Announcement::by_uuid_optional(&state.database, announcement_uuid).await?
        else {
            return ApiResponse::error("announcement not found")
                .with_status(StatusCode::NOT_FOUND)
                .ok();
        };
        if !announcement.enabled {
            return ApiResponse::error("announcement not found")
                .with_status(StatusCode::NOT_FOUND)
                .ok();
        }
        let replies =
            Announcement::replies_for(&state.database, announcement_uuid, user.uuid, user.admin)
                .await?;
        ApiResponse::new_serialized(Response { replies }).ok()
    }
}

mod reply_create {
    use axum::{extract::Path, http::StatusCode};
    use serde::{Deserialize, Serialize};
    use shared::{
        GetState,
        models::{
            ByUuid,
            announcement::{Announcement, ApiAnnouncementReply},
            user::GetUser,
        },
        response::{ApiResponse, ApiResponseResult},
    };
    use sqlx::Row;
    use utoipa::ToSchema;

    #[derive(ToSchema, Deserialize)]
    pub struct Payload {
        body: String,
    }

    #[derive(ToSchema, Serialize)]
    pub struct Response {
        reply: ApiAnnouncementReply,
    }

    #[utoipa::path(post, path = "/{announcement}/replies", responses(
        (status = OK, body = inline(Response)),
        (status = BAD_REQUEST, body = shared::ApiError),
        (status = FORBIDDEN, body = shared::ApiError),
        (status = TOO_MANY_REQUESTS, body = shared::ApiError),
        (status = NOT_FOUND, body = shared::ApiError),
    ), request_body = inline(Payload))]
    pub async fn route(
        state: GetState,
        user: GetUser,
        Path(announcement_uuid): Path<uuid::Uuid>,
        shared::Payload(data): shared::Payload<Payload>,
    ) -> ApiResponseResult {
        if user.suspended {
            return ApiResponse::error("suspended accounts cannot reply to announcements")
                .with_status(StatusCode::FORBIDDEN)
                .ok();
        }
        let body = data.body.trim();
        let chars = body.chars().count();
        if chars == 0 || chars > 1000 {
            return ApiResponse::error("reply must be between 1 and 1000 characters")
                .with_status(StatusCode::BAD_REQUEST)
                .ok();
        }
        let Some(announcement) =
            Announcement::by_uuid_optional(&state.database, announcement_uuid).await?
        else {
            return ApiResponse::error("announcement not found")
                .with_status(StatusCode::NOT_FOUND)
                .ok();
        };
        if !announcement.enabled {
            return ApiResponse::error("announcement not found")
                .with_status(StatusCode::NOT_FOUND)
                .ok();
        }

        let recent: i64 = sqlx::query_scalar(
            r#"
            SELECT COUNT(*)::bigint FROM announcement_replies
            WHERE user_uuid = $1 AND created > NOW() - INTERVAL '10 seconds'
            "#,
        )
        .bind(user.uuid)
        .fetch_one(state.database.read())
        .await?;
        if recent > 0 && !user.admin {
            return ApiResponse::error("please wait a few seconds before replying again")
                .with_status(StatusCode::TOO_MANY_REQUESTS)
                .ok();
        }

        let row = sqlx::query(
            r#"
            INSERT INTO announcement_replies (announcement_uuid, user_uuid, body)
            VALUES ($1, $2, $3)
            RETURNING uuid, created
            "#,
        )
        .bind(announcement_uuid)
        .bind(user.uuid)
        .bind(body)
        .fetch_one(state.database.write())
        .await?;
        let created: chrono::NaiveDateTime = row.try_get("created")?;
        ApiResponse::new_serialized(Response {
            reply: ApiAnnouncementReply {
                uuid: row.try_get("uuid")?,
                username: user.username.to_string(),
                is_staff: user.admin,
                body: body.to_string(),
                created: created.and_utc(),
                can_delete: true,
            },
        })
        .ok()
    }
}

mod reply_delete {
    use axum::{extract::Path, http::StatusCode};
    use serde::Serialize;
    use shared::{
        GetState,
        models::user::GetUser,
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {}

    #[utoipa::path(delete, path = "/{announcement}/replies/{reply}", responses(
        (status = OK, body = inline(Response)),
        (status = NOT_FOUND, body = shared::ApiError),
    ))]
    pub async fn route(
        state: GetState,
        user: GetUser,
        Path((announcement_uuid, reply_uuid)): Path<(uuid::Uuid, uuid::Uuid)>,
    ) -> ApiResponseResult {
        let deleted = if user.admin {
            sqlx::query(
                r#"
                DELETE FROM announcement_replies
                WHERE uuid = $1 AND announcement_uuid = $2
                "#,
            )
            .bind(reply_uuid)
            .bind(announcement_uuid)
            .execute(state.database.write())
            .await?
            .rows_affected()
        } else {
            sqlx::query(
                r#"
                DELETE FROM announcement_replies
                WHERE uuid = $1 AND announcement_uuid = $2 AND user_uuid = $3
                "#,
            )
            .bind(reply_uuid)
            .bind(announcement_uuid)
            .bind(user.uuid)
            .execute(state.database.write())
            .await?
            .rows_affected()
        };

        if deleted == 0 {
            return ApiResponse::error("reply not found")
                .with_status(StatusCode::NOT_FOUND)
                .ok();
        }
        ApiResponse::new_serialized(Response {}).ok()
    }
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .routes(routes!(history::route))
        .routes(routes!(dismissed::route))
        .routes(routes!(dismiss::route))
        .routes(routes!(undismiss::route))
        .routes(routes!(react::route))
        .routes(routes!(replies_list::route))
        .routes(routes!(reply_create::route))
        .routes(routes!(reply_delete::route))
        .with_state(state.clone())
}
