//! plugged.host: players creating their own servers (docs/features/create-server.md).
//!
//! The create page asks [`options`] what it may offer (the games of the games settings, the public
//! locations, the plans, the account's allowance; with a size, which locations have room for it)
//! and sends the choice (a plan, or its own CPU, memory and disk) to [`create`], which checks it
//! against the same rules and then goes the native way: the most eligible node of the location
//! (`Node::by_location_uuids_most_eligible`, which skips paused nodes and ranks by load), the
//! allocations its egg configuration deploys (`NodeAllocation::get_from_deployment`), else ports
//! inside the deployment port ranges, made when missing (`allocations::deploy`, two in a row for a
//! game with a second port), and `Server::create`. An account creates one server at a time.

use crate::{
    allowance::{Allowance, Refusal, Resources},
    models::{
        ByUuid, CreatableModel,
        egg_configuration::{EggConfiguration, EggConfigurationTarget},
        location::Location,
        nest_egg::NestEgg,
        nest_egg_variable::NestEggVariable,
        node::Node,
        node_allocation::NodeAllocation,
        plan::Plan,
        server::{AdminApiServerLimits, ApiServerFeatureLimits, CreateServerOptions, Server},
        user::User,
    },
    settings::games::Game,
};
use serde::Serialize;
use sqlx::Row;
use std::collections::HashMap;
use utoipa::ToSchema;

/// The egg feature that makes players accept a EULA (Minecraft's).
pub const EULA_FEATURE: &str = "eula";
/// How long an accepted EULA waits for the install to finish.
const EULA_MARKER_SECONDS: u64 = 7 * 24 * 60 * 60;
/// The node role that takes players' servers.
pub const GAME_ROLE: &str = "game";
/// An admin deploy's defaults: suspended servers count half, some randomness among equals.
pub const SUSPENSION_PENALTY: f64 = 0.5;
pub const RANDOMNESS: f64 = 0.5;
/// The longest server name a player may give (the Pelican panel's).
pub const NAME_MAX: usize = 191;
/// Creates tried again when a picked port was claimed by someone else in the meantime.
const CLAIM_ATTEMPTS: usize = 3;

#[derive(ToSchema, Serialize)]
pub struct ApiGameVariant {
    pub value: compact_str::CompactString,
    pub label: compact_str::CompactString,
    pub description: Option<compact_str::CompactString>,
}

#[derive(ToSchema, Serialize)]
pub struct ApiGame {
    pub egg_uuid: uuid::Uuid,
    pub name: compact_str::CompactString,
    pub description: Option<compact_str::CompactString>,
    /// The picture on the game's card (the games settings' icon).
    pub icon: Option<compact_str::CompactString>,
    /// The player has to accept the game's EULA.
    pub eula: bool,
    /// The server's setup asks for its software (Minecraft's, docs/features/minecraft.md#setup),
    /// so the create page does not; the first variant is used until then.
    pub setup: bool,
    /// plugged.host: whether this game can run on Atlas (TCP-only; UDP games are Core/Edge only).
    pub supports_udp: bool,
    pub variants: Vec<ApiGameVariant>,
}

#[derive(ToSchema, Serialize)]
pub struct ApiCreateLocation {
    pub uuid: uuid::Uuid,
    pub name: compact_str::CompactString,
    pub description: Option<compact_str::CompactString>,
    pub flag: Option<compact_str::CompactString>,
    pub tier: Option<compact_str::CompactString>,
    /// plugged.host: Core, Edge, or Atlas marketing tier.
    pub platform: crate::platform::Platform,
    /// plugged.host: platform capabilities (UDP, max ports, subdomain required, always-on, free 1st subdomain).
    pub capabilities: crate::platform::PlatformCapabilities,
    /// plugged.host: true when creating on this location may auto-provision a fresh Edge node.
    pub on_demand: bool,
    /// The player may use the location's tier.
    pub unlocked: bool,
    /// A node there takes new servers now; asked with a size, one with room for it.
    pub available: bool,
    /// No node there takes new servers at all (paused, in maintenance, closed to deployments).
    pub full: bool,
    /// The fastest answer of its nodes to the panel, in milliseconds.
    pub latency: Option<i32>,
    /// plugged.host: addresses a browser times for the visitor's own ping (a few of its nodes'
    /// Wings, at the root, https only). `latency` is the panel's distance, not the user's: from
    /// Paris, Thailand read 763 ms to everyone.
    pub probes: Vec<compact_str::CompactString>,
}

#[derive(ToSchema, Serialize)]
pub struct ApiCreatePlan {
    pub uuid: uuid::Uuid,
    pub name: compact_str::CompactString,
    pub description: Option<compact_str::CompactString>,
    pub cpu: i32,
    pub memory: i64,
    pub disk: i64,
    /// It fits in what is left of the allowance.
    pub available: bool,
}

#[derive(ToSchema, Serialize)]
pub struct ApiCreateOptions {
    pub enabled: bool,
    pub allowance: Allowance,
    pub games: Vec<ApiGame>,
    pub locations: Vec<ApiCreateLocation>,
    pub plans: Vec<ApiCreatePlan>,
    /// plugged.host: whether paid plans with CPU threads and memory of their own are offered
    /// (their page, docs/features/dedicated.md).
    pub dedicated_offered: bool,
    /// The account's standing when it keeps the player from creating servers
    /// (docs/features/standing.md); asked without a size only.
    pub standing: Option<crate::standing::Standing>,
    /// The central service's Discord gate when it keeps the player from creating a free server
    /// (docs/features/anti-alt.md); asked without a size only, `None` without noprofit.space.
    pub discord_gate: Option<crate::anti_alt::DiscordGate>,
    /// plugged.host: whether On Demand (Atlas) locations are currently enabled and configured.
    pub atlas_enabled: bool,
    /// plugged.host: domains players may pick for the mandatory free first subdomain on Atlas.
    pub atlas_domains: Vec<ApiAtlasDomain>,
}

#[derive(ToSchema, Serialize)]
pub struct ApiAtlasDomain {
    pub uuid: uuid::Uuid,
    pub name: compact_str::CompactString,
}

/// What a player picked on the create page.
pub struct CreateRequest {
    pub name: compact_str::CompactString,
    pub egg_uuid: uuid::Uuid,
    pub location_uuid: uuid::Uuid,
    /// A plan's size; without one, `size`.
    pub plan_uuid: Option<uuid::Uuid>,
    /// CPU, memory and disk of the player's own choosing, each at least 1.
    pub size: Option<Resources>,
    pub variant: Option<compact_str::CompactString>,
    pub eula: bool,
    /// plugged.host: required on Atlas (first subdomain on Atlas is free).
    pub subdomain: Option<compact_str::CompactString>,
    pub subdomain_domain_uuid: Option<uuid::Uuid>,
}

impl CreateRequest {
    pub fn to_json(&self) -> serde_json::Value {
        serde_json::json!({
            "name": self.name,
            "egg_uuid": self.egg_uuid,
            "location_uuid": self.location_uuid,
            "plan_uuid": self.plan_uuid,
            "cpu": self.size.map(|s| s.cpu),
            "memory": self.size.map(|s| s.memory),
            "disk": self.size.map(|s| s.disk),
            "variant": self.variant,
            "eula": self.eula,
            "subdomain": self.subdomain,
            "subdomain_domain_uuid": self.subdomain_domain_uuid,
        })
    }

