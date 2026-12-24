// plugged.host: the account's plan on the central service (noprofit.space), docs/features/central-plans.md
//! The central service may sell its own plans (Free, Pro, Max, Ultra) for this panel and its
//! other services together, paid with its own tokens. Its account snapshot then carries `tier`:
//! the plan, its end, the token balance and what the plan gives here. While it is there it
//! replaces the panel's own memberships, token balance and panel access fee; without it (no
//! central service, or the central service has plans off) everything works as before.
//!
//! The snapshot is stored with the account link (`user_noprofit_accounts.tier`) by every sign-in
//! and every minute's sync ([`crate::noprofit`]).

use serde::{Deserialize, Serialize};

/// The plan keys, lowest first.
pub const KEYS: [&str; 4] = ["free", "pro", "max", "ultra"];

/// What a plan gives here (the central service's `features`). Missing numbers read as the
/// lowest plan's.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, utoipa::ToSchema)]
pub struct Features {
    #[serde(default)]
    pub burst_cores: i16,
    #[serde(default)]
    pub queue_priority: i16,
    /// The location tier it opens: 0 none, 1 Plus locations, 2 Premium locations too. Also the
    /// neo models' Plus and Premium.
    #[serde(default)]
    pub level: i16,
    /// The neo chat (neo still answers tickets without it).
    #[serde(default)]
    pub neo: bool,
    /// One-click plugin and mod installs (the Minecraft browser).
    #[serde(default)]
    pub plugin_installs: bool,
    #[serde(default = "one")]
    pub backups_per_server: i32,
    /// Limbo: days without use before a server is stopped.
    #[serde(default = "one")]
    pub limbo_idle_days: i32,
    /// Limbo: what a restore costs in tokens; `None` keeps the panel's own early and late costs.
    #[serde(default)]
    pub limbo_restore_tokens: Option<i64>,
    #[serde(default)]
    pub store_discount: i64,
    #[serde(default)]
    pub ticket_priority: bool,
}

fn one() -> i32 {
    1
}

/// A plan sent without `features` reads as the lowest plan's numbers, as missing fields do.
impl Default for Features {
    fn default() -> Self {
        Self {
            burst_cores: 0,
            queue_priority: 0,
            level: 0,
            neo: false,
            plugin_installs: false,
            backups_per_server: one(),
            limbo_idle_days: one(),
            limbo_restore_tokens: None,
            store_discount: 0,
            ticket_priority: false,
        }
    }
}

/// The plan as the snapshot sends it.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, utoipa::ToSchema)]
pub struct CentralPlan {
    pub key: String,
    #[serde(default)]
    pub name: String,
    /// When it ends; `None` on Free.
    #[serde(default)]
    pub until: Option<chrono::DateTime<chrono::Utc>>,
    #[serde(default)]
    pub auto_renew: bool,
    /// The lower plan it moves to at `until`.
    #[serde(default)]
    pub pending: Option<String>,
    /// The central token balance in hundredths (150 is 1.5 tokens).
    #[serde(default)]
    pub tokens: i64,
    // plugged.host: current purchase or upgrade quotes in hundredths, including sales and fees.
    #[serde(default)]
    pub offers: std::collections::BTreeMap<String, i64>,
    #[serde(default)]
    pub features: Features,
}

impl CentralPlan {
    /// From the stored JSON; `None` for null or anything unreadable (then the panel's own
    /// economy applies).
    pub fn from_json(value: Option<&serde_json::Value>) -> Option<Self> {
        let value = value.filter(|value| value.is_object())?;
        let plan: Self = serde_json::from_value(value.clone()).ok()?;
        KEYS.contains(&plan.key.as_str()).then_some(plan)
    }

    /// 0 for Free up to 3 for Ultra.
    pub fn rank(&self) -> u8 {
        KEYS.iter().position(|key| *key == self.key).unwrap_or(0) as u8
    }

    /// A paid plan (Pro or higher): what the panel's first membership stood for.
    pub fn is_member(&self) -> bool {
        self.rank() >= 1
    }

    /// Max or higher: what the panel's second membership stood for.
    pub fn is_second(&self) -> bool {
        self.rank() >= 2
    }

