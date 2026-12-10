// plugged.host: the economy settings section (Admin › Settings › Economy, shared/src/economy.rs).

use super::{
    ExtensionSettings, SettingsDeserializeExt, SettingsDeserializer, SettingsSerializeExt,
    SettingsSerializer,
};
use crate::prelude::StringExt;
use compact_str::ToCompactString;
use garde::Validate;
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;

/// The script Linkvertise's Full Script mode is served from.
pub const LINKVERTISE_SCRIPT_URL: &str = "https://publisher.linkvertise.com/cdn/linkvertise.js";

/// The two currencies, the memberships they buy and the Resource Store.
///
/// Credits buy CPU, memory and disk in the Resource Store; with noprofit.space connected the
/// balance, the store and its prices are noprofit.space's, and the store fields here are not
/// used. Tokens are earned from sponsored links and buy the memberships. The memberships' names
/// are what players see; the tiers behind them are always `plus` and `plusplus`.
#[derive(Clone, ToSchema, Serialize, Deserialize)]
pub struct AppSettingsEconomy {
    pub credits_enabled: bool,
    /// Credits a new account starts with (without noprofit.space).
    pub starting_credits: i64,
    pub tokens_enabled: bool,
    /// Tokens every account gets once a day, the first time it looks at its balance.
    pub daily_tokens: i32,
    /// Whether the panel itself costs tokens (shared/src/panel_access.rs). Memberships and
    /// administrators never pay.
    pub panel_access_enabled: bool,
    /// Tokens a month of the panel costs.
    pub panel_access_tokens: i32,
    /// Days one payment buys.
    pub panel_access_days: i32,
    /// Profile badges (shared/src/badges.rs): bought for good with `badge_tokens` tokens each.
    pub badges_enabled: bool,
    pub badge_tokens: i32,
    /// The six preset badges' labels, colours and optional Discord roles
    /// (shared/src/badges.rs).
    pub badges: Vec<crate::badges::BadgeConfig>,

    pub membership_enabled: bool,
    pub plus_name: compact_str::CompactString,
    pub plusplus_name: compact_str::CompactString,
    /// Tokens the first membership costs for `plus_days` days.
    pub plus_tokens: i32,
    pub plus_days: i32,
    pub plusplus_tokens: i32,
    pub plusplus_token_days: i32,
    /// Credits PlusPlus costs; 0 does not sell it for credits.
    pub plusplus_credits: i32,
    pub plusplus_credit_days: i32,
    /// plugged.host: a membership on another panel that comes with the second one
    /// (shared/src/membership_bundle.rs): on, that panel's URL, what the Membership page calls
    /// it, and the secret the requests are signed with (stored encrypted). Off by default.
    pub bundle_enabled: bool,
    pub bundle_url: compact_str::CompactString,
    pub bundle_name: compact_str::CompactString,
    /// The other way round: what the other panel's second membership, which includes Plus here,
    /// is called (the Membership page names it).
    pub bundle_source_name: compact_str::CompactString,
    #[serde(serialize_with = "super::noprofit::serialize_secret")]
    #[schema(value_type = Option<String>)]
    pub bundle_secret: Option<compact_str::CompactString>,
    /// Burst cores on each of the account's servers with the first membership: CPU above the
    /// paid limit (100 % per core) a server may use while the node has it to spare.
    pub plus_burst_cores: i32,
    /// The same with the second; the total, not added to the first's.
    pub plusplus_burst_cores: i32,
    /// A notice before a membership or paid panel access ends, `ends_soon_hours` ahead.
    pub ends_soon_enabled: bool,
    pub ends_soon_hours: i32,
    /// Whether members may have a membership renew by itself (each switches it on per membership).
    pub auto_renew_enabled: bool,
    /// Whether members may buy a membership for another account, and how many a day each.
    pub gifts_enabled: bool,
    pub gifts_per_day: i32,

    /// The Resource Store without noprofit.space: the amount sold at once (CPU %, memory and disk
    /// MiB; 0 does not sell it) and the credits a step costs at the limit.
    pub cpu_step: i32,
    pub cpu_price: i32,
    pub memory_step: i32,
    pub memory_price: i32,
    pub disk_step: i32,
    pub disk_price: i32,
    /// Where a step reaches its full price (shared/src/pricing.rs).
    pub limit_cpu: i32,
    pub limit_memory: i32,
    pub limit_disk: i32,
    /// The least a step costs on the way to the limit, in percent of its price.
    pub price_floor: i32,
    /// The soft limit, in percent of the limit.
    pub soft_limit: i32,
    /// What a step costs at the soft limit, as a multiple of its price.
    pub soft_multiplier: i32,
    /// Past the soft limit the price doubles every this many percent of the limit.
    pub doubling: i32,
    /// A sale: percent off every price in the Resource Store (0: none), with or without
    /// noprofit.space, between the start and the end (either may be empty: open on that side).
    pub store_discount: i32,
    pub store_discount_starts: Option<chrono::DateTime<chrono::Utc>>,
    pub store_discount_ends: Option<chrono::DateTime<chrono::Utc>>,
    /// What the store calls the sale, such as "Halloween special"; empty: a plain "Sale".
    pub store_discount_name: Option<compact_str::CompactString>,
    /// What the sale covers: the Resource Store, the memberships, or both.
    pub store_discount_covers: DiscountCovers,
    /// A sliding sale: `store_discount` is the percent on this UTC day; from the start's day it
    /// climbs to it and after it falls until the end's day (`shaped_percent_on`). Needs both
    /// the start and the end. `None`: the same percent every day.
    pub store_discount_peak: Option<chrono::NaiveDate>,
    /// How the players' pages show the sale: a plain note or the holiday card and strip.
    pub store_discount_look: DiscountLook,

    /// Minutes a player has to come back from a sponsored link.
    pub claim_minutes: i32,
    /// Each further link a person completes on the same provider the same day pays this many percent
    /// less than the one before (advertisers pay less for a person they already showed ads to).
    pub link_decay_percent: i32,
    /// The lowest a link pays after that decay, in percent of its full reward.
    pub link_floor_percent: i32,
    pub linkvertise_enabled: bool,
    /// The publisher id for Linkvertise's Full Script mode; without it the link below is used.
    pub linkvertise_publisher: Option<compact_str::CompactString>,
    /// Patterns the Full Script rewrites links for, comma separated (`lvr=` when empty).
    pub linkvertise_whitelist: Option<compact_str::CompactString>,
    /// A Linkvertise link to the panel, with `{return}` or `{return_b64}` for the way back.
    pub linkvertise_link: Option<compact_str::CompactString>,
    /// The anti-bypass API token. Stored encrypted.
    #[serde(serialize_with = "super::noprofit::serialize_secret")]
    #[schema(value_type = Option<String>)]
    pub linkvertise_token: Option<compact_str::CompactString>,
    /// Tokens per link, up to 2 decimals (1.5: a whole token now and then, the rest saved per account).
    pub linkvertise_reward: f64,
    pub linkvertise_daily_cap: i32,
    pub vylo_enabled: bool,
    /// Stored encrypted.
    #[serde(serialize_with = "super::noprofit::serialize_secret")]
    #[schema(value_type = Option<String>)]
    pub vylo_api_key: Option<compact_str::CompactString>,
    pub vylo_reward: f64,
    pub vylo_daily_cap: i32,
    /// Seconds a Vylo trip must at least take.
    pub vylo_min_seconds: i32,
    pub cuty_enabled: bool,
    /// Stored encrypted.
    #[serde(serialize_with = "super::noprofit::serialize_secret")]
    #[schema(value_type = Option<String>)]
    pub cuty_api_key: Option<compact_str::CompactString>,
    pub cuty_reward: f64,
    pub cuty_daily_cap: i32,
    /// Seconds a Cuty trip must at least take.
    pub cuty_min_seconds: i32,
    pub shrinkearn_enabled: bool,
    /// Stored encrypted.
    #[serde(serialize_with = "super::noprofit::serialize_secret")]
    #[schema(value_type = Option<String>)]
    pub shrinkearn_api_key: Option<compact_str::CompactString>,
    pub shrinkearn_reward: f64,
    pub shrinkearn_daily_cap: i32,
    /// Seconds a ShrinkEarn trip must at least take.
    pub shrinkearn_min_seconds: i32,
    pub shrinkme_enabled: bool,
    /// Stored encrypted.
    #[serde(serialize_with = "super::noprofit::serialize_secret")]
    #[schema(value_type = Option<String>)]
    pub shrinkme_api_key: Option<compact_str::CompactString>,
    pub shrinkme_reward: f64,
    pub shrinkme_daily_cap: i32,
    /// Seconds a ShrinkMe trip must at least take.
    pub shrinkme_min_seconds: i32,
    pub adfocus_enabled: bool,
    /// Stored encrypted.
    #[serde(serialize_with = "super::noprofit::serialize_secret")]
    #[schema(value_type = Option<String>)]
    pub adfocus_api_key: Option<compact_str::CompactString>,
    pub adfocus_reward: f64,
    pub adfocus_daily_cap: i32,
    /// Seconds an AdFoc.us trip must at least take.
    pub adfocus_min_seconds: i32,
    /// CPX Research's survey wall (shared/src/earn.rs): each survey pays what CPX shows for it,
    /// worked out from the Currency Factor in CPX's dashboard, told by its postback.
    pub cpx_research_enabled: bool,
    pub cpx_research_app_id: Option<compact_str::CompactString>,
    /// The app's secure hash, which signs the wall's link and the postbacks. Stored encrypted.
    #[serde(serialize_with = "super::noprofit::serialize_secret")]
    #[schema(value_type = Option<String>)]
    pub cpx_research_secret: Option<compact_str::CompactString>,
    /// Finished surveys a day that pay; screen-outs and bonuses do not count. 0: no cap.
    pub cpx_research_daily_cap: i32,