    pub fn from_json(value: &serde_json::Value) -> Result<Self, anyhow::Error> {
        let size = match (
            value.get("cpu").and_then(|v| v.as_i64()),
            value.get("memory").and_then(|v| v.as_i64()),
            value.get("disk").and_then(|v| v.as_i64()),
        ) {
            (Some(cpu), Some(memory), Some(disk)) => Some(Resources::new(cpu, memory, disk)),
            _ => None,
        };
        Ok(Self {
            name: value
                .get("name")
                .and_then(|v| v.as_str())
                .ok_or_else(|| anyhow::anyhow!("missing server name"))?
                .into(),
            egg_uuid: uuid::Uuid::parse_str(
                value
                    .get("egg_uuid")
                    .and_then(|v| v.as_str())
                    .ok_or_else(|| anyhow::anyhow!("missing egg_uuid"))?,
            )?,
            location_uuid: uuid::Uuid::parse_str(
                value
                    .get("location_uuid")
                    .and_then(|v| v.as_str())
                    .ok_or_else(|| anyhow::anyhow!("missing location_uuid"))?,
            )?,
            plan_uuid: value
                .get("plan_uuid")
                .and_then(|v| v.as_str())
                .and_then(|s| uuid::Uuid::parse_str(s).ok()),
            size,
            variant: value
                .get("variant")
                .and_then(|v| v.as_str())
                .map(Into::into),
            eula: value.get("eula").and_then(|v| v.as_bool()).unwrap_or(false),
            subdomain: value
                .get("subdomain")
                .and_then(|v| v.as_str())
                .map(Into::into),
            subdomain_domain_uuid: value
                .get("subdomain_domain_uuid")
                .and_then(|v| v.as_str())
                .and_then(|s| uuid::Uuid::parse_str(s).ok()),
        })
    }
}

/// Result of a player create request: immediate server, or `Pending` when a cold Edge location
/// is provisioning a fresh node (client receives `202 Accepted` and polls progress).
pub enum CreateOutcome {
    Created(Server),
    Pending {
        pending_uuid: uuid::Uuid,
        job_uuid: uuid::Uuid,
        step: compact_str::CompactString,
    },
}

#[derive(Debug)]
pub enum CreateError {
    Disabled,
    AccountBlocked,
    Busy,
    InvalidName,
    InvalidSize,
    UnknownGame,
    EulaRequired,
    UnknownVariant,
    UnknownLocation,
    LocationLocked,
    UnknownPlan,
    /// The account's standing keeps it from creating for now (docs/features/standing.md).
    Standing(crate::standing::Standing),
    /// The central service's Discord gate keeps it from creating a free server
    /// (docs/features/anti-alt.md).
    DiscordGate(crate::anti_alt::DiscordGate),
    Allowance(Refusal),
    /// No node can take it; the reason is the deployment blocker's or the allocation error.
    NoNode(String),
    /// plugged.host: Atlas validation error (UDP unsupported, subdomain missing/invalid, etc.).
    AtlasRule(String),
    Other(anyhow::Error),
}

impl CreateError {
    pub fn message(&self) -> String {
        match self {
            Self::Disabled => "creating servers is turned off".into(),
            Self::AccountBlocked => "your account cannot create servers".into(),
            Self::Busy => "another server of yours is being created, try again in a moment".into(),
            Self::InvalidName => format!("the name is required (max {NAME_MAX} characters)"),
            Self::InvalidSize => "pick a plan, or cpu, memory and disk of at least 1".into(),
            Self::UnknownGame => "this game is not offered".into(),
            Self::EulaRequired => "you have to accept the game's EULA".into(),
            Self::UnknownVariant => "this software is not offered for the game".into(),
            Self::UnknownLocation => "this location is not offered".into(),
            Self::LocationLocked => "your plan does not include this location".into(),
            Self::UnknownPlan => "this plan is not offered".into(),
            Self::Standing(standing) => standing.refusal(),
            Self::DiscordGate(gate) => gate.refusal(),
            Self::Allowance(refusal) => refusal.message().into(),
            Self::NoNode(reason) => format!("no node can take the server right now: {reason}"),
            Self::AtlasRule(reason) => reason.clone(),
            Self::Other(err) => format!("{err:#}"),
        }
    }

    /// The HTTP status a route answers with.
    pub fn status(&self) -> u16 {
        match self {
            Self::Disabled
            | Self::AccountBlocked
            | Self::LocationLocked
            | Self::Standing(_)
            | Self::DiscordGate(_) => 403,
            Self::Busy => 429,
            Self::Allowance(_) | Self::NoNode(_) => 409,
            Self::Other(_) => 500,
            _ => 400,
        }
    }
}

impl From<anyhow::Error> for CreateError {
    fn from(err: anyhow::Error) -> Self {
        Self::Other(err)
    }
}

impl From<crate::database::DatabaseError> for CreateError {
    fn from(err: crate::database::DatabaseError) -> Self {
        Self::Other(err.into())
    }
}

impl From<sqlx::Error> for CreateError {
    fn from(err: sqlx::Error) -> Self {
        Self::Other(err.into())
    }
}

impl From<serde_json::Error> for CreateError {
    fn from(err: serde_json::Error) -> Self {
        Self::Other(err.into())
    }
}

/// Whether a player may use a location of `tier`. Every player may use the ones without; `plus`
/// comes with Plus, `premium` with PlusPlus (shared/src/economy.rs).
pub async fn tier_unlocked(
    state: &crate::State,
    user: &User,
    tier: Option<&str>,
) -> Result<bool, anyhow::Error> {
    if tier.is_none_or(str::is_empty) {
        return Ok(true);
    }

    Ok(crate::economy::membership(&state.database, user.uuid)
        .await?
        .unlocks(tier, chrono::Utc::now().naive_utc()))
}

/// What the create page offers this player; with `size`, a location is available when a node
/// there has room for a server that big.
pub async fn options(
    state: &crate::State,
    user: &User,
    size: Option<Resources>,
) -> Result<ApiCreateOptions, anyhow::Error> {
    let (enabled, catalog, sort_by_popularity) = {
        let settings = state.settings.get().await?;
        (
            settings.games.create_enabled,
            settings.games.catalog.clone(),
            settings.games.sort_by_popularity,
        )
    };

    let allowance = crate::allowance::for_user(state, user.uuid).await?;

    let mut games = Vec::with_capacity(catalog.len());
    for game in &catalog {
        let Some(egg) = NestEgg::by_uuid_optional_cached(&state.database, game.egg_uuid).await?
        else {
            continue;
        };

        games.push(ApiGame {
            egg_uuid: egg.uuid,
            name: game.name.clone().unwrap_or_else(|| egg.name.clone()),
            description: game.description.clone().or_else(|| egg.description.clone()),
            icon: game.icon.clone(),
            eula: egg.features.iter().any(|feature| feature == EULA_FEATURE),
            setup: crate::minecraft::is_minecraft(&egg),
            supports_udp: crate::atlas::egg_requires_udp(&egg),
            variants: game
                .variants
                .iter()
                .map(|variant| ApiGameVariant {
                    value: variant.value.clone(),
                    label: variant.label.clone(),
                    description: variant.description.clone(),
                })
                .collect(),
        });
    }

    // the page reads the games from its first ask, without a size
    if sort_by_popularity && size.is_none() {
        let counts = servers_per_egg(state).await?;
        by_popularity(&mut games, &counts);
    }

    let locations = locations_for(state, user, size).await?;

    // the page asks again with each size for the locations only: one standing check per page
    let (standing, discord_gate) = match size {
        Some(_) => (None, None),
        None => tokio::join!(
            crate::standing::create_refusal(state, user),
            crate::anti_alt::create_refusal(state, user),
        ),
    };

    let plans = Plan::all_public(&state.database)
        .await?
        .into_iter()
        .map(|plan| ApiCreatePlan {
            available: allowance
                .check_new(Resources::new(plan.cpu as i64, plan.memory, plan.disk))
                .is_ok(),
            uuid: plan.uuid,
            name: plan.name,
            description: plan.description,
            cpu: plan.cpu,
            memory: plan.memory,
            disk: plan.disk,
        })
        .collect();

    let atlas_enabled = state
        .settings
        .get_as(|s| s.atlas.active())
        .await
        .unwrap_or(false);
    let atlas_domains = if atlas_enabled {
        atlas_domains(state).await.unwrap_or_default()
    } else {
        Vec::new()
    };

    Ok(ApiCreateOptions {
        enabled,
        allowance,
        games,
        locations,
        plans,
        dedicated_offered: crate::dedicated::offered(state).await,
        standing,
        discord_gate,
        atlas_enabled,
        atlas_domains,
    })
}

