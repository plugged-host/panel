//! plugged.host: what the central account service's anti-alt review says about an account
//! (noprofit.space's `alt/status`): the Discord gate before a free server, and why the account was
//! suspended, for its suspended servers' page. Also the SSH key signal. Without noprofit.space, or
//! when the call fails, nothing here limits anyone (docs/features/anti-alt.md).

use serde::Serialize;
use utoipa::ToSchema;

/// Why the Discord gate refuses a free server.
#[derive(ToSchema, Serialize, Clone, Copy, Debug, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum GateReason {
    /// No Discord account is linked.
    DiscordMissing,
    /// The linked Discord account is younger than the minimum age.
    DiscordTooNew,
    /// The linked Discord account is also linked to another account.
    DiscordShared,
    /// A reason this panel does not know yet.
    Other,
}

impl GateReason {
    fn parse(value: Option<&str>) -> Self {
        match value {
            Some("discord_missing") => Self::DiscordMissing,
            Some("discord_too_new") => Self::DiscordTooNew,
            Some("discord_shared") => Self::DiscordShared,
            _ => Self::Other,
        }
    }
}

/// The central service's Discord gate when it keeps the account from creating free servers.
#[derive(ToSchema, Serialize, Clone, Debug, PartialEq)]
pub struct DiscordGate {
    pub reason: GateReason,
    /// From when a Discord account that is too new is old enough.
    pub ready_at: Option<chrono::DateTime<chrono::Utc>>,
    /// How old a Discord account must be, in days.
    pub min_age_days: Option<i64>,
    /// Where the person links or changes their Discord account.
    pub link_url: Option<compact_str::CompactString>,
}

impl DiscordGate {
    /// Why a create is refused, in the style of the other create refusals (lower case, no full
    /// stop). The create page says it in the person's language; this is for API clients.
    pub fn refusal(&self) -> String {
        let mut message = match self.reason {
            GateReason::DiscordMissing => {
                "link a Discord account to your account before creating a free server".to_string()
            }
            GateReason::DiscordTooNew => {
                let mut message = "your Discord account is too new for a free server".to_string();
                if let Some(days) = self.min_age_days {
                    message.push_str(&format!(" (it must be at least {days} days old)"));
                }
                if let Some(ready_at) = self.ready_at {
                    message.push_str(&format!(
                        "; you can create one from {}",
                        ready_at.format("%Y-%m-%d %H:%M UTC")
                    ));
                }
                message
            }
            GateReason::DiscordShared => {
                "your Discord account is already linked to another account; a free server needs a Discord account of your own".to_string()
            }
            GateReason::Other => "your account cannot create free servers right now".to_string(),
        };
        if let Some(url) = &self.link_url {
            message.push_str(&format!(" (see {url})"));
        }

        message
    }
}

/// The kinds of signal the anti-alt review may name. Only these are passed on: never another
/// account, an address, a browser or a score.
pub const GROUNDS: &[&str] = &[
    "network", "browser", "discord", "payment", "ssh_key", "handover",
];

/// Why the anti-alt review suspended the account.
#[derive(ToSchema, Serialize, Clone, Debug, PartialEq)]
pub struct AltSuspension {
    pub at: Option<chrono::DateTime<chrono::Utc>>,
    /// Suspended by the review on its own; `false`: a person decided.
    pub automatic: bool,
    /// The kinds of signal, from [`GROUNDS`], each once, in that order.
    pub grounds: Vec<&'static str>,
}

/// The central service's answer to `alt/status`, read leniently.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct AltStatus {
    pub suspended: bool,
    pub suspension: Option<AltSuspension>,
    /// `None` while the account may create free servers (or the answer did not say).
    pub gate: Option<DiscordGate>,
}

fn date(value: Option<&serde_json::Value>) -> Option<chrono::DateTime<chrono::Utc>> {
    value
        .and_then(serde_json::Value::as_str)
        .and_then(|value| chrono::DateTime::parse_from_rfc3339(value).ok())
        .map(|value| value.with_timezone(&chrono::Utc))
}