    /// The daily streak (shared/src/streak.rs): what claiming pays on each day of a streak, in
    /// tokens up to 2 decimals, comma separated; the last one repeats once the list ends.
    pub streak_enabled: bool,
    pub streak_rewards: compact_str::CompactString,
    /// A double-token window: percent more on every link and survey (100 = double, 0: none),
    /// between the start and the end (either may be empty: open on that side).
    pub token_bonus_percent: i32,
    pub token_bonus_name: Option<compact_str::CompactString>,
    pub token_bonus_starts: Option<chrono::DateTime<chrono::Utc>>,
    pub token_bonus_ends: Option<chrono::DateTime<chrono::Utc>>,
    /// First-week tasks (shared/src/starter_tasks.rs): shown for this many days after sign-up
    /// (0 hides them), each paying `starter_reward` tokens once.
    pub starter_enabled: bool,
    pub starter_days: i32,
    pub starter_reward: i32,
    /// Referrals (shared/src/referrals.rs): `referral_reward` tokens to whoever brought a new
    /// account once it earned `referral_threshold` tokens, at most `referral_monthly_cap` paid per
    /// account in 30 days.
    pub referrals_enabled: bool,
    pub referral_reward: i32,
    pub referral_threshold: i32,
    pub referral_monthly_cap: i32,
}

impl Default for AppSettingsEconomy {
    fn default() -> Self {
        Self {
            credits_enabled: true,
            starting_credits: 0,
            tokens_enabled: true,
            daily_tokens: 0,
            panel_access_enabled: true,
            panel_access_tokens: 5,
            panel_access_days: 30,
            badges_enabled: true,
            badge_tokens: 5,
            badges: crate::badges::default_badges(),
            membership_enabled: true,
            plus_name: "Plus".into(),
            plusplus_name: "Premium".into(),
            plus_tokens: 15,
            plus_days: 30,
            plusplus_tokens: 30,
            plusplus_token_days: 30,
            plusplus_credits: 0,
            plusplus_credit_days: 30,
            bundle_enabled: false,
            bundle_url: "https://panel.switched.cloud".into(),
            bundle_name: "switched.cloud Plus".into(),
            bundle_source_name: "switched.cloud Premium".into(),
            bundle_secret: None,
            plus_burst_cores: 1,
            plusplus_burst_cores: 2,
            ends_soon_enabled: true,
            ends_soon_hours: 48,
            auto_renew_enabled: true,
            gifts_enabled: true,
            gifts_per_day: 10,
            cpu_step: 50,
            cpu_price: 100,
            memory_step: 1024,
            memory_price: 150,
            disk_step: 5120,
            disk_price: 75,
            limit_cpu: 600,
            limit_memory: 24576,
            limit_disk: 102400,
            price_floor: 50,
            soft_limit: 125,
            soft_multiplier: 4,
            doubling: 5,
            store_discount: 0,
            store_discount_starts: None,
            store_discount_ends: None,
            store_discount_name: None,
            store_discount_covers: DiscountCovers::Store,
            store_discount_peak: None,
            store_discount_look: DiscountLook::Plain,
            claim_minutes: 30,
            link_decay_percent: 15,
            link_floor_percent: 25,
            linkvertise_enabled: false,
            linkvertise_publisher: None,
            linkvertise_whitelist: None,
            linkvertise_link: None,
            linkvertise_token: None,
            linkvertise_reward: 1.0,
            linkvertise_daily_cap: 5,
            vylo_enabled: false,
            vylo_api_key: None,
            vylo_reward: 1.0,
            vylo_daily_cap: 5,
            vylo_min_seconds: 10,
            cuty_enabled: false,
            cuty_api_key: None,
            cuty_reward: 1.0,
            cuty_daily_cap: 5,
            cuty_min_seconds: 10,
            shrinkearn_enabled: false,
            shrinkearn_api_key: None,
            shrinkearn_reward: 1.0,
            shrinkearn_daily_cap: 5,
            shrinkearn_min_seconds: 10,
            shrinkme_enabled: false,
            shrinkme_api_key: None,
            shrinkme_reward: 1.0,
            shrinkme_daily_cap: 5,
            shrinkme_min_seconds: 10,
            adfocus_enabled: false,
            adfocus_api_key: None,
            adfocus_reward: 1.0,
            adfocus_daily_cap: 5,
            adfocus_min_seconds: 10,
            cpx_research_enabled: false,
            cpx_research_app_id: None,
            cpx_research_secret: None,
            cpx_research_daily_cap: 1,
            streak_enabled: true,
            streak_rewards: crate::streak::DEFAULT_REWARDS.into(),
            token_bonus_percent: 0,
            token_bonus_name: None,
            token_bonus_starts: None,
            token_bonus_ends: None,
            starter_enabled: true,
            starter_days: 14,
            starter_reward: 1,
            referrals_enabled: true,
            referral_reward: 5,
            referral_threshold: 10,
            referral_monthly_cap: 10,
        }
    }
}

/// What the sale takes its percentage off.
#[derive(ToSchema, Serialize, Deserialize, Clone, Copy, Debug, Default, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum DiscountCovers {
    /// The Resource Store only, as before the choice existed.
    #[default]
    Store,
    /// The memberships only: purchases, gifts and automatic renewals.
    Memberships,
    Both,
}

impl DiscountCovers {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Store => "store",
            Self::Memberships => "memberships",
            Self::Both => "both",
        }
    }

    fn parse(value: &str) -> Option<Self> {
        match value {
            "store" => Some(Self::Store),
            "memberships" => Some(Self::Memberships),
            "both" => Some(Self::Both),
            _ => None,
        }
    }
}

/// How the players' pages show a running sale.
#[derive(ToSchema, Serialize, Deserialize, Clone, Copy, Debug, Default, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum DiscountLook {
    /// A note above the prices.
    #[default]
    Plain,
    /// A winter card with the sale's curve, and a strip on every page.
    Holiday,
}

impl DiscountLook {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Plain => "plain",
            Self::Holiday => "holiday",
        }
    }

    fn parse(value: &str) -> Option<Self> {
        match value {
            "plain" => Some(Self::Plain),
            "holiday" => Some(Self::Holiday),
            _ => None,
        }
    }
}

/// The start of the UTC day after `now`'s: when a sliding sale's percent changes next.
pub fn next_utc_day(now: chrono::DateTime<chrono::Utc>) -> chrono::DateTime<chrono::Utc> {
    (now.date_naive() + chrono::Days::new(1))
        .and_time(chrono::NaiveTime::MIN)
        .and_utc()
}

impl AppSettingsEconomy {
    /// The sale's percent on the UTC calendar day `day`, its window's times left aside.
    ///
    /// Without a peak day: `store_discount` every day. With one, in whole UTC days, `s` the
    /// start's day, `p` the peak day and `e` the end's day (the first without a sale), and
    /// `peak` the discount: `peak × (d − s + 1) / (p − s + 1)` from `s` to `p`, then
    /// `peak × (e − d) / (e − p)` until `e`, rounded half up; 0 outside `[s, e)`, and 0 when the
    /// start or the end is missing or the peak is not between them.
    pub fn shaped_percent_on(&self, day: chrono::NaiveDate) -> i64 {
        let peak = i64::from(self.store_discount.clamp(0, 100));
        let Some(p) = self.store_discount_peak else {
            return peak;
        };
        let (Some(starts), Some(ends)) = (self.store_discount_starts, self.store_discount_ends)
        else {
            return 0;
        };
        let (s, e) = (starts.date_naive(), ends.date_naive());
        if !(s <= p && p < e) {
            return 0;
        }

        // n / d rounded half up, in integers (both are never negative, d is at least 1)
        let round = |n: i64, d: i64| (2 * n + d) / (2 * d);
        let days = |from: chrono::NaiveDate, to: chrono::NaiveDate| (to - from).num_days();

        if s <= day && day <= p {
            round(peak * (days(s, day) + 1), days(s, p) + 1)
        } else if p < day && day < e {
            round(peak * days(day, e), days(p, e))
        } else {
            0
        }
    }

    /// Whether the sale's window (starts, ends) is open at `now`.
    fn discount_window_open(&self, now: chrono::DateTime<chrono::Utc>) -> bool {
        let started = self
            .store_discount_starts
            .is_none_or(|starts| now >= starts);
        let running = self.store_discount_ends.is_none_or(|ends| now < ends);

        started && running
    }

    /// The sale's percent at `now` while its window is open, else 0, whatever it covers. With a
    /// peak day it follows `shaped_percent_on` and changes at 00:00 UTC.
    pub fn discount_window_at(&self, now: chrono::DateTime<chrono::Utc>) -> i64 {
        if self.discount_window_open(now) {
            self.shaped_percent_on(now.date_naive())
        } else {
            0
        }
    }