async fn atlas_domains(state: &crate::State) -> Result<Vec<ApiAtlasDomain>, anyhow::Error> {
    let allowed = state
        .settings
        .get_as(|s| s.atlas.subdomain_domain_uuids.clone())
        .await?;
    let rows = if allowed.is_empty() {
        sqlx::query("SELECT uuid, name FROM domains WHERE zone_id IS NOT NULL AND allow_subdomains ORDER BY name")
            .fetch_all(state.database.read())
            .await?
    } else {
        sqlx::query(
            "SELECT uuid, name FROM domains WHERE zone_id IS NOT NULL AND allow_subdomains AND uuid = ANY($1) ORDER BY name",
        )
        .bind(&allowed)
        .fetch_all(state.database.read())
        .await?
    };

    Ok(rows
        .into_iter()
        .filter_map(|r| {
            Some(ApiAtlasDomain {
                uuid: r.try_get("uuid").ok()?,
                name: r.try_get::<String, _>("name").ok()?.into(),
            })
        })
        .collect())
}

/// How many servers each egg runs.
async fn servers_per_egg(
    state: &crate::State,
) -> Result<std::collections::HashMap<uuid::Uuid, i64>, sqlx::Error> {
    let rows: Vec<(uuid::Uuid, i64)> =
        sqlx::query_as("SELECT egg_uuid, COUNT(*) FROM servers GROUP BY egg_uuid")
            .fetch_all(state.database.read())
            .await?;
    Ok(rows.into_iter().collect())
}

/// The games that run the most servers first; games with as many keep the catalog's order.
fn by_popularity(games: &mut [ApiGame], counts: &std::collections::HashMap<uuid::Uuid, i64>) {
    games.sort_by_key(|game| std::cmp::Reverse(counts.get(&game.egg_uuid).copied().unwrap_or(0)));
}

/// The public locations as players see them: whether their tier is theirs, whether a node there
/// takes new servers now, and how fast their nodes answer. Also the transfer page's list.
pub async fn locations(
    state: &crate::State,
    user: &User,
) -> Result<Vec<ApiCreateLocation>, anyhow::Error> {
    locations_for(state, user, None).await
}

/// [`locations`], where with `size` a location is available only when one of its open nodes has
/// the memory and disk left for it, counted like a deploy counts them
/// (`Node::by_location_uuids_most_eligible`: suspended servers half, parked ones not at all).
pub async fn locations_for(
    state: &crate::State,
    user: &User,
    size: Option<Resources>,
) -> Result<Vec<ApiCreateLocation>, anyhow::Error> {
    let (memory, disk) = size.map_or((0, 0), |size| (size.memory.max(0), size.disk.max(0)));

    let rows = sqlx::query(
        r#"
        WITH server_usage AS (
            SELECT node_uuid,
                COALESCE(SUM((memory + memory_overhead) * CASE WHEN suspended THEN $1 ELSE 1.0 END), 0)::BIGINT AS used_memory,
                COALESCE(SUM(disk * CASE WHEN suspended THEN $1 ELSE 1.0 END), 0)::BIGINT AS used_disk
            FROM servers
            WHERE servers.limbo_state IS DISTINCT FROM 'parked'
            GROUP BY node_uuid
        )
        SELECT locations.uuid, locations.name, locations.description, locations.flag, locations.tier,
            locations.platform,
            COUNT(nodes.uuid) FILTER (
                WHERE nodes.deployment_enabled AND NOT nodes.maintenance_enabled
                AND NOT nodes.deployment_paused AND nodes.role = 'game'
                AND (nodes.provision_state IS NULL OR nodes.provision_state = 'ready')
            ) AS open_nodes,
            COUNT(nodes.uuid) FILTER (
                WHERE nodes.deployment_enabled AND NOT nodes.maintenance_enabled
                AND NOT nodes.deployment_paused AND nodes.role = 'game'
                AND (nodes.provision_state IS NULL OR nodes.provision_state = 'ready')
                AND (nodes.memory = 0 OR COALESCE(u.used_memory, 0) + $2 <= nodes.memory)
                AND (nodes.disk = 0 OR COALESCE(u.used_disk, 0) + $3 <= nodes.disk)
            ) AS roomy_nodes,
            MIN(telemetry.response_time_ms) FILTER (
                WHERE telemetry.reachable AND nodes.role = 'game'
            ) AS latency,
            ARRAY_AGG(DISTINCT COALESCE(nodes.public_url, nodes.url)::TEXT) FILTER (
                WHERE nodes.role = 'game' AND NOT nodes.maintenance_enabled
            ) AS probes
        FROM locations
        LEFT JOIN nodes ON nodes.location_uuid = locations.uuid
        LEFT JOIN server_usage u ON u.node_uuid = nodes.uuid
        LEFT JOIN node_telemetry telemetry ON telemetry.node_uuid = nodes.uuid
        WHERE locations.public AND locations.enabled
        GROUP BY locations.uuid
        HAVING locations.platform IN ('edge', 'atlas')
            OR COUNT(nodes.uuid) FILTER (WHERE nodes.role = 'game') > 0
        ORDER BY
            CASE locations.platform WHEN 'core' THEN 0 WHEN 'edge' THEN 1 ELSE 2 END,
            locations.sort, locations.name
        "#,
    )
    .bind(SUSPENSION_PENALTY)
    .bind(memory)
    .bind(disk)
    .fetch_all(state.database.read())
    .await?;

    let (edge_active, atlas_active) = state
        .settings
        .get_as(|s| (s.edge.active(), s.atlas.active()))
        .await?;

    let mut locations = Vec::with_capacity(rows.len());
    for row in rows {
        let tier: Option<compact_str::CompactString> = row
            .try_get::<Option<String>, _>("tier")?
            .filter(|tier| !tier.is_empty())
            .map(Into::into);
        let platform =
            crate::platform::Platform::parse(row.try_get::<String, _>("platform")?.as_str());
        if platform == crate::platform::Platform::Atlas && !atlas_active {
            continue;
        }
        let open_nodes: i64 = row.try_get("open_nodes")?;
        let roomy_nodes: i64 = row.try_get("roomy_nodes")?;
        let on_demand = platform == crate::platform::Platform::Edge
            && edge_active
            && (if size.is_some() {
                roomy_nodes
            } else {
                open_nodes
            }) == 0;
        let available = match platform {
            crate::platform::Platform::Edge => {
                edge_active || availability(open_nodes, roomy_nodes, size.is_some())
            }
            crate::platform::Platform::Atlas => atlas_active,
            crate::platform::Platform::Core => {
                availability(open_nodes, roomy_nodes, size.is_some())
            }
        };
        let full = match platform {
            crate::platform::Platform::Edge => !edge_active && open_nodes == 0,
            crate::platform::Platform::Atlas => !atlas_active,
            crate::platform::Platform::Core => open_nodes == 0,
        };

        locations.push(ApiCreateLocation {
            uuid: row.try_get("uuid")?,
            name: row.try_get::<String, _>("name")?.into(),
            description: row
                .try_get::<Option<String>, _>("description")?
                .map(Into::into),
            flag: row.try_get::<Option<String>, _>("flag")?.map(Into::into),
            unlocked: tier_unlocked(state, user, tier.as_deref()).await?,
            tier,
            platform,
            capabilities: platform.capabilities(),
            on_demand,
            available,
            full,
            latency: row.try_get("latency")?,
            probes: probes(row.try_get("probes")?),
        });
    }

    Ok(locations)
}

