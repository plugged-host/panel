//! plugged.host: why, since when, by whom and until when a server is suspended, next to the
//! native `servers.suspended` (docs/features/suspension.md).

use serde::{Deserialize, Serialize};
use sqlx::{Row, postgres::PgRow};
use utoipa::ToSchema;

/// What suspended a server.
#[derive(ToSchema, Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum SuspensionKind {
    /// An admin, from the server's page or the server list.
    Manual,
    /// The abuse checks.
    Abuse,
    /// noprofit.space (the account was banned or deleted there).
    Noprofit,
    /// A paid server's month was not paid (shared/src/dedicated.rs): lifted once it is.
    Unpaid,
    /// The central anti-alt review suspended the owner's noprofit.space account
    /// (crate::anti_alt, `noprofit::apply_snapshot`).
    Alt,
}

/// The reason written with an anti-alt suspension. Before the `alt` kind existed these were
/// written as `abuse` with this reason; [`SuspensionKind::read`] still knows them by it.
pub const ALT_REASON: &str = "Suspended by the anti-alt review; appeal through support.";

impl SuspensionKind {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Manual => "manual",
            Self::Abuse => "abuse",
            Self::Noprofit => "noprofit",
            Self::Unpaid => "unpaid",
            Self::Alt => "alt",
        }
    }

    /// Unknown or missing values read as `Manual`: a server suspended before these columns existed,
    /// or through a path that does not say why, was suspended by an admin.
    pub fn parse(value: Option<&str>) -> Self {
        match value {
            Some("abuse") => Self::Abuse,
            Some("noprofit") => Self::Noprofit,
            Some("unpaid") => Self::Unpaid,
            Some("alt") => Self::Alt,
            _ => Self::Manual,
        }
    }

    /// The kind of a stored suspension: [`Self::parse`], except that an `abuse` one with the
    /// anti-alt reason is [`Self::Alt`] (written before that kind existed).
    pub fn read(value: Option<&str>, reason: Option<&str>) -> Self {
        match Self::parse(value) {
            Self::Abuse if reason.is_some_and(|reason| reason.trim() == ALT_REASON) => Self::Alt,
            kind => kind,
        }
    }
}

/// The details of a suspended server. `None` on a server that is not suspended.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct ServerSuspension {
    pub kind: SuspensionKind,
    pub reason: Option<compact_str::CompactString>,
    pub suspended: Option<chrono::NaiveDateTime>,
    pub suspended_by: Option<uuid::Uuid>,
    pub delete_at: Option<chrono::NaiveDateTime>,
}