    /// A sliding sale's days with more than 0 % off, oldest first, each with its percent: the
    /// days from the start's to the one before the end's. Empty without a peak day (the same
    /// percent every day).
    pub fn discount_days(&self) -> Vec<(chrono::NaiveDate, i64)> {
        let (Some(_), Some(starts), Some(ends)) = (
            self.store_discount_peak,
            self.store_discount_starts,
            self.store_discount_ends,
        ) else {
            return Vec::new();
        };

        starts
            .date_naive()
            .iter_days()
            .take_while(|day| *day < ends.date_naive())
            .map(|day| (day, self.shaped_percent_on(day)))
            .filter(|(_, percent)| *percent > 0)
            .collect()
    }

    /// The percent off the Resource Store's prices at `now`: the discount while its window is
    /// open and it covers the store, else 0.
    pub fn store_discount_at(&self, now: chrono::DateTime<chrono::Utc>) -> i64 {
        match self.store_discount_covers {
            DiscountCovers::Store | DiscountCovers::Both => self.discount_window_at(now),
            DiscountCovers::Memberships => 0,
        }
    }

    /// The percent off the memberships' prices at `now` (purchases, gifts, automatic renewals):
    /// the same sale while it covers the memberships, else 0.
    pub fn membership_discount_at(&self, now: chrono::DateTime<chrono::Utc>) -> i64 {
        match self.store_discount_covers {
            DiscountCovers::Memberships | DiscountCovers::Both => self.discount_window_at(now),
            DiscountCovers::Store => 0,
        }
    }

    /// The percent more every link and survey pays at `now`: the double-token window's while it
    /// is open and tokens are on, else 0 (shared/src/economy.rs `token_bonus_at`).
    pub fn token_bonus_at(&self, now: chrono::DateTime<chrono::Utc>) -> i64 {
        let started = self.token_bonus_starts.is_none_or(|starts| now >= starts);
        let running = self.token_bonus_ends.is_none_or(|ends| now < ends);

        if self.tokens_enabled && started && running {
            i64::from(self.token_bonus_percent.clamp(0, 1000))
        } else {
            0
        }
    }

    /// Linkvertise's Full Script, which the Tokens page loads: on when Linkvertise is on with a
    /// publisher id and an API token.
    pub fn linkvertise_full_script(&self) -> bool {
        self.linkvertise_enabled
            && self.linkvertise_token.is_some()
            && self.linkvertise_publisher.is_some()
    }

    /// What `script-src` has to allow for the Tokens page.
    pub fn to_csp_script_src(&self) -> &'static str {
        if self.linkvertise_full_script() {
            " https://publisher.linkvertise.com"
        } else {
            ""
        }
    }
}

#[derive(ToSchema, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct PayloadBadge {
    pub id: String,
    #[serde(default)]
    pub label: Option<String>,
    pub color: String,
    #[serde(default)]
    pub discord_role: Option<String>,
}

/// The economy tab of Admin › Settings: every field optional, `null` leaves it alone. A secret
/// sent empty or as the placeholder keeps the stored one; `null` removes it.
#[derive(ToSchema, Validate, Deserialize)]
pub struct PayloadEconomy {
    #[garde(skip)]
    credits_enabled: Option<bool>,
    #[garde(inner(range(min = 0, max = 1_000_000)))]
    starting_credits: Option<i64>,
    #[garde(skip)]
    tokens_enabled: Option<bool>,
    #[garde(inner(range(min = 0, max = 100)))]
    daily_tokens: Option<i32>,
    #[garde(skip)]
    panel_access_enabled: Option<bool>,
    #[garde(inner(range(min = 0, max = 100_000)))]
    panel_access_tokens: Option<i32>,
    #[garde(inner(range(min = 1, max = 3650)))]
    panel_access_days: Option<i32>,
    #[garde(skip)]
    badges_enabled: Option<bool>,
    #[garde(inner(range(min = 1, max = 100_000)))]
    badge_tokens: Option<i32>,
    #[garde(skip)]
    #[serde(default)]
    badges: Option<Vec<PayloadBadge>>,

    #[garde(skip)]
    membership_enabled: Option<bool>,
    #[garde(inner(length(chars, min = 1, max = 32)))]
    plus_name: Option<compact_str::CompactString>,
    #[garde(inner(length(chars, min = 1, max = 32)))]
    plusplus_name: Option<compact_str::CompactString>,
    #[garde(inner(range(min = 0, max = 100_000)))]
    plus_tokens: Option<i32>,
    #[garde(inner(range(min = 1, max = 365)))]
    plus_days: Option<i32>,
    #[garde(inner(range(min = 0, max = 100_000)))]
    plusplus_tokens: Option<i32>,
    #[garde(inner(range(min = 1, max = 365)))]
    plusplus_token_days: Option<i32>,
    #[garde(inner(range(min = 0, max = 1_000_000)))]
    plusplus_credits: Option<i32>,
    #[garde(inner(range(min = 1, max = 365)))]
    plusplus_credit_days: Option<i32>,
    // plugged.host: the membership bundle (shared/src/membership_bundle.rs)
    #[garde(skip)]
    bundle_enabled: Option<bool>,
    #[garde(inner(length(chars, max = 255)))]
    bundle_url: Option<compact_str::CompactString>,
    #[garde(inner(length(chars, min = 1, max = 64)))]
    bundle_name: Option<compact_str::CompactString>,
    #[garde(inner(length(chars, min = 1, max = 64)))]
    bundle_source_name: Option<compact_str::CompactString>,
    #[garde(inner(inner(length(chars, max = 512))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    bundle_secret: Option<Option<compact_str::CompactString>>,
    #[garde(inner(range(min = 0, max = 16)))]
    plus_burst_cores: Option<i32>,
    #[garde(inner(range(min = 0, max = 16)))]
    plusplus_burst_cores: Option<i32>,
    #[garde(skip)]
    ends_soon_enabled: Option<bool>,
    #[garde(inner(range(min = 1, max = 720)))]
    ends_soon_hours: Option<i32>,
    #[garde(skip)]
    auto_renew_enabled: Option<bool>,
    #[garde(skip)]
    gifts_enabled: Option<bool>,
    #[garde(inner(range(min = 1, max = 1000)))]
    gifts_per_day: Option<i32>,

    #[garde(inner(range(min = 0, max = 10_000)))]
    cpu_step: Option<i32>,
    #[garde(inner(range(min = 0, max = 1_000_000)))]
    cpu_price: Option<i32>,
    #[garde(inner(range(min = 0, max = 1_048_576)))]
    memory_step: Option<i32>,
    #[garde(inner(range(min = 0, max = 1_000_000)))]
    memory_price: Option<i32>,
    #[garde(inner(range(min = 0, max = 10_485_760)))]
    disk_step: Option<i32>,
    #[garde(inner(range(min = 0, max = 1_000_000)))]
    disk_price: Option<i32>,
    #[garde(inner(range(min = 1, max = 100_000)))]
    limit_cpu: Option<i32>,
    #[garde(inner(range(min = 1, max = 10_485_760)))]
    limit_memory: Option<i32>,
    #[garde(inner(range(min = 1, max = 104_857_600)))]
    limit_disk: Option<i32>,
    #[garde(inner(range(min = 0, max = 100)))]
    price_floor: Option<i32>,
    #[garde(inner(range(min = 100, max = 1000)))]
    soft_limit: Option<i32>,
    #[garde(inner(range(min = 1, max = 100)))]
    soft_multiplier: Option<i32>,
    #[garde(inner(range(min = 1, max = 100)))]
    doubling: Option<i32>,
    #[garde(inner(range(min = 0, max = 100)))]
    store_discount: Option<i32>,
    /// `null` clears it; absent leaves it alone.
    #[garde(skip)]
    #[serde(default, with = "::serde_with::rust::double_option")]
    store_discount_starts: Option<Option<chrono::DateTime<chrono::Utc>>>,
    #[garde(skip)]
    #[serde(default, with = "::serde_with::rust::double_option")]
    store_discount_ends: Option<Option<chrono::DateTime<chrono::Utc>>>,
    #[garde(inner(inner(length(chars, max = 64))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    store_discount_name: Option<Option<compact_str::CompactString>>,
    #[garde(skip)]
    store_discount_covers: Option<DiscountCovers>,
    /// `null` clears it (the same percent every day); absent leaves it alone.
    #[garde(skip)]
    #[serde(default, with = "::serde_with::rust::double_option")]
    store_discount_peak: Option<Option<chrono::NaiveDate>>,
    #[garde(skip)]
    store_discount_look: Option<DiscountLook>,