/// Nodes a browser times per location ([`ApiCreateLocation::probes`]): a few find the closest.
const PROBES_PER_LOCATION: usize = 4;

/// The Wings addresses a browser can time for a location: https only (an http one is blocked as
/// mixed content), at the root (any answer will do, even a 404).
pub(crate) fn probes(urls: Option<Vec<String>>) -> Vec<compact_str::CompactString> {
    let mut probes = urls
        .unwrap_or_default()
        .iter()
        .filter_map(|url| reqwest::Url::parse(url).ok())
        .filter(|url| url.scheme() == "https")
        .map(|mut url| {
            url.set_path("/");
            url.set_query(None);
            url.set_fragment(None);
            compact_str::CompactString::from(url.as_str())
        })
        .collect::<Vec<_>>();
    probes.sort();
    probes.dedup();
    probes.truncate(PROBES_PER_LOCATION);
    probes
}

/// Whether a location takes a new server: an open node, and with a size one with room for it.
fn availability(open_nodes: i64, roomy_nodes: i64, sized: bool) -> bool {
    if sized {
        roomy_nodes > 0
    } else {
        open_nodes > 0
    }
}

/// A server name as given: trimmed, not empty, at most [`NAME_MAX`] characters.
pub fn valid_name(name: &str) -> Option<&str> {
    let name = name.trim();

    (!name.is_empty() && name.chars().count() <= NAME_MAX).then_some(name)
}

/// A size of the player's own choosing: every value at least 1 (0 would be no limit), CPU within
/// what a server's limit holds.
fn custom_size(size: Option<Resources>) -> Result<Resources, CreateError> {
    match size {
        Some(size)
            if size.cpu >= 1
                && size.cpu <= i32::MAX as i64
                && size.memory >= 1
                && size.disk >= 1 =>
        {
            Ok(size)
        }
        _ => Err(CreateError::InvalidSize),
    }
}

/// The startup command and image of a variant: an egg's own startup command or image picked by
/// name, or one given in full; the egg's first without a variant.
pub fn runtime(
    egg: &NestEgg,
    variant: Option<&crate::settings::games::GameVariant>,
) -> Option<(compact_str::CompactString, compact_str::CompactString)> {
    Some((
        pick_named(
            variant.and_then(|v| v.startup.as_ref()),
            &egg.startup_commands,
        )?,
        pick_named(variant.and_then(|v| v.image.as_ref()), &egg.docker_images)?,
    ))
}

/// `wanted` by its name in `named`, else `wanted` itself; the first of `named` without one.
fn pick_named(
    wanted: Option<&compact_str::CompactString>,
    named: &indexmap::IndexMap<compact_str::CompactString, compact_str::CompactString>,
) -> Option<compact_str::CompactString> {
    match wanted {
        Some(wanted) => Some(named.get(wanted).unwrap_or(wanted).clone()),
        None => named.values().next().cloned(),
    }
}

/// Creates the server a player picked, or returns `CreateOutcome::Pending` when a cold Edge
/// location needs a fresh node provisioned first.
pub async fn create_or_queue(
    state: &crate::State,
    user: &User,
    request: CreateRequest,
) -> Result<CreateOutcome, CreateError> {
    let location = Location::by_uuid_optional(&state.database, request.location_uuid)
        .await?
        .filter(|l| l.public && l.enabled)
        .ok_or(CreateError::UnknownLocation)?;

    if location.platform == crate::platform::Platform::Edge {
        // Check if any ready Edge node currently has room before spinning up a new one
        let has_ready: i64 = sqlx::query_scalar(
            r#"
            SELECT COUNT(*) FROM nodes
            WHERE location_uuid = $1
              AND platform = 'edge'
              AND role = 'game'
              AND deployment_enabled
              AND NOT maintenance_enabled
              AND NOT deployment_paused
              AND COALESCE(provision_state, 'ready') = 'ready'
            "#,
        )
        .bind(location.uuid)
        .fetch_one(state.database.read())
        .await?;

        if has_ready == 0 {
            if user.suspended || user.frozen {
                return Err(CreateError::AccountBlocked);
            }
            if valid_name(&request.name).is_none() {
                return Err(CreateError::InvalidName);
            }
            let (req_mem, req_disk) = match request.plan_uuid {
                Some(plan_uuid) => {
                    if let Some(plan) = Plan::by_uuid_optional(&state.database, plan_uuid).await? {
                        (plan.memory, plan.disk)
                    } else {
                        return Err(CreateError::UnknownPlan);
                    }
                }
                None => match request.size {
                    Some(size) => (size.memory, size.disk),
                    None => (0, 0),
                },
            };
            let edge = state.settings.get_as(|s| s.edge.clone()).await?;
            crate::edge::provisioner::fits_single_node(&edge, req_mem, req_disk)
                .map_err(CreateError::NoNode)?;
            let job = crate::edge::enqueue_node_provision(state, location.uuid, Some(user.uuid))
                .await
                .map_err(|err| CreateError::NoNode(err.to_string()))?;
            let pending_uuid: uuid::Uuid = sqlx::query_scalar(
                r#"
                INSERT INTO pending_edge_creates (user_uuid, location_uuid, job_uuid, payload, state)
                VALUES ($1, $2, $3, $4, 'waiting')
                RETURNING uuid
                "#,
            )
            .bind(user.uuid)
            .bind(location.uuid)
            .bind(job.uuid)
            .bind(request.to_json())
            .fetch_one(state.database.write())
            .await?;

            return Ok(CreateOutcome::Pending {
                pending_uuid,
                job_uuid: job.uuid,
                step: job.step.into(),
            });
        }
    }

    Ok(CreateOutcome::Created(create(state, user, request).await?))
}

/// Fulfills a queued Edge create after its node has become ready.
pub async fn create_inner_ready(
    state: &crate::State,
    user: &User,
    request: CreateRequest,
    pending: uuid::Uuid,
) -> Result<Server, anyhow::Error> {
    timed_create(state, user, request, Some(pending))
        .await
        .map_err(|err| anyhow::anyhow!("{}", err.message()))
}