/// The columns, for `Server::base_columns`.
pub fn base_columns(prefix: &str) -> [(&'static str, compact_str::CompactString); 5] {
    [
        (
            "servers.suspension_kind",
            compact_str::format_compact!("{prefix}suspension_kind"),
        ),
        (
            "servers.suspension_reason",
            compact_str::format_compact!("{prefix}suspension_reason"),
        ),
        (
            "servers.suspended_at",
            compact_str::format_compact!("{prefix}suspended_at"),
        ),
        (
            "servers.suspended_by",
            compact_str::format_compact!("{prefix}suspended_by"),
        ),
        (
            "servers.suspension_delete_at",
            compact_str::format_compact!("{prefix}suspension_delete_at"),
        ),
    ]
}

impl ServerSuspension {
    pub fn map(prefix: &str, row: &PgRow) -> Result<Option<Self>, sqlx::Error> {
        let suspended: bool = row.try_get(format!("{prefix}suspended").as_str())?;
        if !suspended {
            return Ok(None);
        }

        let kind: Option<String> = row.try_get(format!("{prefix}suspension_kind").as_str())?;
        let reason: Option<compact_str::CompactString> =
            row.try_get(format!("{prefix}suspension_reason").as_str())?;

        Ok(Some(Self {
            kind: SuspensionKind::read(kind.as_deref(), reason.as_deref()),
            reason,
            suspended: row.try_get(format!("{prefix}suspended_at").as_str())?,
            suspended_by: row.try_get(format!("{prefix}suspended_by").as_str())?,
            delete_at: row.try_get(format!("{prefix}suspension_delete_at").as_str())?,
        }))
    }

    pub fn into_api_object(
        self,
        help_url: Option<compact_str::CompactString>,
    ) -> ApiServerSuspension {
        ApiServerSuspension {
            kind: self.kind,
            reason: self.reason,
            suspended: self.suspended.map(|at| at.and_utc()),
            delete_at: self.delete_at.map(|at| at.and_utc()),
            help_url,
        }
    }

    pub fn into_admin_api_object(self) -> AdminApiServerSuspension {
        AdminApiServerSuspension {
            suspended_by: self.suspended_by,
            kind: self.kind,
            reason: self.reason,
            suspended: self.suspended.map(|at| at.and_utc()),
            delete_at: self.delete_at.map(|at| at.and_utc()),
        }
    }
}

/// What the server's owner and subusers see.
#[derive(ToSchema, Serialize, Clone, Debug)]
#[schema(title = "ServerSuspension")]
pub struct ApiServerSuspension {
    pub kind: SuspensionKind,
    pub reason: Option<compact_str::CompactString>,
    pub suspended: Option<chrono::DateTime<chrono::Utc>>,
    /// When the purge deletes the server, unless it is unsuspended first.
    pub delete_at: Option<chrono::DateTime<chrono::Utc>>,
    /// Where to ask for help ([`help_url`]); `None` says to contact the panel's administrators.
    pub help_url: Option<compact_str::CompactString>,
}

/// Where the owner of a suspended server asks for help: neo's support link, else the Discord
/// invite, as on the Pelican panel's suspended page; `None` while neither is set.
pub fn help_url(settings: &crate::settings::AppSettings) -> Option<compact_str::CompactString> {
    first_link([&settings.neo.support_url, &settings.discord.invite_url])
}

fn first_link<'a>(
    links: impl IntoIterator<Item = &'a compact_str::CompactString>,
) -> Option<compact_str::CompactString> {
    links
        .into_iter()
        .map(|link| link.trim())
        .find(|link| !link.is_empty())
        .map(Into::into)
}

#[derive(ToSchema, Serialize, Clone, Debug)]
#[schema(title = "AdminServerSuspension")]
pub struct AdminApiServerSuspension {
    pub kind: SuspensionKind,
    pub reason: Option<compact_str::CompactString>,
    pub suspended: Option<chrono::DateTime<chrono::Utc>>,
    pub suspended_by: Option<uuid::Uuid>,
    pub delete_at: Option<chrono::DateTime<chrono::Utc>>,
}

/// A suspension made by the panel itself (the abuse checks, noprofit.space), not through an update.
#[derive(Clone, Debug)]
pub struct Suspend {
    pub kind: SuspensionKind,
    pub reason: Option<String>,
    pub by: Option<uuid::Uuid>,
    pub delete_at: Option<chrono::DateTime<chrono::Utc>>,
}

/// Sets the suspension columns of an update (`Server::update`):
///
/// - suspending: the kind (`Manual` unless the caller said), now, by whom, the reason and the
///   deletion time;
/// - unsuspending: all of them cleared;
/// - a server that stays suspended: the reason and deletion time, when the update carries them.
pub fn apply_update<'a>(
    query_builder: &mut crate::models::UpdateQueryBuilder<'a>,
    was_suspended: bool,
    options: &'a super::UpdateServerOptions,
) {
    let suspended = options.suspended.unwrap_or(was_suspended);
    let reason = options
        .suspension_reason
        .as_ref()
        .map(|reason| reason.as_deref());
    let delete_at = options
        .suspension_delete_at
        .map(|delete_at| delete_at.map(|delete_at| delete_at.naive_utc()));

    if suspended && !was_suspended {
        query_builder
            .set(
                "suspension_kind",
                Some(
                    options
                        .suspension_kind
                        .unwrap_or(SuspensionKind::Manual)
                        .as_str(),
                ),
            )
            .set("suspended_at", Some(chrono::Utc::now().naive_utc()))
            .set("suspended_by", Some(options.suspended_by))
            .set("suspension_reason", Some(reason.flatten()))
            .set("suspension_delete_at", Some(delete_at.flatten()));
    } else if !suspended && was_suspended {
        query_builder
            .set("suspension_kind", Some(None::<&str>))
            .set("suspended_at", Some(None::<chrono::NaiveDateTime>))
            .set("suspended_by", Some(None::<uuid::Uuid>))
            .set("suspension_reason", Some(None::<&str>))
            .set("suspension_delete_at", Some(None::<chrono::NaiveDateTime>));
    } else if suspended {
        query_builder
            .set("suspension_reason", reason)
            .set("suspension_delete_at", delete_at);
    }
}