    /// Whole tokens held (what the panel shows and spends against), rounded down.
    pub fn whole_tokens(&self) -> i64 {
        self.tokens.div_euclid(100)
    }
}

/// The plan of a user's live account link, if the central service sends one.
pub async fn of_user(
    database: &crate::database::Database,
    user_uuid: uuid::Uuid,
) -> Result<Option<CentralPlan>, sqlx::Error> {
    let tier: Option<Option<serde_json::Value>> = sqlx::query_scalar(
        "SELECT tier FROM user_noprofit_accounts WHERE user_uuid = $1 AND deleted IS NULL",
    )
    .bind(user_uuid)
    .fetch_optional(database.read())
    .await?;

    Ok(CentralPlan::from_json(tier.flatten().as_ref()))
}

/// The central service's connection as the settings last described it, for the token ledger,
/// which runs inside a database transaction without the app state ([`change_tokens`]). Set by
/// every sign-in, every minute's sync and the app's start.
static SERVICE: std::sync::RwLock<
    Option<(
        crate::settings::noprofit::AppSettingsNoprofit,
        reqwest::Client,
    )>,
> = std::sync::RwLock::new(None);

pub async fn remember_service(state: &crate::State) {
    let Ok(settings) = state.settings.get().await else {
        return;
    };
    let noprofit = settings.noprofit.clone();
    drop(settings);
    if let Ok(mut service) = SERVICE.write() {
        *service = Some((noprofit, state.client.clone()));
    }
}

/// Keeps [`SERVICE`] current on every instance (background tasks run on the primary only): now,
/// then every minute, so a settings change reaches the token ledger within a minute.
pub fn keep_service_current(state: crate::State) {
    tokio::spawn(async move {
        let mut interval = tokio::time::interval(std::time::Duration::from_secs(60));
        loop {
            interval.tick().await;
            remember_service(&state).await;
        }
    });
}

/// Moves `amount` whole tokens for an account with a central plan through the central service
/// (spent when negative, given back when positive). `Ok(None)`: the account has no central plan,
/// so the panel's own balance applies. `Ok(Some(None))`: too few tokens. `Ok(Some(Some(n)))`:
/// done, `n` whole tokens left.
pub async fn change_tokens(
    transaction: &mut sqlx::Transaction<'_, sqlx::Postgres>,
    user_uuid: uuid::Uuid,
    amount: i64,
    kind: &str,
    description: &str,
) -> Result<Option<Option<i64>>, sqlx::Error> {
    let link: Option<(i64, Option<serde_json::Value>)> = sqlx::query_as(
        "SELECT account_id, tier FROM user_noprofit_accounts WHERE user_uuid = $1 AND deleted IS NULL",
    )
    .bind(user_uuid)
    .fetch_optional(&mut **transaction)
    .await?;
    let Some((account_id, Some(tier))) = link else {
        return Ok(None);
    };
    if CentralPlan::from_json(Some(&tier)).is_none() {
        return Ok(None);
    }
    if amount == 0 {
        return Ok(Some(Some(
            CentralPlan::from_json(Some(&tier)).map_or(0, |plan| plan.whole_tokens()),
        )));
    }

    let service = SERVICE.read().ok().and_then(|service| service.clone());
    let Some(config) = service.as_ref().and_then(|(settings, _)| settings.config()) else {
        return Err(sqlx::Error::Protocol(
            "the central service is not reachable yet".into(),
        ));
    };
    let client = &service.as_ref().expect("checked above").1;
    let key = format!("{kind}:{}", uuid::Uuid::new_v4());
    let changed = config
        .change_tokens(
            client,
            amount < 0,
            account_id,
            amount.abs() * 100,
            description,
            &key,
        )
        .await
        .map_err(|err| sqlx::Error::Protocol(format!("{err:#}")))?;
    let Some(balance) = changed else {
        return Ok(Some(None));
    };

    // shown right away; the next sync brings the same number
    sqlx::query(
        "UPDATE user_noprofit_accounts SET tier = jsonb_set(tier, '{tokens}', to_jsonb($2::BIGINT))
        WHERE user_uuid = $1 AND jsonb_typeof(tier) = 'object'",
    )
    .bind(user_uuid)
    .bind(balance)
    .execute(&mut **transaction)
    .await?;

    Ok(Some(Some(balance.div_euclid(100))))
}