    #[garde(inner(range(min = 1, max = 1440)))]
    claim_minutes: Option<i32>,
    #[garde(inner(range(min = 0, max = 90)))]
    link_decay_percent: Option<i32>,
    #[garde(inner(range(min = 1, max = 100)))]
    link_floor_percent: Option<i32>,
    #[garde(skip)]
    linkvertise_enabled: Option<bool>,
    #[garde(inner(inner(length(chars, max = 20))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    linkvertise_publisher: Option<Option<compact_str::CompactString>>,
    #[garde(inner(inner(length(chars, max = 255))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    linkvertise_whitelist: Option<Option<compact_str::CompactString>>,
    #[garde(inner(inner(length(chars, max = 1024))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    linkvertise_link: Option<Option<compact_str::CompactString>>,
    #[garde(inner(inner(length(chars, max = 512))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    linkvertise_token: Option<Option<compact_str::CompactString>>,
    #[garde(inner(range(min = 0.01, max = 1000.0)))]
    linkvertise_reward: Option<f64>,
    #[garde(inner(range(min = 0, max = 1000)))]
    linkvertise_daily_cap: Option<i32>,
    #[garde(skip)]
    vylo_enabled: Option<bool>,
    #[garde(inner(inner(length(chars, max = 512))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    vylo_api_key: Option<Option<compact_str::CompactString>>,
    #[garde(inner(range(min = 0.01, max = 1000.0)))]
    vylo_reward: Option<f64>,
    #[garde(inner(range(min = 0, max = 1000)))]
    vylo_daily_cap: Option<i32>,
    #[garde(inner(range(min = 0, max = 600)))]
    vylo_min_seconds: Option<i32>,
    #[garde(skip)]
    cuty_enabled: Option<bool>,
    #[garde(inner(inner(length(chars, max = 512))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    cuty_api_key: Option<Option<compact_str::CompactString>>,
    #[garde(inner(range(min = 0.01, max = 1000.0)))]
    cuty_reward: Option<f64>,
    #[garde(inner(range(min = 0, max = 1000)))]
    cuty_daily_cap: Option<i32>,
    #[garde(inner(range(min = 0, max = 600)))]
    cuty_min_seconds: Option<i32>,
    #[garde(skip)]
    shrinkearn_enabled: Option<bool>,
    #[garde(inner(inner(length(chars, max = 512))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    shrinkearn_api_key: Option<Option<compact_str::CompactString>>,
    #[garde(inner(range(min = 0.01, max = 1000.0)))]
    shrinkearn_reward: Option<f64>,
    #[garde(inner(range(min = 0, max = 1000)))]
    shrinkearn_daily_cap: Option<i32>,
    #[garde(inner(range(min = 0, max = 600)))]
    shrinkearn_min_seconds: Option<i32>,
    #[garde(skip)]
    shrinkme_enabled: Option<bool>,
    #[garde(inner(inner(length(chars, max = 512))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    shrinkme_api_key: Option<Option<compact_str::CompactString>>,
    #[garde(inner(range(min = 0.01, max = 1000.0)))]
    shrinkme_reward: Option<f64>,
    #[garde(inner(range(min = 0, max = 1000)))]
    shrinkme_daily_cap: Option<i32>,
    #[garde(inner(range(min = 0, max = 600)))]
    shrinkme_min_seconds: Option<i32>,
    #[garde(skip)]
    adfocus_enabled: Option<bool>,
    #[garde(inner(inner(length(chars, max = 512))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    adfocus_api_key: Option<Option<compact_str::CompactString>>,
    #[garde(inner(range(min = 0.01, max = 1000.0)))]
    adfocus_reward: Option<f64>,
    #[garde(inner(range(min = 0, max = 1000)))]
    adfocus_daily_cap: Option<i32>,
    #[garde(inner(range(min = 0, max = 600)))]
    adfocus_min_seconds: Option<i32>,
    #[garde(skip)]
    cpx_research_enabled: Option<bool>,
    #[garde(inner(inner(length(chars, max = 20))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    cpx_research_app_id: Option<Option<compact_str::CompactString>>,
    #[garde(inner(inner(length(chars, max = 512))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    cpx_research_secret: Option<Option<compact_str::CompactString>>,
    #[garde(inner(range(min = 0, max = 1000)))]
    cpx_research_daily_cap: Option<i32>,

    #[garde(skip)]
    streak_enabled: Option<bool>,
    /// Checked by `apply` (`crate::streak::parse_rewards`).
    #[garde(inner(length(chars, max = 255)))]
    streak_rewards: Option<compact_str::CompactString>,
    #[garde(inner(range(min = 0, max = 1000)))]
    token_bonus_percent: Option<i32>,
    #[garde(inner(inner(length(chars, max = 64))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    token_bonus_name: Option<Option<compact_str::CompactString>>,
    /// `null` clears it; absent leaves it alone.
    #[garde(skip)]
    #[serde(default, with = "::serde_with::rust::double_option")]
    token_bonus_starts: Option<Option<chrono::DateTime<chrono::Utc>>>,
    #[garde(skip)]
    #[serde(default, with = "::serde_with::rust::double_option")]
    token_bonus_ends: Option<Option<chrono::DateTime<chrono::Utc>>>,
    #[garde(skip)]
    starter_enabled: Option<bool>,
    #[garde(inner(range(min = 0, max = 365)))]
    starter_days: Option<i32>,
    #[garde(inner(range(min = 1, max = 1000)))]
    starter_reward: Option<i32>,
    #[garde(skip)]
    referrals_enabled: Option<bool>,
    #[garde(inner(range(min = 1, max = 10_000)))]
    referral_reward: Option<i32>,
    #[garde(inner(range(min = 1, max = 100_000)))]
    referral_threshold: Option<i32>,
    #[garde(inner(range(min = 0, max = 1000)))]
    referral_monthly_cap: Option<i32>,
}

/// An optional text field: empty clears it.
fn text(value: Option<compact_str::CompactString>) -> Option<compact_str::CompactString> {
    value.and_then(|value| value.trim().to_compact_string().into_optional())
}

/// A secret: empty or the placeholder keeps the stored one, `null` removes it.
fn secret(
    value: Option<Option<compact_str::CompactString>>,
    stored: &mut Option<compact_str::CompactString>,
) {
    match value {
        Some(Some(value))
            if value.trim().is_empty() || value == crate::censor::CENSORED_PLACEHOLDER => {}
        Some(Some(value)) => *stored = Some(value.trim().into()),
        Some(None) => *stored = None,
        None => {}
    }
}

impl PayloadEconomy {
    /// Applies the payload. Fails when a Linkvertise link or publisher id is not usable.
    pub fn apply(self, settings: &mut AppSettingsEconomy) -> Result<(), &'static str> {
        macro_rules! set {
            ($($field:ident),* $(,)?) => {
                $(if let Some(value) = self.$field {
                    settings.$field = value;
                })*
            };
        }

        set!(
            credits_enabled,
            starting_credits,
            tokens_enabled,
            daily_tokens,
            panel_access_enabled,
            panel_access_tokens,
            panel_access_days,
            badges_enabled,
            badge_tokens,
            membership_enabled,
            plus_tokens,
            plus_days,
            plusplus_tokens,
            plusplus_token_days,
            plusplus_credits,
            plusplus_credit_days,
            plus_burst_cores,
            plusplus_burst_cores,
            ends_soon_enabled,
            ends_soon_hours,
            auto_renew_enabled,
            gifts_enabled,
            gifts_per_day,
            cpu_step,
            cpu_price,
            memory_step,
            memory_price,
            disk_step,
            disk_price,
            limit_cpu,
            limit_memory,
            limit_disk,
            price_floor,
            soft_limit,
            soft_multiplier,
            doubling,
            store_discount,
            store_discount_covers,
            store_discount_look,
            claim_minutes,
            link_decay_percent,
            link_floor_percent,
            linkvertise_enabled,
            linkvertise_reward,
            linkvertise_daily_cap,
            vylo_enabled,
            vylo_reward,
            vylo_daily_cap,
            vylo_min_seconds,
            cuty_enabled,
            cuty_reward,
            cuty_daily_cap,
            cuty_min_seconds,
            shrinkearn_enabled,
            shrinkearn_reward,
            shrinkearn_daily_cap,
            shrinkearn_min_seconds,
            shrinkme_enabled,
            shrinkme_reward,
            shrinkme_daily_cap,
            shrinkme_min_seconds,
            adfocus_enabled,
            adfocus_reward,
            adfocus_daily_cap,
            adfocus_min_seconds,
            cpx_research_enabled,
            cpx_research_daily_cap,
            streak_enabled,
            token_bonus_percent,
            starter_enabled,
            starter_days,
            starter_reward,
            referrals_enabled,
            referral_reward,
            referral_threshold,
            referral_monthly_cap,
        );

        if let Some(badges) = self.badges {
            for badge in &badges {
                if !crate::badges::COLORS.contains(&badge.color.trim()) {
                    return Err("a badge colour is not one of the theme's colours");
                }
                if badge
                    .discord_role
                    .as_deref()
                    .map(str::trim)
                    .is_some_and(|role| !role.is_empty() && !crate::discord::is_snowflake(role))
                {
                    return Err("a badge's Discord role id must be a snowflake");
                }
            }
            settings.badges = crate::badges::normalize_badges(
                badges
                    .into_iter()
                    .map(|badge| crate::badges::BadgeConfig {
                        id: badge.id.trim().into(),
                        label: badge
                            .label
                            .map(|label| label.trim().to_compact_string())
                            .filter(|label| !label.is_empty()),
                        color: badge.color.trim().into(),
                        discord_role: badge
                            .discord_role
                            .map(|role| role.trim().to_compact_string())
                            .filter(|role| !role.is_empty()),
                    })
                    .collect(),
            );
        }

        if let Some(name) = self.plus_name {
            settings.plus_name = name.trim().into();
        }
        if let Some(name) = self.plusplus_name {
            settings.plusplus_name = name.trim().into();
        }