/// The suspension a server has after an update, for `Server::update` to keep the model current.
pub fn after_update(
    current: Option<ServerSuspension>,
    was_suspended: bool,
    options: &super::UpdateServerOptions,
) -> Option<ServerSuspension> {
    let suspended = options.suspended.unwrap_or(was_suspended);

    if !suspended {
        return None;
    }

    if !was_suspended {
        return Some(ServerSuspension {
            kind: options.suspension_kind.unwrap_or(SuspensionKind::Manual),
            reason: options.suspension_reason.clone().flatten(),
            suspended: Some(chrono::Utc::now().naive_utc()),
            suspended_by: options.suspended_by,
            delete_at: options
                .suspension_delete_at
                .flatten()
                .map(|delete_at| delete_at.naive_utc()),
        });
    }

    let mut suspension = current.unwrap_or(ServerSuspension {
        kind: SuspensionKind::Manual,
        reason: None,
        suspended: None,
        suspended_by: None,
        delete_at: None,
    });
    if let Some(reason) = &options.suspension_reason {
        suspension.reason = reason.clone();
    }
    if let Some(delete_at) = options.suspension_delete_at {
        suspension.delete_at = delete_at.map(|delete_at| delete_at.naive_utc());
    }

    Some(suspension)
}

impl super::Server {
    /// Suspends the server for the panel itself (the abuse checks, noprofit.space) and tells its
    /// node. A server that is already suspended keeps its suspension.
    pub async fn suspend(
        &mut self,
        state: &crate::State,
        suspend: Suspend,
    ) -> Result<(), anyhow::Error> {
        if self.suspended {
            return Ok(());
        }

        let delete_at = suspend.delete_at.map(|delete_at| delete_at.naive_utc());
        let suspended_at = sqlx::query_scalar::<_, chrono::NaiveDateTime>(
            r#"
            UPDATE servers
            SET suspended = true, suspension_kind = $2, suspension_reason = $3,
                suspended_at = NOW(), suspended_by = $4, suspension_delete_at = $5
            WHERE uuid = $1
            RETURNING suspended_at
            "#,
        )
        .bind(self.uuid)
        .bind(suspend.kind.as_str())
        .bind(suspend.reason.as_deref())
        .bind(suspend.by)
        .bind(delete_at)
        .fetch_one(state.database.write())
        .await?;

        self.suspended = true;
        self.suspension = Some(ServerSuspension {
            kind: suspend.kind,
            reason: suspend.reason.map(Into::into),
            suspended: Some(suspended_at),
            suspended_by: suspend.by,
            delete_at,
        });

        self.clone().sync(state).await?;

        Ok(())
    }
}

/// Servers whose deletion time passed, deleted per run at most.
const PURGE_BATCH: i64 = 20;

/// Deletes suspended servers whose `suspension_delete_at` has passed (the `purge_suspended_servers`
/// task). Their backups stay, except for `noprofit` ones (the owner's account is gone). A server
/// whose node cannot delete it is tried again next run.
pub async fn purge_due(state: &crate::State) -> Result<usize, anyhow::Error> {
    use crate::models::{ByUuid, DeletableModel};

    let due: Vec<uuid::Uuid> = sqlx::query_scalar(
        r#"
        SELECT uuid FROM servers
        WHERE suspended AND suspension_delete_at IS NOT NULL AND suspension_delete_at <= NOW()
        ORDER BY suspension_delete_at
        LIMIT $1
        "#,
    )
    .bind(PURGE_BATCH)
    .fetch_all(state.database.read())
    .await?;

    let mut deleted = 0;
    for server_uuid in due {
        let server = match super::Server::by_uuid_optional(&state.database, server_uuid).await? {
            Some(server) if server.suspended => server,
            _ => continue,
        };

        // the owner's noprofit.space account is gone: nobody is left to keep the backups for
        let result = if server
            .suspension
            .as_ref()
            .is_some_and(|suspension| suspension.kind == SuspensionKind::Noprofit)
        {
            crate::noprofit::delete_server_with_backups(state, &server).await
        } else {
            server
                .delete(state, super::DeleteServerOptions::default())
                .await
        };

        match result {
            Ok(()) => {
                tracing::info!(server = %server_uuid, name = %server.name, "deleted a suspended server whose deletion time passed");
                deleted += 1;

                if server
                    .suspension
                    .as_ref()
                    .is_some_and(|suspension| suspension.kind == SuspensionKind::Abuse)
                {
                    crate::abuse::alert_deleted(state, &server).await;
                }
            }
            Err(err) => {
                tracing::warn!(server = %server_uuid, "failed to delete a suspended server: {err:#}");
            }
        }
    }

    Ok(deleted)
}