/// Creates the server a player picked.
pub async fn create(
    state: &crate::State,
    user: &User,
    request: CreateRequest,
) -> Result<Server, CreateError> {
    timed_create(state, user, request, None).await
}

// plugged.host: a deadline may abort an open transaction, never interrupt a committed install.
tokio::task_local! {
    static DEPLOYMENT: (Option<uuid::Uuid>, std::sync::Arc<tokio::sync::Notify>);
}

pub(crate) async fn before_commit(
    tx: &mut sqlx::Transaction<'_, sqlx::Postgres>,
    server: uuid::Uuid,
    owner: uuid::Uuid,
) -> anyhow::Result<()> {
    let Ok((pending, committing)) = DEPLOYMENT.try_with(Clone::clone) else {
        return Ok(());
    };
    if let Some(id) = pending {
        let linked = sqlx::query(
            "UPDATE pending_edge_creates SET server_uuid=$1 WHERE uuid=$2
            AND user_uuid=$3 AND state='creating' AND server_uuid IS NULL
            AND updated>clock_timestamp()-interval '2 minutes'",
        )
        .bind(server)
        .bind(id)
        .bind(owner)
        .execute(&mut **tx)
        .await?;
        anyhow::ensure!(linked.rows_affected() == 1, "deployment expired");
    }
    committing.notify_one();
    Ok(())
}

async fn timed_create(
    state: &crate::State,
    user: &User,
    request: CreateRequest,
    pending: Option<uuid::Uuid>,
) -> Result<Server, CreateError> {
    with_deadline(
        pending,
        std::time::Duration::from_secs(120),
        create_impl(state, user, request),
    )
    .await
}

async fn with_deadline<T>(
    pending: Option<uuid::Uuid>,
    timeout: std::time::Duration,
    work: impl std::future::Future<Output = Result<T, CreateError>>,
) -> Result<T, CreateError> {
    let committing = std::sync::Arc::new(tokio::sync::Notify::new());
    let create = DEPLOYMENT.scope((pending, committing.clone()), work);
    tokio::pin!(create);
    tokio::select! {
        biased;
        result = &mut create => result,
        _ = committing.notified() => create.await,
        _ = tokio::time::sleep(timeout) => Err(CreateError::NoNode("deployment timed out, please try again".into())),
    }
}

async fn create_impl(
    state: &crate::State,
    user: &User,
    request: CreateRequest,
) -> Result<Server, CreateError> {
    let game = {
        let settings = state.settings.get().await?;
        if !settings.games.create_enabled {
            return Err(CreateError::Disabled);
        }

        settings.games.game(request.egg_uuid).cloned()
    };
    if user.suspended || user.frozen {
        return Err(CreateError::AccountBlocked);
    }
    if valid_name(&request.name).is_none() {
        return Err(CreateError::InvalidName);
    }
    // the account's standing (docs/features/standing.md): admins are not limited, and a standing
    // nobody can tell (noprofit.space not answering) limits nobody
    if let Some(standing) = crate::standing::create_refusal(state, user).await {
        return Err(CreateError::Standing(standing));
    }
    // a free server needs a Discord account of the person's own, old enough, when the central
    // service says so (docs/features/anti-alt.md); it not answering limits nobody
    if let Some(gate) = crate::anti_alt::create_refusal(state, user).await {
        return Err(CreateError::DiscordGate(gate));
    }

    let Some(_lock) = crate::allowance::lock(state, user.uuid).await else {
        return Err(CreateError::Busy);
    };

    create_locked(state, user, request, game, None).await
}

/// plugged.host: a paid server, made for the player who paid for it (crate::dedicated::order):
/// the size they built on a dedicated node in the location, pinned to threads of its own. Not
/// limited by the allowance, the location's tier or whether players may create free servers. Call
/// it under the player's [`crate::allowance::lock`].
pub async fn create_dedicated(
    state: &crate::State,
    user: &User,
    request: CreateRequest,
    spec: &crate::dedicated::Spec,
) -> Result<Server, CreateError> {
    let game = state
        .settings
        .get()
        .await?
        .games
        .game(request.egg_uuid)
        .cloned();
    if user.suspended || user.frozen {
        return Err(CreateError::AccountBlocked);
    }
    if valid_name(&request.name).is_none() {
        return Err(CreateError::InvalidName);
    }

    create_locked(state, user, request, game, Some(spec)).await
}