        // plugged.host: the membership bundle (shared/src/membership_bundle.rs)
        if let Some(enabled) = self.bundle_enabled {
            settings.bundle_enabled = enabled;
        }
        if let Some(url) = self.bundle_url {
            let url = url.trim().trim_end_matches('/');
            if !url.to_ascii_lowercase().starts_with("https://") {
                return Err("the bundle's panel url must start with https://");
            }
            settings.bundle_url = url.into();
        }
        if let Some(name) = self.bundle_name {
            settings.bundle_name = name.trim().into();
        }
        if let Some(name) = self.bundle_source_name {
            settings.bundle_source_name = name.trim().into();
        }
        secret(self.bundle_secret, &mut settings.bundle_secret);
        if settings.bundle_enabled
            && settings
                .bundle_secret
                .as_deref()
                .is_none_or(|secret| secret.len() < crate::membership_bundle::MIN_SECRET_LENGTH)
        {
            return Err("the bundle needs a shared secret of at least 32 characters");
        }

        if let Some(starts) = self.store_discount_starts {
            settings.store_discount_starts = starts;
        }
        if let Some(ends) = self.store_discount_ends {
            settings.store_discount_ends = ends;
        }
        if let (Some(starts), Some(ends)) =
            (settings.store_discount_starts, settings.store_discount_ends)
            && ends <= starts
        {
            return Err("the discount must end after it starts");
        }
        if let Some(name) = self.store_discount_name {
            settings.store_discount_name = text(name);
        }
        if let Some(peak) = self.store_discount_peak {
            settings.store_discount_peak = peak;
        }
        if let Some(peak) = settings.store_discount_peak {
            let (Some(starts), Some(ends)) =
                (settings.store_discount_starts, settings.store_discount_ends)
            else {
                return Err("a sale with a peak day needs a start and an end");
            };
            if !(starts.date_naive() <= peak && peak < ends.date_naive()) {
                return Err(
                    "the peak day must be on or after the start's day and before the end's",
                );
            }
        }

        if let Some(publisher) = self.linkvertise_publisher {
            let publisher = text(publisher);
            if publisher
                .as_ref()
                .is_some_and(|publisher| !publisher.bytes().all(|b| b.is_ascii_digit()))
            {
                return Err("the linkvertise publisher id must be a number");
            }
            settings.linkvertise_publisher = publisher;
        }
        if let Some(whitelist) = self.linkvertise_whitelist {
            settings.linkvertise_whitelist = text(whitelist);
        }
        if let Some(link) = self.linkvertise_link {
            let link = text(link);
            if link
                .as_ref()
                .is_some_and(|link| !link.to_ascii_lowercase().starts_with("https://"))
            {
                return Err("the linkvertise link must start with https://");
            }
            settings.linkvertise_link = link;
        }
        secret(self.linkvertise_token, &mut settings.linkvertise_token);
        secret(self.vylo_api_key, &mut settings.vylo_api_key);
        secret(self.cuty_api_key, &mut settings.cuty_api_key);
        secret(self.shrinkearn_api_key, &mut settings.shrinkearn_api_key);
        secret(self.shrinkme_api_key, &mut settings.shrinkme_api_key);
        secret(self.adfocus_api_key, &mut settings.adfocus_api_key);
        if let Some(app_id) = self.cpx_research_app_id {
            let app_id = text(app_id);
            if app_id
                .as_ref()
                .is_some_and(|app_id| !app_id.bytes().all(|b| b.is_ascii_digit()))
            {
                return Err("the cpx research app id must be a number");
            }
            settings.cpx_research_app_id = app_id;
        }
        secret(self.cpx_research_secret, &mut settings.cpx_research_secret);

        // plugged.host: the Tokens page's streak and double-token window
        if let Some(rewards) = self.streak_rewards {
            let Some(parsed) = crate::streak::parse_rewards(&rewards) else {
                return Err(
                    "the streak rewards must be 1 to 14 amounts from 0.01 to 100, comma separated",
                );
            };
            settings.streak_rewards = crate::streak::rewards_text(&parsed).into();
        }
        if let Some(starts) = self.token_bonus_starts {
            settings.token_bonus_starts = starts;
        }
        if let Some(ends) = self.token_bonus_ends {
            settings.token_bonus_ends = ends;
        }
        if let (Some(starts), Some(ends)) = (settings.token_bonus_starts, settings.token_bonus_ends)
            && ends <= starts
        {
            return Err("the token bonus must end after it starts");
        }
        if let Some(name) = self.token_bonus_name {
            settings.token_bonus_name = text(name);
        }

        Ok(())
    }
}

#[async_trait::async_trait]
impl SettingsSerializeExt for AppSettingsEconomy {
    async fn serialize(
        &self,
        serializer: SettingsSerializer,
    ) -> Result<SettingsSerializer, anyhow::Error> {
        let mut serializer = serializer
            .write_raw_setting("credits_enabled", self.credits_enabled.to_compact_string())
            .write_raw_setting(
                "starting_credits",
                self.starting_credits.to_compact_string(),
            )
            .write_raw_setting("tokens_enabled", self.tokens_enabled.to_compact_string())
            .write_raw_setting("daily_tokens", self.daily_tokens.to_compact_string())
            .write_raw_setting(
                "panel_access_enabled",
                self.panel_access_enabled.to_compact_string(),
            )
            .write_raw_setting(
                "panel_access_tokens",
                self.panel_access_tokens.to_compact_string(),
            )
            .write_raw_setting(
                "panel_access_days",
                self.panel_access_days.to_compact_string(),
            )
            .write_raw_setting("badges_enabled", self.badges_enabled.to_compact_string())
            .write_raw_setting("badge_tokens", self.badge_tokens.to_compact_string())
            .write_raw_setting("badges", serde_json::to_string(&self.badges)?)
            .write_raw_setting(
                "membership_enabled",
                self.membership_enabled.to_compact_string(),
            )
            .write_raw_setting("plus_name", &*self.plus_name)
            .write_raw_setting("plusplus_name", &*self.plusplus_name);

        // plugged.host: the membership bundle (shared/src/membership_bundle.rs)
        serializer = serializer
            .write_raw_setting("bundle_enabled", self.bundle_enabled.to_compact_string())
            .write_raw_setting("bundle_url", &*self.bundle_url)
            .write_raw_setting("bundle_name", &*self.bundle_name)
            .write_raw_setting("bundle_source_name", &*self.bundle_source_name);
        serializer = match &self.bundle_secret {
            Some(secret) => {
                serializer
                    .write_raw_encrypted_setting("bundle_secret", secret.clone())
                    .await?
            }
            None => serializer.write_raw_setting("bundle_secret", ""),
        };

        for (key, value) in [
            ("plus_tokens", self.plus_tokens),
            ("plus_days", self.plus_days),
            ("plusplus_tokens", self.plusplus_tokens),
            ("plusplus_token_days", self.plusplus_token_days),
            ("plusplus_credits", self.plusplus_credits),
            ("plusplus_credit_days", self.plusplus_credit_days),
            ("plus_burst_cores", self.plus_burst_cores),
            ("plusplus_burst_cores", self.plusplus_burst_cores),
            ("ends_soon_hours", self.ends_soon_hours),
            ("gifts_per_day", self.gifts_per_day),
            ("cpu_step", self.cpu_step),
            ("cpu_price", self.cpu_price),
            ("memory_step", self.memory_step),
            ("memory_price", self.memory_price),
            ("disk_step", self.disk_step),
            ("disk_price", self.disk_price),
            ("limit_cpu", self.limit_cpu),
            ("limit_memory", self.limit_memory),
            ("limit_disk", self.limit_disk),
            ("price_floor", self.price_floor),
            ("soft_limit", self.soft_limit),
            ("soft_multiplier", self.soft_multiplier),
            ("doubling", self.doubling),
            ("store_discount", self.store_discount),
            ("claim_minutes", self.claim_minutes),
            ("link_decay_percent", self.link_decay_percent),
            ("link_floor_percent", self.link_floor_percent),
            ("linkvertise_daily_cap", self.linkvertise_daily_cap),
            ("vylo_daily_cap", self.vylo_daily_cap),
            ("vylo_min_seconds", self.vylo_min_seconds),
            ("cuty_daily_cap", self.cuty_daily_cap),
            ("cuty_min_seconds", self.cuty_min_seconds),
            ("shrinkearn_daily_cap", self.shrinkearn_daily_cap),
            ("shrinkearn_min_seconds", self.shrinkearn_min_seconds),
            ("shrinkme_daily_cap", self.shrinkme_daily_cap),
            ("shrinkme_min_seconds", self.shrinkme_min_seconds),
            ("adfocus_daily_cap", self.adfocus_daily_cap),
            ("adfocus_min_seconds", self.adfocus_min_seconds),
            ("cpx_research_daily_cap", self.cpx_research_daily_cap),
            ("token_bonus_percent", self.token_bonus_percent),
            ("starter_days", self.starter_days),
            ("starter_reward", self.starter_reward),
            ("referral_reward", self.referral_reward),
            ("referral_threshold", self.referral_threshold),
            ("referral_monthly_cap", self.referral_monthly_cap),
        ] {
            serializer = serializer.write_raw_setting(key, value.to_compact_string());
        }

        // plugged.host: tokens per link, up to 2 decimals
        for (key, value) in [
            ("linkvertise_reward", self.linkvertise_reward),
            ("vylo_reward", self.vylo_reward),
            ("cuty_reward", self.cuty_reward),
            ("shrinkearn_reward", self.shrinkearn_reward),
            ("shrinkme_reward", self.shrinkme_reward),
            ("adfocus_reward", self.adfocus_reward),
        ] {
            serializer = serializer.write_raw_setting(
                key,
                crate::earn::tokens_text(crate::earn::hundredths(value)),
            );
        }

        for (key, time) in [
            ("store_discount_starts", self.store_discount_starts),
            ("store_discount_ends", self.store_discount_ends),
            ("token_bonus_starts", self.token_bonus_starts),
            ("token_bonus_ends", self.token_bonus_ends),
        ] {
            serializer = serializer.write_raw_setting(
                key,
                time.map(|time| time.to_rfc3339().to_compact_string())
                    .unwrap_or_default(),
            );
        }

        serializer = serializer
            .write_raw_setting(
                "store_discount_name",
                self.store_discount_name.clone().unwrap_or_default(),
            )
            .write_raw_setting("store_discount_covers", self.store_discount_covers.as_str())
            .write_raw_setting(
                "store_discount_peak",
                self.store_discount_peak
                    .map(|peak| peak.format("%Y-%m-%d").to_compact_string())
                    .unwrap_or_default(),
            )
            .write_raw_setting("store_discount_look", self.store_discount_look.as_str())
            .write_raw_setting(
                "ends_soon_enabled",
                self.ends_soon_enabled.to_compact_string(),
            )
            .write_raw_setting(
                "auto_renew_enabled",
                self.auto_renew_enabled.to_compact_string(),
            )
            .write_raw_setting("gifts_enabled", self.gifts_enabled.to_compact_string())
            .write_raw_setting(
                "linkvertise_enabled",
                self.linkvertise_enabled.to_compact_string(),
            )
            .write_raw_setting(
                "linkvertise_publisher",
                self.linkvertise_publisher.clone().unwrap_or_default(),
            )
            .write_raw_setting(
                "linkvertise_whitelist",
                self.linkvertise_whitelist.clone().unwrap_or_default(),
            )
            .write_raw_setting(
                "linkvertise_link",
                self.linkvertise_link.clone().unwrap_or_default(),
            )
            .write_raw_setting("vylo_enabled", self.vylo_enabled.to_compact_string())
            .write_raw_setting("cuty_enabled", self.cuty_enabled.to_compact_string())
            .write_raw_setting(
                "shrinkearn_enabled",
                self.shrinkearn_enabled.to_compact_string(),
            )
            .write_raw_setting(
                "shrinkme_enabled",
                self.shrinkme_enabled.to_compact_string(),
            )
            .write_raw_setting("adfocus_enabled", self.adfocus_enabled.to_compact_string())
            .write_raw_setting(
                "cpx_research_enabled",
                self.cpx_research_enabled.to_compact_string(),
            )
            .write_raw_setting(
                "cpx_research_app_id",
                self.cpx_research_app_id.clone().unwrap_or_default(),
            )
            // plugged.host: the Tokens page's streak, bonus window, tasks and referrals
            .write_raw_setting("streak_enabled", self.streak_enabled.to_compact_string())
            .write_raw_setting("streak_rewards", &*self.streak_rewards)
            .write_raw_setting(
                "token_bonus_name",
                self.token_bonus_name.clone().unwrap_or_default(),
            )
            .write_raw_setting("starter_enabled", self.starter_enabled.to_compact_string())
            .write_raw_setting(
                "referrals_enabled",
                self.referrals_enabled.to_compact_string(),
            );

        for (key, secret) in [
            ("linkvertise_token", &self.linkvertise_token),
            ("vylo_api_key", &self.vylo_api_key),
            ("cuty_api_key", &self.cuty_api_key),
            ("shrinkearn_api_key", &self.shrinkearn_api_key),
            ("shrinkme_api_key", &self.shrinkme_api_key),
            ("adfocus_api_key", &self.adfocus_api_key),
            ("cpx_research_secret", &self.cpx_research_secret),
        ] {
            serializer = match secret {
                Some(secret) => {
                    serializer
                        .write_raw_encrypted_setting(key, secret.clone())
                        .await?
                }
                None => serializer.write_raw_setting(key, ""),
            };
        }

        Ok(serializer)
    }
}