/// Suspends every server a user owns for noprofit.space (the account is gone there), to be
/// deleted at `delete_at` (`None`: never).
pub async fn suspend_owned_for_noprofit(
    state: &crate::State,
    owner_uuid: uuid::Uuid,
    delete_at: Option<chrono::DateTime<chrono::Utc>>,
) -> Result<(), anyhow::Error> {
    let mut page = 1;
    loop {
        let servers = super::Server::by_owner_uuid_with_pagination(
            &state.database,
            owner_uuid,
            page,
            50,
            None,
        )
        .await?;
        if servers.data.is_empty() {
            break;
        }

        for mut server in servers.data {
            let server_uuid = server.uuid;
            if let Err(err) = server
                .suspend(
                    state,
                    Suspend {
                        kind: SuspensionKind::Noprofit,
                        reason: None,
                        by: None,
                        delete_at,
                    },
                )
                .await
            {
                tracing::warn!(server = %server_uuid, "failed to suspend a server of a deleted Zaleris account: {err:#}");
            }
        }

        page += 1;
    }

    Ok(())
}

/// Lifts the `noprofit` suspensions of a user's servers: noprofit.space has the account again
/// (it was missing from an answer by mistake). Other suspensions stay.
pub async fn unsuspend_owned_for_noprofit(
    state: &crate::State,
    owner_uuid: uuid::Uuid,
) -> Result<(), anyhow::Error> {
    use crate::models::{ByUuid, UpdatableModel};

    let suspended: Vec<uuid::Uuid> = sqlx::query_scalar(
        "SELECT uuid FROM servers
        WHERE owner_uuid = $1 AND suspended AND suspension_kind = 'noprofit'",
    )
    .bind(owner_uuid)
    .fetch_all(state.database.write())
    .await?;

    for server_uuid in suspended {
        let Some(mut server) =
            super::Server::by_uuid_optional(&state.database, server_uuid).await?
        else {
            continue;
        };
        let options = super::UpdateServerOptions {
            suspended: Some(false),
            ..Default::default()
        };

        if let Err(err) = server.update(state, options).await {
            tracing::warn!(server = %server_uuid, "failed to lift the Zaleris suspension of a server: {err:#?}");
            continue;
        }
        if let Err(err) = server.sync(state).await {
            tracing::warn!(server = %server_uuid, "failed to tell the node a server is no longer suspended: {err:#}");
        }
    }

    Ok(())
}

/// Lifts the `alt` suspensions (and legacy `abuse` ones with [`ALT_REASON`]) of a user's servers
/// after Zaleris lifted the anti-alt ban. Other suspensions stay.
pub async fn unsuspend_owned_for_alt(
    state: &crate::State,
    owner_uuid: uuid::Uuid,
) -> Result<(), anyhow::Error> {
    use crate::models::{ByUuid, UpdatableModel};

    let suspended: Vec<uuid::Uuid> = sqlx::query_scalar(
        "SELECT uuid FROM servers
         WHERE owner_uuid = $1 AND suspended AND NOT dedicated
           AND (suspension_kind = 'alt'
                OR (suspension_kind = 'abuse' AND btrim(COALESCE(suspension_reason, '')) = $2))",
    )
    .bind(owner_uuid)
    .bind(ALT_REASON)
    .fetch_all(state.database.write())
    .await?;

    for server_uuid in suspended {
        let Some(mut server) =
            super::Server::by_uuid_optional(&state.database, server_uuid).await?
        else {
            continue;
        };
        let options = super::UpdateServerOptions {
            suspended: Some(false),
            ..Default::default()
        };

        if let Err(err) = server.update(state, options).await {
            tracing::warn!(server = %server_uuid, "failed to lift the anti-alt suspension of a server: {err:#?}");
            continue;
        }
        if let Err(err) = server.sync(state).await {
            tracing::warn!(server = %server_uuid, "failed to tell the node a server is no longer suspended: {err:#}");
        }
    }

    Ok(())
}

