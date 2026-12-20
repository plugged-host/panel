//! plugged.host: Admin › Announcements › Images (upload, list, delete image attachments).

use super::State;
use axum::extract::DefaultBodyLimit;
use utoipa_axum::{
    router::{OpenApiRouter, UtoipaMethodRouterExt},
    routes,
};

const MAX_IMAGES_PER_ANNOUNCEMENT: i64 = 6;
const MAX_IMAGE_BYTES: usize = 8 * 1024 * 1024;

mod get {
    use crate::routes::api::admin::announcements::_announcement_::GetAnnouncement;
    use serde::Serialize;
    use shared::{
        GetState,
        models::{
            announcement::{Announcement, ApiAnnouncementImage},
            user::GetPermissionManager,
        },
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {
        images: Vec<ApiAnnouncementImage>,
    }

    #[utoipa::path(get, path = "/", responses(
        (status = OK, body = inline(Response)),
    ))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        announcement: GetAnnouncement,
    ) -> ApiResponseResult {
        permissions.has_admin_permission("announcements.read")?;
        let images = Announcement::images_for(&state, announcement.uuid).await?;
        ApiResponse::new_serialized(Response { images }).ok()
    }
}

mod post {
    use super::{MAX_IMAGE_BYTES, MAX_IMAGES_PER_ANNOUNCEMENT};
    use crate::routes::api::admin::announcements::_announcement_::GetAnnouncement;
    use axum::http::StatusCode;
    use serde::Serialize;
    use shared::{
        GetState,
        models::{
            announcement::ApiAnnouncementImage, user::GetPermissionManager,
        },
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {
        images: Vec<ApiAnnouncementImage>,
    }

    fn allowed_image(filename: &str) -> Option<(&'static str, &'static str)> {
        let ext = std::path::Path::new(filename)
            .extension()
            .and_then(|e| e.to_str())?
            .to_ascii_lowercase();
        match ext.as_str() {
            "png" => Some(("png", "image/png")),
            "jpg" | "jpeg" => Some(("jpg", "image/jpeg")),
            "gif" => Some(("gif", "image/gif")),
            "webp" => Some(("webp", "image/webp")),
            _ => None,
        }
    }

    #[utoipa::path(post, path = "/", responses(
        (status = OK, body = inline(Response)),
        (status = BAD_REQUEST, body = shared::ApiError),
    ))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        announcement: GetAnnouncement,
        mut multipart: axum::extract::Multipart,
    ) -> ApiResponseResult {
        permissions.has_admin_permission("announcements.update")?;

        let mut existing: i64 = sqlx::query_scalar(
            "SELECT COUNT(*)::bigint FROM announcement_images WHERE announcement_uuid = $1",
        )
        .bind(announcement.uuid)
        .fetch_one(state.database.read())
        .await?;

        let urls = state.storage.retrieve_urls().await?;
        let mut uploaded = Vec::new();

        while let Some(field) = multipart
            .next_field()
            .await
            .map_err(|err| anyhow::anyhow!("invalid upload: {err}"))?
        {
            let Some(raw_name) = field.file_name().map(str::to_string) else {
                continue;
            };
            if existing >= MAX_IMAGES_PER_ANNOUNCEMENT {
                return ApiResponse::error("at most 6 images per announcement")
                    .with_status(StatusCode::BAD_REQUEST)
                    .ok();
            }
            let filename = std::path::Path::new(&raw_name)
                .file_name()
                .and_then(|n| n.to_str())
                .unwrap_or("image")
                .chars()
                .filter(|c| !c.is_control())
                .take(200)
                .collect::<String>();
            let Some((ext, content_type)) = allowed_image(&filename) else {
                return ApiResponse::error("only PNG, JPEG, GIF, and WebP images are allowed")
                    .with_status(StatusCode::BAD_REQUEST)
                    .ok();
            };

            let data = field
                .bytes()
                .await
                .map_err(|err| anyhow::anyhow!("failed to read upload: {err}"))?;
            if data.is_empty() || data.len() > MAX_IMAGE_BYTES {
                return ApiResponse::error("each image must be between 1 byte and 8 MB")
                    .with_status(StatusCode::BAD_REQUEST)
                    .ok();
            }

            let image_uuid = uuid::Uuid::new_v4();
            let storage_path = format!(
                "assets/announcements/{}/{}.{}",
                announcement.uuid, image_uuid, ext
            );
            let cursor = std::io::Cursor::new(data.to_vec());
            let size = state
                .storage
                .store(&storage_path, cursor, content_type)
                .await? as i64;

            sqlx::query(
                r#"
                INSERT INTO announcement_images (uuid, announcement_uuid, storage_path, filename, content_type, size)
                VALUES ($1, $2, $3, $4, $5, $6)
                "#,
            )
            .bind(image_uuid)
            .bind(announcement.uuid)
            .bind(&storage_path)
            .bind(&filename)
            .bind(content_type)
            .bind(size)
            .execute(state.database.write())
            .await?;

            existing += 1;
            uploaded.push(ApiAnnouncementImage {
                uuid: image_uuid,
                url: urls.get_url(&storage_path),
                filename,
                content_type: content_type.to_string(),
                size,
            });
        }

        ApiResponse::new_serialized(Response { images: uploaded }).ok()
    }
}

mod delete {
    use crate::routes::api::admin::announcements::_announcement_::GetAnnouncement;
    use axum::{extract::Path, http::StatusCode};
    use serde::Serialize;
    use shared::{
        GetState,
        models::user::GetPermissionManager,
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct Response {}

    #[utoipa::path(delete, path = "/{image}", responses(
        (status = OK, body = inline(Response)),
        (status = NOT_FOUND, body = shared::ApiError),
    ))]
    pub async fn route(
        state: GetState,
        permissions: GetPermissionManager,
        announcement: GetAnnouncement,
        Path(ids): Path<(uuid::Uuid, uuid::Uuid)>,
    ) -> ApiResponseResult {
        let (_, image_uuid) = ids;
        permissions.has_admin_permission("announcements.update")?;

        let storage_path: Option<String> = sqlx::query_scalar(
            r#"
            DELETE FROM announcement_images
            WHERE uuid = $1 AND announcement_uuid = $2
            RETURNING storage_path
            "#,
        )
        .bind(image_uuid)
        .bind(announcement.uuid)
        .fetch_optional(state.database.write())
        .await?;

        let Some(storage_path) = storage_path else {
            return ApiResponse::error("image not found")
                .with_status(StatusCode::NOT_FOUND)
                .ok();
        };

        let _ = state.storage.remove(Some(storage_path)).await;
        ApiResponse::new_serialized(Response {}).ok()
    }
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .routes(routes!(get::route))
        .routes(routes!(post::route).layer(DefaultBodyLimit::max(MAX_IMAGE_BYTES * 6 + 1024 * 1024)))
        .routes(routes!(delete::route))
        .with_state(state.clone())
}