async fn create_locked(
    state: &crate::State,
    user: &User,
    request: CreateRequest,
    game: Option<Game>,
    dedicated: Option<&crate::dedicated::Spec>, // plugged.host: docs/features/dedicated.md
) -> Result<Server, CreateError> {
    let game = game.ok_or(CreateError::UnknownGame)?;
    let egg = NestEgg::by_uuid_optional(&state.database, game.egg_uuid)
        .await?
        .ok_or(CreateError::UnknownGame)?;

    if egg.features.iter().any(|feature| feature == EULA_FEATURE) && !request.eula {
        return Err(CreateError::EulaRequired);
    }
    // a Minecraft server waits for its player's setup: created without its install (the egg's
    // script does not run) and not started, it is installed with what the setup picks and
    // started once the setup is done (docs/features/minecraft.md#setup)
    let setup = crate::minecraft::is_minecraft(&egg);

    let variant = match (&request.variant, game.variants.is_empty()) {
        (_, true) => None,
        (Some(value), false) => Some(
            game.variant(Some(value.as_str()))
                .ok_or(CreateError::UnknownVariant)?,
        ),
        (None, false) => game.variant(None),
    };
    let (startup, image) = runtime(&egg, variant).ok_or(CreateError::UnknownGame)?;

    let location = Location::by_uuid_optional(&state.database, request.location_uuid)
        .await?
        .filter(|location| location.public && location.enabled)
        .ok_or(CreateError::UnknownLocation)?;
    // plugged.host: Atlas enforces TCP-only (no UDP / Bedrock / Geyser) and mandatory subdomain
    if location.platform == crate::platform::Platform::Atlas {
        let atlas_active = state
            .settings
            .get_as(|s| s.atlas.active())
            .await
            .unwrap_or(false);
        if !atlas_active {
            return Err(CreateError::AtlasRule(
                "On Demand (Atlas) locations are currently disabled. Choose a Core or Edge location instead.".into(),
            ));
        }
        if crate::atlas::egg_requires_udp(&egg) {
            return Err(CreateError::AtlasRule(
                "This game requires UDP, which is not supported on Atlas locations. Choose a Core or Edge location instead.".into(),
            ));
        }
        let require_sub = state
            .settings
            .get_as(|s| s.atlas.require_subdomain)
            .await
            .unwrap_or(true);
        if require_sub {
            let sub = request
                .subdomain
                .as_deref()
                .map(str::trim)
                .map(str::to_ascii_lowercase)
                .unwrap_or_default();
            if !crate::subdomains::records::valid_name(&sub) {
                return Err(CreateError::AtlasRule(
                    "Atlas servers require a valid subdomain (2–63 lowercase letters, digits and hyphens).".into(),
                ));
            }
            if request.subdomain_domain_uuid.is_none() {
                return Err(CreateError::AtlasRule(
                    "Choose a domain for your Atlas server's subdomain.".into(),
                ));
            }
        }
    }
    match dedicated {
        // a paid server goes to its locations, whatever their tier
        Some(spec) => {
            if !spec.location_uuids.is_empty() && !spec.location_uuids.contains(&location.uuid) {
                return Err(CreateError::UnknownLocation);
            }
        }
        None => {
            if !tier_unlocked(state, user, location.tier.as_deref()).await? {
                return Err(CreateError::LocationLocked);
            }
        }
    }

    // a plan only fills in the size; without one the player's own values, within the allowance
    let size = match (dedicated, request.plan_uuid) {
        (Some(spec), _) => Resources::new(spec.cpu as i64, spec.memory, spec.disk),
        (None, Some(plan_uuid)) => {
            let plan = Plan::by_uuid_optional(&state.database, plan_uuid)
                .await?
                .filter(|plan| plan.public && !plan.dedicated) // dedicated plans are ordered
                .ok_or(CreateError::UnknownPlan)?;

            Resources::new(plan.cpu as i64, plan.memory, plan.disk)
        }
        (None, None) => custom_size(request.size)?,
    };

    // a paid server is not part of the free allowance
    if dedicated.is_none() {
        let allowance = crate::allowance::for_user(state, user.uuid).await?;
        allowance.check_new(size).map_err(CreateError::Allowance)?;
    }

    let limits = AdminApiServerLimits {
        cpu: i32::try_from(size.cpu).map_err(|_| CreateError::InvalidSize)?,
        memory: size.memory,
        memory_overhead: 0,
        swap: 0,
        disk: size.disk,
        io_weight: None,
        bandwidth: None,
    };

    let (limit_allocations, limit_databases, limit_backups, limit_schedules) = {
        let settings = state.settings.get().await?;
        (
            settings.games.limit_allocations,
            settings.games.limit_databases,
            settings.games.limit_backups,
            settings.games.limit_schedules,
        )
    };

    // plugged.host: Atlas locations use their internal virtual gateway node (no Wings placement/allocations)
    if location.platform == crate::platform::Platform::Atlas {
        let gw_node_uuid: uuid::Uuid = sqlx::query_scalar(
            "SELECT uuid FROM nodes WHERE location_uuid = $1 AND platform = 'atlas' LIMIT 1",
        )
        .bind(location.uuid)
        .fetch_optional(state.database.read())
        .await?
        .ok_or_else(|| {
            CreateError::NoNode("Atlas gateway node is missing for this location".into())
        })?;

        // Reserve a local TCP allocation port on the Atlas gateway node (1 primary port; players may add up to 3 total)
        let alloc_uuid: uuid::Uuid = sqlx::query_scalar(
            r#"
            WITH used_ports AS (
                SELECT port FROM node_allocations WHERE node_uuid = $1
            ),
            free_port AS (
                SELECT p FROM generate_series(25565, 60000) AS p
                WHERE p NOT IN (SELECT port FROM used_ports)
                LIMIT 1
            )
            INSERT INTO node_allocations (node_uuid, ip, port)
            SELECT $1, '0.0.0.0'::inet, p FROM free_port
            RETURNING uuid
            "#,
        )
        .bind(gw_node_uuid)
        .fetch_one(state.database.write())
        .await?;

        let feature_limits: ApiServerFeatureLimits = serde_json::from_value(serde_json::json!({
            "allocations": limit_allocations.clamp(1, crate::platform::ATLAS_MAX_PORTS),
            "databases": limit_databases,
            "backups": limit_backups,
            "schedules": limit_schedules,
        }))?;

        let mut server_variables = HashMap::new();
        if let (Some(variable), Some(variant)) = (&game.variable, variant) {
            let variables = NestEggVariable::all_by_egg_uuid(&state.database, egg.uuid).await?;
            if let Some(v) = variables.iter().find(|v| v.env_variable == *variable) {
                server_variables.insert(v.uuid, variant.value.clone());
            }
        }

        let mut server = Server::create(
            state,
            CreateServerOptions {
                node_uuid: gw_node_uuid,
                owner_uuid: user.uuid,
                egg_uuid: egg.uuid,
                backup_configuration_uuid: None,
                allocation_uuid: Some(alloc_uuid),
                allocation_uuids: Vec::new(),
                start_on_completion: false,
                skip_installer: true,
                external_id: None,
                name: request.name.trim().into(),
                description: None,
                limits,
                pinned_cpus: Vec::new(),
                startup: startup.clone(),
                image: image.clone(),
                labels: Default::default(),
                timezone: None,
                trash: None,
                hugepages_passthrough_enabled: false,
                kvm_passthrough_enabled: false,
                feature_limits,
                variables: server_variables,
            },
        )
        .await?;

        sqlx::query("UPDATE servers SET platform = 'atlas' WHERE uuid = $1")
            .bind(server.uuid)
            .execute(state.database.write())
            .await
            .map_err(anyhow::Error::from)?;
        server.platform = crate::platform::Platform::Atlas;

        let region = location.provider_region.as_deref().unwrap_or("us-east");
        crate::atlas::register_server(state, server.uuid, region).await?;

        if let (Some(name), Some(domain_uuid)) = (
            request
                .subdomain
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty()),
            request.subdomain_domain_uuid,
        ) && let Err(err) = crate::subdomains::create(
            state,
            &server,
            crate::subdomains::Create {
                name: name.to_ascii_lowercase(),
                domain_uuid: Some(domain_uuid),
            },
        )
        .await
        {
            tracing::warn!(server = %server.uuid, "initial free Atlas subdomain failed: {}", err.message());
        }

        if request.eula {
            state
                .cache
                .set(&eula_marker(server.uuid), EULA_MARKER_SECONDS, &true)
                .await
                .ok();
        }
        if setup && let Err(err) = crate::minecraft::onboarding::require(state, server.uuid).await {
            tracing::warn!(server = %server.uuid, "failed to mark the server for setup: {err:#}");
        }
        return Ok(server);
    }

    // only nodes for players' servers, the same weighting as an admin deploy's defaults
    let nodes = Node::by_location_uuids_most_eligible(
        &state.database,
        &[location.uuid],
        limits,
        false,
        SUSPENSION_PENALTY,
        RANDOMNESS,
    )
    .await?
    .into_iter()
    .filter(|node| match dedicated {
        Some(spec) => crate::dedicated::allows(spec, node),
        None => node.role == GAME_ROLE,
    })
    .collect::<Vec<_>>();

    // plugged.host: a paid server goes to the first of its nodes with the threads and memory, held
    // (crate::dedicated::lock) until the server exists
    let mut held = None;
    let nodes = match dedicated {
        Some(spec) => {
            let mut picked = None;
            let mut reason = None;
            for node in &nodes {
                let lock = crate::dedicated::lock(state, node.uuid).await?;
                match crate::dedicated::reserve(state, spec, node).await {
                    Ok(threads) => {
                        held = Some((lock, threads));
                        picked = Some(node.clone());
                        break;
                    }
                    Err(crate::dedicated::DedicatedError::Other(err)) => return Err(err.into()),
                    Err(err) => reason = Some(err.message().to_string()),
                }
            }

            match picked {
                Some(node) => vec![node],
                None => {
                    return Err(CreateError::NoNode(
                        reason.unwrap_or_else(|| "no paid node in this location".into()),
                    ));
                }
            }
        }
        None => nodes,
    };
    let pinned_cpus = held
        .as_ref()
        .map(|(_, threads)| threads.clone())
        .unwrap_or_default();

    let egg_configurations = EggConfiguration::all_cached(&state.database).await?;
    let variables = NestEggVariable::all_by_egg_uuid(&state.database, egg.uuid).await?;
    // txAdmin's or Multi Theft Auto's web port: a second port right after the first
    let second_port = crate::allocations::second_port_variable(
        crate::fivem::is_fivem(&egg),
        variables
            .iter()
            .map(|variable| variable.env_variable.as_str()),
    );

    // a port another create or move claimed between the pick and this claim: pick again
    let mut attempt = 0;
    let server = loop {
        attempt += 1;

        let (node_uuid, allocation_uuid, allocation_uuids, deployment_variables) =
            match place(state, &nodes, &egg, &egg_configurations, second_port).await? {
                Ok(placed) => placed,
                Err(allocation_error) => {
                    let reason = match Node::find_deployment_blocker(
                        &state.database,
                        &[location.uuid],
                        limits,
                        false,
                        SUSPENSION_PENALTY,
                    )
                    .await?
                    {
                        Some(blocker) => blocker.message().to_string(),
                        None => allocation_error.unwrap_or_else(|| "no eligible node".to_string()),
                    };

                    return Err(CreateError::NoNode(reason));
                }
            };

        let mut server_variables = HashMap::new();
        let mut set_variable = |env: &str, value: compact_str::CompactString| {
            if let Some(variable) = variables.iter().find(|v| v.env_variable == env) {
                server_variables.insert(variable.uuid, value);
            }
        };
        if let (Some(variable), Some(variant)) = (&game.variable, variant) {
            set_variable(variable, variant.value.clone());
        }
        for (name, value) in deployment_variables {
            set_variable(&name, value);
        }

        let feature_limits: ApiServerFeatureLimits = serde_json::from_value(serde_json::json!({
            "allocations": if location.platform == crate::platform::Platform::Atlas {
                limit_allocations.clamp(1, crate::platform::ATLAS_MAX_PORTS)
            } else {
                limit_allocations.max(1 + allocation_uuids.len() as i32)
            },
            "databases": limit_databases,
            "backups": limit_backups,
            "schedules": limit_schedules,
        }))?;

        match Server::create(
            state,
            CreateServerOptions {
                node_uuid,
                owner_uuid: user.uuid,
                egg_uuid: egg.uuid,
                backup_configuration_uuid: None,
                allocation_uuid,
                allocation_uuids,
                start_on_completion: !setup,
                skip_installer: setup,
                external_id: None,
                name: request.name.trim().into(),
                description: None,
                limits,
                pinned_cpus: pinned_cpus.clone(), // plugged.host: docs/features/dedicated.md
                startup: startup.clone(),
                image: image.clone(),
                labels: Default::default(),
                timezone: None,
                trash: None,
                hugepages_passthrough_enabled: false,
                kvm_passthrough_enabled: false,
                feature_limits,
                variables: server_variables,
            },
        )
        .await
        {
            Ok(server) => break server,
            Err(err)
                if attempt < CLAIM_ATTEMPTS
                    && err.is_unique_constraint_violation(
                        "server_allocations_allocation_uuid_idx",
                    ) =>
            {
                tracing::info!(
                    attempt,
                    "a port of a new server was taken meanwhile, picking again"
                );
                continue;
            }
            Err(err) => return Err(err.into()),
        }
    };

    // plugged.host: stamp platform tier on the server row and register Atlas volume + free 1st subdomain
    let mut server = server;
    if location.platform != crate::platform::Platform::Core {
        sqlx::query("UPDATE servers SET platform = $2 WHERE uuid = $1")
            .bind(server.uuid)
            .bind(location.platform.as_str())
            .execute(state.database.write())
            .await
            .map_err(anyhow::Error::from)?;
        server.platform = location.platform;
    }
    if location.platform == crate::platform::Platform::Atlas {
        let region = location.provider_region.as_deref().unwrap_or("us-east");
        crate::atlas::register_server(state, server.uuid, region).await?;
        if let (Some(name), Some(domain_uuid)) = (
            request
                .subdomain
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty()),
            request.subdomain_domain_uuid,
        ) {
            if let Err(err) = crate::subdomains::create(
                state,
                &server,
                crate::subdomains::Create {
                    name: name.to_ascii_lowercase(),
                    domain_uuid: Some(domain_uuid),
                },
            )
            .await
            {
                tracing::warn!(server = %server.uuid, "initial free Atlas subdomain failed: {}", err.message());
            }
        }
    }
    // plugged.host: docs/features/dedicated.md
    if let Some(spec) = dedicated {
        sqlx::query("UPDATE servers SET dedicated = TRUE, plan_uuid = $2 WHERE uuid = $1")
            .bind(server.uuid)
            .bind(spec.plan_uuid)
            .execute(state.database.write())
            .await
            .map_err(anyhow::Error::from)?;
        server.dedicated = true;
        server.plan_uuid = spec.plan_uuid;
    }
    drop(held);

    if request.eula {
        state
            .cache
            .set(&eula_marker(server.uuid), EULA_MARKER_SECONDS, &true)
            .await
            .ok();
    }
    if setup && let Err(err) = crate::minecraft::onboarding::require(state, server.uuid).await {
        // without the mark the server is not installed: its player reinstalls it from Settings
        tracing::warn!(server = %server.uuid, "failed to mark the server for setup: {err:#}");
    }

    Ok(server)
}