/// Lifts a specific server's suspension when Zaleris removed the corresponding standing strike
/// at or after `suspended_at` (never touches `unpaid` suspensions).
pub async fn unsuspend_server_if_before(
    state: &crate::State,
    owner_uuid: uuid::Uuid,
    server_uuid: uuid::Uuid,
    removed_at_unix: i64,
) -> Result<(), anyhow::Error> {
    use crate::models::{ByUuid, UpdatableModel};

    let Some(removed_at) = chrono::DateTime::from_timestamp(removed_at_unix, 0) else {
        return Ok(());
    };
    let match_row: Option<uuid::Uuid> = sqlx::query_scalar(
        "SELECT uuid FROM servers
         WHERE uuid = $1 AND owner_uuid = $2 AND suspended
           AND COALESCE(suspension_kind, '') <> 'unpaid'
           AND (suspended_at IS NULL OR suspended_at <= $3)",
    )
    .bind(server_uuid)
    .bind(owner_uuid)
    .bind(removed_at.naive_utc())
    .fetch_optional(state.database.write())
    .await?;

    let Some(server_uuid) = match_row else {
        return Ok(());
    };
    let Some(mut server) = super::Server::by_uuid_optional(&state.database, server_uuid).await?
    else {
        return Ok(());
    };
    let options = super::UpdateServerOptions {
        suspended: Some(false),
        ..Default::default()
    };
    if let Err(err) = server.update(state, options).await {
        tracing::warn!(server = %server_uuid, "failed to lift a server suspension after Zaleris strike removal: {err:#?}");
        return Ok(());
    }
    if let Err(err) = server.sync(state).await {
        tracing::warn!(server = %server_uuid, "failed to tell the node a server is no longer suspended: {err:#}");
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn kinds_round_trip() {
        for kind in [
            SuspensionKind::Manual,
            SuspensionKind::Abuse,
            SuspensionKind::Noprofit,
            SuspensionKind::Unpaid,
            SuspensionKind::Alt,
        ] {
            assert_eq!(SuspensionKind::parse(Some(kind.as_str())), kind);
        }
    }

    #[test]
    fn unknown_kind_reads_as_manual() {
        assert_eq!(SuspensionKind::parse(None), SuspensionKind::Manual);
        assert_eq!(SuspensionKind::parse(Some("other")), SuspensionKind::Manual);
    }

    #[test]
    fn earlier_anti_alt_suspensions_read_as_alt() {
        assert_eq!(
            SuspensionKind::read(Some("abuse"), Some(ALT_REASON)),
            SuspensionKind::Alt
        );
        assert_eq!(
            SuspensionKind::read(Some("abuse"), Some("crypto miner found")),
            SuspensionKind::Abuse
        );
        assert_eq!(
            SuspensionKind::read(Some("abuse"), None),
            SuspensionKind::Abuse
        );
        assert_eq!(
            SuspensionKind::read(Some("manual"), Some(ALT_REASON)),
            SuspensionKind::Manual
        );
        assert_eq!(SuspensionKind::read(Some("alt"), None), SuspensionKind::Alt);
    }

    #[test]
    fn help_goes_to_support_then_discord() {
        let support = compact_str::CompactString::from("https://help.example.com");
        let invite = compact_str::CompactString::from(" https://discord.gg/example ");
        let empty = compact_str::CompactString::from("  ");

        assert_eq!(first_link([&support, &invite]), Some(support.clone()));
        assert_eq!(
            first_link([&empty, &invite]).as_deref(),
            Some("https://discord.gg/example")
        );
        assert_eq!(first_link([&empty, &empty]), None);
    }
}