pub struct AppSettingsEconomyDeserializer;

#[async_trait::async_trait]
impl SettingsDeserializeExt for AppSettingsEconomyDeserializer {
    async fn deserialize_boxed(
        &self,
        mut deserializer: SettingsDeserializer<'_>,
    ) -> Result<ExtensionSettings, anyhow::Error> {
        let defaults = AppSettingsEconomy::default();

        let mut secrets = Vec::with_capacity(7);
        for key in [
            "linkvertise_token",
            "vylo_api_key",
            "cuty_api_key",
            "shrinkearn_api_key",
            "shrinkme_api_key",
            "adfocus_api_key",
            "cpx_research_secret",
        ] {
            secrets.push(match deserializer.take_raw_setting(key) {
                Some(secret) if secret.is_empty() => None,
                Some(secret) => Some(deserializer.database.decrypt_base64(secret).await?),
                None => None,
            });
        }
        let cpx_research_secret = secrets.pop().flatten();
        let adfocus_api_key = secrets.pop().flatten();
        let shrinkme_api_key = secrets.pop().flatten();
        let shrinkearn_api_key = secrets.pop().flatten();
        let cuty_api_key = secrets.pop().flatten();
        let vylo_api_key = secrets.pop().flatten();
        let linkvertise_token = secrets.pop().flatten();
        // plugged.host: the membership bundle's secret (shared/src/membership_bundle.rs)
        let bundle_secret = match deserializer.take_raw_setting("bundle_secret") {
            Some(secret) if secret.is_empty() => None,
            Some(secret) => Some(deserializer.database.decrypt_base64(secret).await?),
            None => None,
        };

        macro_rules! read {
            ($field:ident) => {
                deserializer
                    .take_raw_setting(stringify!($field))
                    .and_then(|s| s.parse().ok())
                    .unwrap_or(defaults.$field)
            };
        }
        macro_rules! flag {
            ($field:ident) => {
                deserializer
                    .take_raw_setting(stringify!($field))
                    .map(|s| s == "true")
                    .unwrap_or(defaults.$field)
            };
        }
        macro_rules! text {
            ($field:ident) => {
                deserializer
                    .take_raw_setting(stringify!($field))
                    .and_then(|s| s.into_optional())
            };
        }
        macro_rules! time {
            ($field:ident) => {
                deserializer
                    .take_raw_setting(stringify!($field))
                    .and_then(|s| chrono::DateTime::parse_from_rfc3339(&s).ok())
                    .map(|time| time.with_timezone(&chrono::Utc))
            };
        }

        let badges = deserializer
            .take_raw_setting("badges")
            .and_then(|raw| serde_json::from_str::<Vec<crate::badges::BadgeConfig>>(&raw).ok())
            .map(crate::badges::normalize_badges)
            .unwrap_or_else(crate::badges::default_badges);

        Ok(Box::new(AppSettingsEconomy {
            credits_enabled: flag!(credits_enabled),
            starting_credits: read!(starting_credits),
            tokens_enabled: flag!(tokens_enabled),
            daily_tokens: read!(daily_tokens),
            panel_access_enabled: flag!(panel_access_enabled),
            panel_access_tokens: read!(panel_access_tokens),
            panel_access_days: read!(panel_access_days),
            badges_enabled: flag!(badges_enabled),
            badge_tokens: read!(badge_tokens),
            badges,
            membership_enabled: flag!(membership_enabled),
            plus_name: text!(plus_name).unwrap_or(defaults.plus_name),
            plusplus_name: text!(plusplus_name).unwrap_or(defaults.plusplus_name),
            plus_tokens: read!(plus_tokens),
            plus_days: read!(plus_days),
            plusplus_tokens: read!(plusplus_tokens),
            plusplus_token_days: read!(plusplus_token_days),
            plusplus_credits: read!(plusplus_credits),
            plusplus_credit_days: read!(plusplus_credit_days),
            bundle_enabled: flag!(bundle_enabled),
            bundle_url: text!(bundle_url).unwrap_or(defaults.bundle_url),
            bundle_name: text!(bundle_name).unwrap_or(defaults.bundle_name),
            bundle_source_name: text!(bundle_source_name).unwrap_or(defaults.bundle_source_name),
            bundle_secret: bundle_secret.and_then(|s| s.into_optional()),
            plus_burst_cores: read!(plus_burst_cores),
            plusplus_burst_cores: read!(plusplus_burst_cores),
            ends_soon_enabled: flag!(ends_soon_enabled),
            ends_soon_hours: read!(ends_soon_hours),
            auto_renew_enabled: flag!(auto_renew_enabled),
            gifts_enabled: flag!(gifts_enabled),
            gifts_per_day: read!(gifts_per_day),
            cpu_step: read!(cpu_step),
            cpu_price: read!(cpu_price),
            memory_step: read!(memory_step),
            memory_price: read!(memory_price),
            disk_step: read!(disk_step),
            disk_price: read!(disk_price),
            limit_cpu: read!(limit_cpu),
            limit_memory: read!(limit_memory),
            limit_disk: read!(limit_disk),
            price_floor: read!(price_floor),
            soft_limit: read!(soft_limit),
            soft_multiplier: read!(soft_multiplier),
            doubling: read!(doubling),
            store_discount: read!(store_discount),
            store_discount_starts: time!(store_discount_starts),
            store_discount_ends: time!(store_discount_ends),
            store_discount_name: text!(store_discount_name),
            store_discount_covers: deserializer
                .take_raw_setting("store_discount_covers")
                .and_then(|s| DiscountCovers::parse(&s))
                .unwrap_or(defaults.store_discount_covers),
            store_discount_peak: deserializer
                .take_raw_setting("store_discount_peak")
                .and_then(|s| chrono::NaiveDate::parse_from_str(&s, "%Y-%m-%d").ok()),
            store_discount_look: deserializer
                .take_raw_setting("store_discount_look")
                .and_then(|s| DiscountLook::parse(&s))
                .unwrap_or(defaults.store_discount_look),
            claim_minutes: read!(claim_minutes),
            link_decay_percent: read!(link_decay_percent),
            link_floor_percent: read!(link_floor_percent),
            linkvertise_enabled: flag!(linkvertise_enabled),
            linkvertise_publisher: text!(linkvertise_publisher),
            linkvertise_whitelist: text!(linkvertise_whitelist),
            linkvertise_link: text!(linkvertise_link),
            linkvertise_token: linkvertise_token.and_then(|s| s.into_optional()),
            linkvertise_reward: read!(linkvertise_reward),
            linkvertise_daily_cap: read!(linkvertise_daily_cap),
            vylo_enabled: flag!(vylo_enabled),
            vylo_api_key: vylo_api_key.and_then(|s| s.into_optional()),
            vylo_reward: read!(vylo_reward),
            vylo_daily_cap: read!(vylo_daily_cap),
            vylo_min_seconds: read!(vylo_min_seconds),
            cuty_enabled: flag!(cuty_enabled),
            cuty_api_key: cuty_api_key.and_then(|s| s.into_optional()),
            cuty_reward: read!(cuty_reward),
            cuty_daily_cap: read!(cuty_daily_cap),
            cuty_min_seconds: read!(cuty_min_seconds),
            shrinkearn_enabled: flag!(shrinkearn_enabled),
            shrinkearn_api_key: shrinkearn_api_key.and_then(|s| s.into_optional()),
            shrinkearn_reward: read!(shrinkearn_reward),
            shrinkearn_daily_cap: read!(shrinkearn_daily_cap),
            shrinkearn_min_seconds: read!(shrinkearn_min_seconds),
            shrinkme_enabled: flag!(shrinkme_enabled),
            shrinkme_api_key: shrinkme_api_key.and_then(|s| s.into_optional()),
            shrinkme_reward: read!(shrinkme_reward),
            shrinkme_daily_cap: read!(shrinkme_daily_cap),
            shrinkme_min_seconds: read!(shrinkme_min_seconds),
            adfocus_enabled: flag!(adfocus_enabled),
            adfocus_api_key: adfocus_api_key.and_then(|s| s.into_optional()),
            adfocus_reward: read!(adfocus_reward),
            adfocus_daily_cap: read!(adfocus_daily_cap),
            adfocus_min_seconds: read!(adfocus_min_seconds),
            cpx_research_enabled: flag!(cpx_research_enabled),
            cpx_research_app_id: text!(cpx_research_app_id),
            cpx_research_secret: cpx_research_secret.and_then(|s| s.into_optional()),
            cpx_research_daily_cap: read!(cpx_research_daily_cap),
            streak_enabled: flag!(streak_enabled),
            streak_rewards: text!(streak_rewards)
                .filter(|rewards| crate::streak::parse_rewards(rewards).is_some())
                .unwrap_or(defaults.streak_rewards),
            token_bonus_percent: read!(token_bonus_percent),
            token_bonus_name: text!(token_bonus_name),
            token_bonus_starts: time!(token_bonus_starts),
            token_bonus_ends: time!(token_bonus_ends),
            starter_enabled: flag!(starter_enabled),
            starter_days: read!(starter_days),
            starter_reward: read!(starter_reward),
            referrals_enabled: flag!(referrals_enabled),
            referral_reward: read!(referral_reward),
            referral_threshold: read!(referral_threshold),
            referral_monthly_cap: read!(referral_monthly_cap),
        }))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn at(hours: i64) -> chrono::DateTime<chrono::Utc> {
        chrono::DateTime::from_timestamp(1_800_000_000 + hours * 3600, 0).unwrap()
    }

    #[test]
    fn the_discount_runs_only_inside_its_window() {
        let mut economy = AppSettingsEconomy {
            store_discount: 25,
            ..Default::default()
        };
        assert_eq!(economy.store_discount_at(at(0)), 25);

        economy.store_discount_starts = Some(at(10));
        economy.store_discount_ends = Some(at(20));
        assert_eq!(economy.store_discount_at(at(9)), 0);
        assert_eq!(economy.store_discount_at(at(10)), 25);
        assert_eq!(economy.store_discount_at(at(19)), 25);
        assert_eq!(economy.store_discount_at(at(20)), 0);

        economy.store_discount = 0;
        assert_eq!(economy.store_discount_at(at(15)), 0);
    }

    #[test]
    fn the_sale_covers_what_it_is_set_to() {
        let mut economy = AppSettingsEconomy {
            store_discount: 20,
            ..Default::default()
        };
        // today's sales cover the store only
        assert_eq!(economy.store_discount_at(at(0)), 20);
        assert_eq!(economy.membership_discount_at(at(0)), 0);

        economy.store_discount_covers = DiscountCovers::Memberships;
        assert_eq!(economy.store_discount_at(at(0)), 0);
        assert_eq!(economy.membership_discount_at(at(0)), 20);

        economy.store_discount_covers = DiscountCovers::Both;
        economy.store_discount_ends = Some(at(5));
        assert_eq!(economy.store_discount_at(at(0)), 20);
        assert_eq!(economy.membership_discount_at(at(0)), 20);
        assert_eq!(economy.membership_discount_at(at(5)), 0);

        assert_eq!(DiscountCovers::parse("both"), Some(DiscountCovers::Both));
        assert_eq!(DiscountCovers::parse("everything"), None);
    }

    fn utc(day: &str, time: &str) -> chrono::DateTime<chrono::Utc> {
        chrono::DateTime::parse_from_rfc3339(&format!("{day}T{time}Z"))
            .unwrap()
            .with_timezone(&chrono::Utc)
    }

    fn date(day: &str) -> chrono::NaiveDate {
        chrono::NaiveDate::parse_from_str(day, "%Y-%m-%d").unwrap()
    }

    /// The holiday sale: 10 Dec to 8 Jan, 45 % on 25 Dec.
    fn holiday_sale() -> AppSettingsEconomy {
        AppSettingsEconomy {
            store_discount: 45,
            store_discount_starts: Some(utc("2026-12-10", "00:00:00")),
            store_discount_ends: Some(utc("2027-01-09", "00:00:00")),
            store_discount_peak: Some(date("2026-12-25")),
            store_discount_covers: DiscountCovers::Both,
            ..Default::default()
        }
    }

    #[test]
    fn a_sliding_sale_climbs_to_its_peak_and_falls_after() {
        let economy = holiday_sale();
        for (day, percent) in [
            ("2026-12-09", 0),
            ("2026-12-10", 3),
            ("2026-12-11", 6),
            ("2026-12-12", 8),
            ("2026-12-18", 25),
            ("2026-12-24", 42),
            ("2026-12-25", 45),
            ("2026-12-26", 42),
            ("2027-01-01", 24),
            ("2027-01-08", 3),
            ("2027-01-09", 0),
            ("2027-06-01", 0),
        ] {
            assert_eq!(economy.shaped_percent_on(date(day)), percent, "{day}");
            // the whole UTC day, from 00:00 to the last second
            assert_eq!(economy.store_discount_at(utc(day, "00:00:00")), percent);
            assert_eq!(
                economy.membership_discount_at(utc(day, "23:59:59")),
                percent
            );
        }
        assert_eq!(economy.store_discount_at(utc("2026-12-09", "23:59:59")), 0);
    }

    #[test]
    fn a_sliding_sale_rounds_half_up() {
        // 10 % over 4 days up: 2.5, 5, 7.5, 10; 3 days down: 6.67, 3.33
        let economy = AppSettingsEconomy {
            store_discount: 10,
            store_discount_starts: Some(utc("2026-12-01", "00:00:00")),
            store_discount_ends: Some(utc("2026-12-07", "00:00:00")),
            store_discount_peak: Some(date("2026-12-04")),
            ..Default::default()
        };
        let percents: Vec<i64> = economy
            .discount_days()
            .into_iter()
            .map(|(_, percent)| percent)
            .collect();
        assert_eq!(percents, vec![3, 5, 8, 10, 7, 3]);
    }

    #[test]
    fn a_sliding_sale_keeps_to_the_times_of_its_window() {
        let mut economy = holiday_sale();
        economy.store_discount_starts = Some(utc("2026-12-10", "12:00:00"));
        economy.store_discount_ends = Some(utc("2027-01-08", "18:00:00"));

        // the start's and the end's days count whole in the curve, the times still cut
        assert_eq!(economy.store_discount_at(utc("2026-12-10", "11:59:59")), 0);
        assert_eq!(economy.store_discount_at(utc("2026-12-10", "12:00:00")), 3);
        // e is 8 Jan now: 45 × 1 / 14 on 7 Jan
        assert_eq!(economy.store_discount_at(utc("2027-01-07", "12:00:00")), 3);
        assert_eq!(economy.store_discount_at(utc("2027-01-08", "12:00:00")), 0);
        assert_eq!(
            economy.discount_days().last(),
            Some(&(date("2027-01-07"), 3))
        );
    }

    #[test]
    fn a_peak_needs_a_start_and_an_end_around_it() {
        let mut economy = holiday_sale();
        economy.store_discount_ends = None;
        assert_eq!(economy.store_discount_at(utc("2026-12-25", "08:00:00")), 0);
        assert!(economy.discount_days().is_empty());

        let payload =
            |value: serde_json::Value| -> PayloadEconomy { serde_json::from_value(value).unwrap() };
        let mut economy = AppSettingsEconomy {
            store_discount: 45,
            ..Default::default()
        };
        assert!(
            payload(serde_json::json!({ "store_discount_peak": "2026-12-25" }))
                .apply(&mut economy)
                .is_err()
        );
        for (starts, peak, ends, ok) in [
            (
                "2026-12-10T00:00:00Z",
                "2026-12-25",
                "2027-01-09T00:00:00Z",
                true,
            ),
            (
                "2026-12-25T12:00:00Z",
                "2026-12-25",
                "2027-01-09T00:00:00Z",
                true,
            ),
            (
                "2026-12-26T00:00:00Z",
                "2026-12-25",
                "2027-01-09T00:00:00Z",
                false,
            ),
            (
                "2026-12-10T00:00:00Z",
                "2026-12-25",
                "2026-12-25T23:00:00Z",
                false,
            ),
            (
                "2026-12-10T00:00:00Z",
                "2026-12-25",
                "2026-12-26T00:00:00Z",
                true,
            ),
        ] {
            let mut economy = AppSettingsEconomy::default();
            let applied = payload(serde_json::json!({
                "store_discount_starts": starts,
                "store_discount_ends": ends,
                "store_discount_peak": peak,
            }))
            .apply(&mut economy);
            assert_eq!(applied.is_ok(), ok, "{starts} {peak} {ends}");
        }
    }

    #[test]
    fn a_sale_without_a_peak_is_flat() {
        let mut economy = holiday_sale();
        economy.store_discount_peak = None;
        assert_eq!(economy.store_discount_at(utc("2026-12-10", "08:00:00")), 45);
        assert_eq!(economy.store_discount_at(utc("2027-01-08", "23:00:00")), 45);
        assert_eq!(economy.store_discount_at(utc("2027-01-09", "00:00:00")), 0);
        assert!(economy.discount_days().is_empty());
    }

    #[test]
    fn the_series_holds_every_day_above_zero() {
        let economy = holiday_sale();
        let days = economy.discount_days();

        // 10 Dec to 8 Jan: 15 days up, the peak, 14 days down
        assert_eq!(days.len(), 30);
        assert_eq!(days.first(), Some(&(date("2026-12-10"), 3)));
        assert_eq!(days[15], (date("2026-12-25"), 45));
        assert_eq!(days.last(), Some(&(date("2027-01-08"), 3)));
        assert!(days.iter().all(|(_, percent)| *percent > 0));
    }

    #[test]
    fn the_next_day_starts_at_midnight_utc() {
        assert_eq!(
            next_utc_day(utc("2026-12-31", "23:59:59")),
            utc("2027-01-01", "00:00:00")
        );
        assert_eq!(
            next_utc_day(utc("2026-12-10", "00:00:00")),
            utc("2026-12-11", "00:00:00")
        );
    }

    #[test]
    fn the_peak_and_look_are_stored_and_read_back() {
        let payload: PayloadEconomy = serde_json::from_value(serde_json::json!({
            "store_discount_starts": "2026-12-10T00:00:00Z",
            "store_discount_ends": "2027-01-09T00:00:00Z",
            "store_discount_peak": "2026-12-25",
            "store_discount_look": "holiday",
        }))
        .unwrap();
        let mut economy = AppSettingsEconomy::default();
        payload.apply(&mut economy).unwrap();
        assert_eq!(economy.store_discount_peak, Some(date("2026-12-25")));
        assert_eq!(economy.store_discount_look, DiscountLook::Holiday);

        let clear: PayloadEconomy =
            serde_json::from_value(serde_json::json!({ "store_discount_peak": null })).unwrap();
        clear.apply(&mut economy).unwrap();
        assert_eq!(economy.store_discount_peak, None);
        assert_eq!(DiscountLook::parse("holiday"), Some(DiscountLook::Holiday));
        assert_eq!(DiscountLook::parse("snow"), None);
    }

    #[test]
    fn a_window_must_end_after_it_starts() {
        let payload = |starts: i64, ends: i64| PayloadEconomy {
            store_discount_starts: Some(Some(at(starts))),
            store_discount_ends: Some(Some(at(ends))),
            ..serde_json::from_value(serde_json::json!({})).unwrap()
        };
        let mut economy = AppSettingsEconomy::default();

        assert!(payload(20, 10).apply(&mut economy).is_err());
        assert!(payload(10, 10).apply(&mut economy).is_err());
        assert!(payload(10, 20).apply(&mut economy).is_ok());
        assert_eq!(economy.store_discount_ends, Some(at(20)));
    }

    #[test]
    fn the_cpx_research_app_id_is_a_number_and_its_secret_is_kept() {
        let payload =
            |value: serde_json::Value| -> PayloadEconomy { serde_json::from_value(value).unwrap() };
        let mut economy = AppSettingsEconomy::default();
        assert_eq!(economy.cpx_research_daily_cap, 1);

        assert!(
            payload(serde_json::json!({ "cpx_research_app_id": "12a" }))
                .apply(&mut economy)
                .is_err()
        );
        assert!(
            payload(serde_json::json!({
                "cpx_research_app_id": " 12345 ",
                "cpx_research_secret": "<secret>",
            }))
            .apply(&mut economy)
            .is_ok()
        );
        assert_eq!(economy.cpx_research_app_id.as_deref(), Some("12345"));
        assert_eq!(economy.cpx_research_secret.as_deref(), Some("<secret>"));

        // sent empty, as the form does, the stored secret stays; null removes it
        payload(serde_json::json!({ "cpx_research_secret": "" }))
            .apply(&mut economy)
            .unwrap();
        assert_eq!(economy.cpx_research_secret.as_deref(), Some("<secret>"));
        payload(serde_json::json!({ "cpx_research_secret": null }))
            .apply(&mut economy)
            .unwrap();
        assert_eq!(economy.cpx_research_secret, None);
    }

    #[test]
    fn the_membership_bundle_needs_an_https_url_and_a_long_secret() {
        let payload =
            |value: serde_json::Value| -> PayloadEconomy { serde_json::from_value(value).unwrap() };
        let mut economy = AppSettingsEconomy::default();
        assert!(!economy.bundle_enabled);

        assert!(
            payload(serde_json::json!({ "bundle_enabled": true }))
                .apply(&mut economy)
                .is_err()
        );
        assert!(
            payload(serde_json::json!({ "bundle_url": "http://panel.example.com" }))
                .apply(&mut AppSettingsEconomy::default())
                .is_err()
        );

        let mut economy = AppSettingsEconomy::default();
        payload(serde_json::json!({
            "bundle_enabled": true,
            "bundle_url": " https://panel.example.com/ ",
            "bundle_secret": "s".repeat(32),
        }))
        .apply(&mut economy)
        .unwrap();
        assert_eq!(economy.bundle_url, "https://panel.example.com");
        assert_eq!(
            economy.bundle_secret.as_deref(),
            Some("s".repeat(32).as_str())
        );

        // the form sends the stored secret back empty: it stays
        payload(serde_json::json!({ "bundle_secret": "" }))
            .apply(&mut economy)
            .unwrap();
        assert!(economy.bundle_secret.is_some());
    }

    #[test]
    fn the_token_bonus_runs_only_inside_its_window() {
        let mut economy = AppSettingsEconomy {
            token_bonus_percent: 100,
            ..Default::default()
        };
        assert_eq!(economy.token_bonus_at(at(0)), 100);

        economy.token_bonus_starts = Some(at(10));
        economy.token_bonus_ends = Some(at(20));
        assert_eq!(economy.token_bonus_at(at(9)), 0);
        assert_eq!(economy.token_bonus_at(at(10)), 100);
        assert_eq!(economy.token_bonus_at(at(20)), 0);

        economy.tokens_enabled = false;
        assert_eq!(economy.token_bonus_at(at(15)), 0);

        let payload =
            |value: serde_json::Value| -> PayloadEconomy { serde_json::from_value(value).unwrap() };
        assert!(
            payload(serde_json::json!({ "streak_rewards": "0.25, 1, x" }))
                .apply(&mut economy)
                .is_err()
        );
        payload(serde_json::json!({ "streak_rewards": " 0.5 ,1, 1.5 " }))
            .apply(&mut economy)
            .unwrap();
        assert_eq!(economy.streak_rewards, "0.5,1,1.5");
    }
}