/// A node for a new server, its allocations and the variables they go into: the first of `nodes`
/// that has them. Its egg configuration's deployment when it has one, else ports inside the
/// deployment port ranges, made when missing, the second one for `second_port`
/// (docs/features/allocations.md). `Err` with why none had room.
async fn place(
    state: &crate::State,
    nodes: &[Node],
    egg: &NestEgg,
    egg_configurations: &[EggConfiguration],
    second_port: Option<&'static str>,
) -> Result<Result<Placed, Option<String>>, CreateError> {
    let mut allocation_error = None;
    for node in nodes {
        let deployment =
            EggConfiguration::merge(egg_configurations, &EggConfigurationTarget::new(egg, node))
                .config_allocations
                .map(|allocations| allocations.deployment)
                .filter(|deployment| deployment.primary.is_some());

        let Some(deployment) = deployment else {
            let count = 1 + usize::from(second_port.is_some());
            match crate::allocations::deploy(state, node, count).await {
                Ok(Some(picked)) => {
                    let variables = match (second_port, picked.get(1)) {
                        (Some(name), Some((_, port))) => {
                            vec![(name.into(), compact_str::format_compact!("{port}"))]
                        }
                        _ => Vec::new(),
                    };

                    return Ok(Ok((
                        node.uuid,
                        picked.first().map(|(uuid, _)| *uuid),
                        picked.iter().skip(1).map(|(uuid, _)| *uuid).collect(),
                        variables,
                    )));
                }
                Ok(None) => {
                    allocation_error = Some("not enough free allocations".to_string());
                }
                Err(crate::allocations::PortError::Unreachable(_)) => {
                    allocation_error =
                        Some("the node did not say which ports are free".to_string());
                }
                Err(err) => {
                    tracing::warn!(node = %node.uuid, "failed to pick ports for a new server: {err:?}");
                    allocation_error = Some("not enough free allocations".to_string());
                }
            }
            continue;
        };

        let mut deployment_variables = HashMap::new();
        let (primary, additional) = match NodeAllocation::get_from_deployment(
            state,
            &deployment,
            node,
            &mut deployment_variables,
        )
        .await
        {
            Ok(result) => result,
            Err(crate::database::DatabaseError::Any(err)) => {
                allocation_error = Some(err.to_string());
                continue;
            }
            Err(err) => return Err(err.into()),
        };
        if primary.is_none() || additional.len() != deployment.additional.len() {
            allocation_error = Some("not enough free allocations".to_string());
            continue;
        }

        let deployment_variables = deployment_variables
            .into_iter()
            .map(|(name, value)| (compact_str::CompactString::from(name), value))
            .collect::<Vec<_>>();

        return Ok(Ok((node.uuid, primary, additional, deployment_variables)));
    }

    Ok(Err(allocation_error))
}