fn web_link(value: Option<&serde_json::Value>) -> Option<compact_str::CompactString> {
    value
        .and_then(serde_json::Value::as_str)
        .map(str::trim)
        .filter(|link| link.starts_with("https://") || link.starts_with("http://"))
        .map(Into::into)
}

impl AltStatus {
    /// The answer, leniently: an unreadable date counts as none, a link that is not http(s) is
    /// left out, unknown signal kinds are dropped, and a gate without `allowed: false` allows.
    pub fn from_answer(answer: &serde_json::Value) -> Self {
        let suspended = answer
            .get("suspended")
            .and_then(serde_json::Value::as_bool)
            .unwrap_or(false);

        let suspension = answer
            .get("suspension")
            .filter(|suspension| suspension.is_object())
            .map(|suspension| {
                let named: Vec<&str> = suspension
                    .get("grounds")
                    .and_then(serde_json::Value::as_array)
                    .map(|grounds| grounds.iter().filter_map(|g| g.as_str()).collect())
                    .unwrap_or_default();

                AltSuspension {
                    at: date(suspension.get("at")),
                    automatic: suspension
                        .get("automatic")
                        .and_then(serde_json::Value::as_bool)
                        .unwrap_or(false),
                    grounds: GROUNDS
                        .iter()
                        .copied()
                        .filter(|ground| named.contains(ground))
                        .collect(),
                }
            });

        let gate = answer
            .get("gate")
            .filter(|gate| gate.get("allowed").and_then(serde_json::Value::as_bool) == Some(false))
            .map(|gate| DiscordGate {
                reason: GateReason::parse(gate.get("reason").and_then(serde_json::Value::as_str)),
                ready_at: date(gate.get("ready_at")),
                min_age_days: gate
                    .get("min_age_days")
                    .and_then(serde_json::Value::as_i64)
                    .filter(|days| *days > 0),
                link_url: web_link(gate.get("link_url")),
            });

        Self {
            suspended,
            suspension,
            gate,
        }
    }
}

/// The account's anti-alt status, or `None`: without a noprofit.space link, while it is not
/// connected, or when the call fails (an older service answers 404). Callers fail open.
pub async fn status(state: &crate::State, user_uuid: uuid::Uuid) -> Option<AltStatus> {
    let link = crate::noprofit::Link::by_user_uuid(&state.database, user_uuid)
        .await
        .ok()??;
    let config = state.settings.get().await.ok()?.noprofit.config()?;

    match config.alt_status(&state.client, link.account_id).await {
        Ok(answer) => Some(AltStatus::from_answer(&answer)),
        Err(err) => {
            tracing::debug!(user = %user_uuid, "alt status skipped: {err:#}");
            None
        }
    }
}

/// The Discord gate when it keeps this player from creating a free server. Admins are not
/// limited; without noprofit.space, or when it does not answer, nobody is.
pub async fn create_refusal(
    state: &crate::State,
    user: &crate::models::user::User,
) -> Option<DiscordGate> {
    if user.admin {
        return None;
    }

    status(state, user.uuid).await?.gate
}

/// An OpenSSH SHA256 fingerprint (`SHA256:` and the unpadded base64 of the 32-byte hash), the
/// form the central service compares, from a stored one. Padding and the prefix's case are
/// forgiven; anything else (an MD5 fingerprint, a broken value) is `None`.
pub fn openssh_sha256(fingerprint: &str) -> Option<String> {
    use base64::Engine;

    let fingerprint = fingerprint.trim();
    let (prefix, hash) = fingerprint.split_once(':')?;
    if !prefix.eq_ignore_ascii_case("sha256") {
        return None;
    }

    let bytes = base64::engine::general_purpose::STANDARD_NO_PAD
        .decode(hash.trim_end_matches('='))
        .ok()?;
    if bytes.len() != 32 {
        return None;
    }

    Some(format!(
        "SHA256:{}",
        base64::engine::general_purpose::STANDARD_NO_PAD.encode(bytes)
    ))
}

/// Tells the central service a user added this SSH key, so a key shared by two accounts can be
/// recognised. Best effort, in the background.
pub fn report_ssh_key(state: &crate::State, user_uuid: uuid::Uuid, fingerprint: &str) {
    let Some(fingerprint) = openssh_sha256(fingerprint) else {
        return;
    };
    let state = state.clone();

    tokio::spawn(async move {
        crate::noprofit::alt_signal(
            &state,
            user_uuid,
            "ssh_key",
            serde_json::Value::String(fingerprint),
        )
        .await;
    });
}