/// How many backups a server may keep: with a central plan the plan's `backups_per_server` plus
/// the extra backup slots bought for it; otherwise the server's own `backup_limit`. A server
/// above the count keeps its backups but makes no new ones.
pub async fn backup_limit(
    database: &crate::database::Database,
    server: &crate::models::server::Server,
) -> Result<i64, sqlx::Error> {
    let Some(plan) = of_user(database, server.owner.uuid).await? else {
        return Ok(server.backup_limit as i64);
    };
    let extra: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM server_upgrades
        WHERE server_uuid = $1 AND kind = 'extra_backup' AND ended IS NULL",
    )
    .bind(server.uuid)
    .fetch_one(database.read())
    .await?;

    Ok(plan_backups(&plan, extra))
}

/// The plan's backup count plus `extra` bought slots.
pub fn plan_backups(plan: &CentralPlan, extra: i64) -> i64 {
    plan.features.backups_per_server.max(0) as i64 + extra.max(0)
}

/// SQL: whether `users` (the row in scope) has a central plan.
pub const HAS_PLAN_SQL: &str = "EXISTS (SELECT 1 FROM user_noprofit_accounts WHERE user_noprofit_accounts.user_uuid = users.uuid AND user_noprofit_accounts.deleted IS NULL AND jsonb_typeof(user_noprofit_accounts.tier) = 'object')";

#[cfg(test)]
mod tests {
    use super::*;

    fn plan(key: &str) -> CentralPlan {
        CentralPlan::from_json(Some(&serde_json::json!({
            "key": key, "name": "X", "until": null, "auto_renew": false, "pending": null, "tokens": 1250,
            "features": {"burst_cores": 1, "queue_priority": 2, "level": 2, "neo": true, "plugin_installs": true,
                "backups_per_server": 5, "limbo_idle_days": 3, "limbo_restore_tokens": 5, "store_discount": 10,
                "ticket_priority": false, "vps": 5, "runtime_hours": 36, "vms": true, "choose_location": true}
        })))
        .unwrap()
    }

    #[test]
    fn reads_the_snapshot() {
        let max = plan("max");
        assert!(max.offers.is_empty());
        let quoted = serde_json::json!({"key": "free", "offers": {"pro": 550, "ultra": 1650}});
        let free = CentralPlan::from_json(Some(&quoted)).unwrap();
        assert_eq!(free.offers["pro"], 550);
        assert_eq!(max.rank(), 2);
        assert!(max.is_member() && max.is_second());
        assert_eq!(max.features.burst_cores, 1);
        assert_eq!(max.features.limbo_restore_tokens, Some(5));
        assert_eq!(max.whole_tokens(), 12);
        assert!(!plan("free").is_member());
        assert!(plan("pro").is_member() && !plan("pro").is_second());
    }

    #[test]
    fn none_without_a_plan() {
        assert!(CentralPlan::from_json(None).is_none());
        assert!(CentralPlan::from_json(Some(&serde_json::Value::Null)).is_none());
        assert!(CentralPlan::from_json(Some(&serde_json::json!({"key": "gold"}))).is_none());
    }

    #[test]
    fn missing_numbers_read_low() {
        let free = CentralPlan::from_json(Some(&serde_json::json!({"key": "free"}))).unwrap();
        assert_eq!(free.features.backups_per_server, 1);
        assert_eq!(free.features.limbo_restore_tokens, None);
        assert!(!free.features.neo);
    }

    #[test]
    fn backups_are_the_plans_count_plus_bought_slots() {
        assert_eq!(plan_backups(&plan("max"), 0), 5);
        assert_eq!(plan_backups(&plan("max"), 2), 7);
        let free = CentralPlan::from_json(Some(&serde_json::json!({"key": "free"}))).unwrap();
        assert_eq!(plan_backups(&free, 0), 1);
    }
}