/// A node, its primary allocation, the others and the variables they go into.
type Placed = (
    uuid::Uuid,
    Option<uuid::Uuid>,
    Vec<uuid::Uuid>,
    Vec<(compact_str::CompactString, compact_str::CompactString)>,
);

fn eula_marker(server_uuid: uuid::Uuid) -> String {
    format!("server_creation::eula::{server_uuid}")
}

/// After a server's install (the install callback, before Wings starts it): writes `eula.txt` for
/// a player who accepted the EULA when creating it.
pub async fn after_install(state: &crate::State, server: &Server, successful: bool) {
    let marker = eula_marker(server.uuid);
    if !successful || !state.cache.exists(&marker).await.unwrap_or(false) {
        return;
    }

    let written = async {
        server
            .node
            .fetch_cached(&state.database)
            .await?
            .api_client(&state.database)
            .await?
            .post_servers_server_files_write(
                server.uuid,
                wings_api::client::AsyncRequestReader::new(std::io::Cursor::new(
                    b"eula=true\n".to_vec(),
                )),
                &wings_api::servers_server_files_write::post::Query {
                    file: Some("eula.txt".into()),
                    ..Default::default()
                },
            )
            .await?;

        Ok::<_, anyhow::Error>(())
    }
    .await;

    match written {
        Ok(()) => {
            state.cache.invalidate(&marker).await.ok();
        }
        Err(err) => {
            tracing::warn!(server = %server.uuid, "failed to write eula.txt: {err:#}");
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn deployment_timeout_only_cancels_before_commit() {
        let timeout = std::time::Duration::ZERO;
        let result = with_deadline::<()>(None, timeout, std::future::pending()).await;
        assert!(matches!(result, Err(CreateError::NoNode(_))));
        let id = uuid::Uuid::new_v4();
        let result = with_deadline(Some(id), timeout, async {
            DEPLOYMENT.with(|(pending, committing)| {
                assert_eq!(*pending, Some(id));
                committing.notify_one();
            });
            tokio::time::sleep(std::time::Duration::from_millis(5)).await;
            Ok(42)
        })
        .await;
        assert_eq!(result.unwrap(), 42);
        assert!(DEPLOYMENT.try_with(|_| ()).is_err());
    }

    #[test]
    fn popular_games_first_ties_in_catalog_order() {
        let game = |n: u128| ApiGame {
            egg_uuid: uuid::Uuid::from_u128(n),
            name: n.to_string().into(),
            description: None,
            icon: None,
            eula: false,
            setup: false,
            supports_udp: false,
            variants: vec![],
        };
        let mut games = vec![game(1), game(2), game(3), game(4)];
        let counts = std::collections::HashMap::from([
            (uuid::Uuid::from_u128(3), 40),
            (uuid::Uuid::from_u128(2), 5),
            (uuid::Uuid::from_u128(4), 5),
        ]);
        by_popularity(&mut games, &counts);
        let order: Vec<&str> = games.iter().map(|game| game.name.as_str()).collect();
        assert_eq!(order, ["3", "2", "4", "1"]);
    }

    #[test]
    fn variants_pick_by_name_or_take_the_value() {
        let named = indexmap::IndexMap::from([
            ("Java 21".into(), "ghcr.io/example/java:21".into()),
            ("Java 17".into(), "ghcr.io/example/java:17".into()),
        ]);

        assert_eq!(
            pick_named(None, &named).as_deref(),
            Some("ghcr.io/example/java:21")
        );
        assert_eq!(
            pick_named(Some(&"Java 17".into()), &named).as_deref(),
            Some("ghcr.io/example/java:17")
        );
        assert_eq!(
            pick_named(Some(&"ghcr.io/example/other:1".into()), &named).as_deref(),
            Some("ghcr.io/example/other:1")
        );
        assert_eq!(pick_named(None, &indexmap::IndexMap::new()), None);
    }

    #[test]
    fn probes_are_https_wings_roots() {
        let urls = vec![
            "https://pl2.example.com:8443/api?x=1".to_string(),
            "http://pl9.example.com:8080".to_string(),
            "https://pl1.example.com:8443".to_string(),
            "https://pl1.example.com:8443/".to_string(),
            "not a url".to_string(),
        ];

        assert_eq!(
            probes(Some(urls)),
            vec![
                compact_str::CompactString::from("https://pl1.example.com:8443/"),
                compact_str::CompactString::from("https://pl2.example.com:8443/"),
            ]
        );
        assert!(probes(None).is_empty());

        let many = (0..9)
            .map(|n| format!("https://n{n}.example.com:8443"))
            .collect::<Vec<_>>();
        assert_eq!(probes(Some(many)).len(), PROBES_PER_LOCATION);
    }

    #[test]
    fn errors_have_a_status_and_a_message() {
        assert_eq!(CreateError::Busy.status(), 429);
        assert_eq!(CreateError::Allowance(Refusal::Memory).status(), 409);
        assert_eq!(CreateError::UnknownPlan.status(), 400);
        assert_eq!(CreateError::InvalidSize.status(), 400);
        assert_eq!(CreateError::InvalidName.status(), 400);
        assert!(CreateError::NoNode("x".into()).message().ends_with(": x"));
        assert!(CreateError::InvalidName.message().contains("191"));
    }

    #[test]
    fn names_are_trimmed_and_capped() {
        assert_eq!(valid_name("  lovebird "), Some("lovebird"));
        assert_eq!(valid_name("x"), Some("x"));
        assert_eq!(valid_name("   "), None);
        assert_eq!(valid_name(""), None);
        assert!(valid_name(&"a".repeat(NAME_MAX)).is_some());
        assert!(valid_name(&"a".repeat(NAME_MAX + 1)).is_none());
        // characters, not bytes
        assert!(valid_name(&"ä".repeat(NAME_MAX)).is_some());
    }

    #[test]
    fn a_custom_size_needs_every_value() {
        assert_eq!(
            custom_size(Some(Resources::new(100, 2048, 10240))).unwrap(),
            Resources::new(100, 2048, 10240)
        );
        assert!(custom_size(None).is_err());
        assert!(custom_size(Some(Resources::new(0, 2048, 10240))).is_err());
        assert!(custom_size(Some(Resources::new(100, 0, 10240))).is_err());
        assert!(custom_size(Some(Resources::new(100, 2048, 0))).is_err());
        assert!(custom_size(Some(Resources::new(-1, 2048, 10240))).is_err());
        assert!(custom_size(Some(Resources::new(i32::MAX as i64 + 1, 2048, 10240))).is_err());
    }

    #[test]
    fn a_size_needs_a_node_with_room() {
        // without a size: any open node
        assert!(availability(1, 0, false));
        assert!(!availability(0, 0, false));
        // with one: a node with room for it
        assert!(availability(2, 1, true));
        assert!(!availability(2, 0, true));
        assert!(!availability(0, 0, true));
    }
}