/// Reports every SSH key a user adds ([`report_ssh_key`]).
pub fn register() {
    use crate::models::CreatableModel;

    crate::models::user_ssh_key::UserSshKey::register_after_create_handler(
        crate::models::ListenerPriority::Normal,
        |ssh_key, options, state, _transaction| {
            Box::pin(async move {
                report_ssh_key(state, options.user_uuid, &ssh_key.fingerprint);

                Ok(())
            })
        },
    );
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fingerprints_in_openssh_form() {
        let hash = "nThbg6kXUpJWGl7E1IGOCspRomTxdCARLviKw6E5SY8";

        assert_eq!(
            openssh_sha256(&format!("SHA256:{hash}")).as_deref(),
            Some(format!("SHA256:{hash}").as_str())
        );
        assert_eq!(
            openssh_sha256(&format!(" sha256:{hash}= ")).as_deref(),
            Some(format!("SHA256:{hash}").as_str())
        );
        assert_eq!(
            openssh_sha256("MD5:16:27:ac:a5:76:28:2d:36:63:1b:56:4d:eb:df:a6:48"),
            None
        );
        assert_eq!(openssh_sha256("SHA256:dG9vIHNob3J0"), None);
        assert_eq!(openssh_sha256("SHA256:not base64!"), None);
        assert_eq!(openssh_sha256(hash), None);
    }

    #[test]
    fn reads_a_refusing_gate() {
        let status = AltStatus::from_answer(&serde_json::json!({
            "user_id": 1,
            "held": false,
            "suspended": false,
            "suspension": null,
            "gate": {
                "allowed": false,
                "reason": "discord_too_new",
                "ready_at": "2026-12-20T10:00:00Z",
                "min_age_days": 30,
                "link_url": "https://accounts.example.com/discord",
            },
        }));

        let gate = status.gate.expect("a refusing gate");
        assert_eq!(gate.reason, GateReason::DiscordTooNew);
        assert_eq!(gate.min_age_days, Some(30));
        assert_eq!(
            gate.ready_at.map(|at| at.to_rfc3339()).as_deref(),
            Some("2026-12-20T10:00:00+00:00")
        );
        assert_eq!(
            gate.link_url.as_deref(),
            Some("https://accounts.example.com/discord")
        );
        assert!(gate.refusal().contains("at least 30 days"));
        assert!(status.suspension.is_none());
    }

    #[test]
    fn an_open_or_unclear_gate_allows() {
        for gate in [
            serde_json::json!({ "allowed": true, "reason": null }),
            serde_json::json!({ "reason": "discord_missing" }),
            serde_json::json!(null),
        ] {
            let status = AltStatus::from_answer(&serde_json::json!({ "gate": gate }));
            assert_eq!(status.gate, None);
        }
        assert_eq!(
            AltStatus::from_answer(&serde_json::json!({})),
            AltStatus::default()
        );
    }

    #[test]
    fn unknown_reasons_and_bad_links_are_kept_harmless() {
        let status = AltStatus::from_answer(&serde_json::json!({
            "gate": { "allowed": false, "reason": "something_new", "link_url": "javascript:alert(1)" },
        }));
        let gate = status.gate.expect("a refusing gate");
        assert_eq!(gate.reason, GateReason::Other);
        assert_eq!(gate.link_url, None);
    }

    #[test]
    fn only_known_grounds_pass_once_in_order() {
        let status = AltStatus::from_answer(&serde_json::json!({
            "suspended": true,
            "suspension": {
                "at": "2026-12-01T08:30:00Z",
                "automatic": true,
                "grounds": ["ssh_key", "account:123", "network", "ssh_key", "198.51.100.7"],
            },
        }));

        assert!(status.suspended);
        let suspension = status.suspension.expect("a suspension");
        assert!(suspension.automatic);
        assert_eq!(suspension.grounds, vec!["network", "ssh_key"]);
        assert!(suspension.at.is_some());
    }
}
