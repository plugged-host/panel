//! plugged.host: paid servers: CPU threads and memory of their own on a node kept for them
//! (docs/features/dedicated.md).
//!
//! Players build their own size (threads, memory, storage) and pay what the per-unit prices of the
//! paid settings make of it ([`Pricing`]); admins can still make one from a dedicated plan. Either
//! way the size is a [`Spec`]: `cpu` is whole threads (100 each), the server goes on a node with the
//! `dedicated` role (one the plan allows), is pinned to threads no other server of that node is
//! pinned to (whole cores first: a thread and its sibling), and only goes where the node's memory
//! is not handed out yet: the servers of a dedicated node never add up to more than its memory.
//! Disk is shared like on any node.

use crate::models::{node::Node, plan::Plan};
use sqlx::Row;
use std::collections::BTreeSet;

/// The node role for dedicated plans: never picked for anything else (players' free servers,
/// moves, limbo restores and failovers only go to `game` nodes).
pub const NODE_ROLE: &str = "dedicated";

/// Threads at the start of a node left to the system (Wings, Docker, the kernel's own work).
pub const SYSTEM_THREADS: usize = 1;

/// MiB in one GB of the paid sizes.
pub const GB: i64 = 1024;

/// The size of a paid server and where it may go: a dedicated plan's (made by an admin), or one a
/// player built on the Paid page (any dedicated node).
#[derive(Debug, Clone)]
pub struct Spec {
    /// Whole threads, 100 each.
    pub cpu: i32,
    /// MiB.
    pub memory: i64,
    /// MiB.
    pub disk: i64,
    /// The plan it came from, kept on the server.
    pub plan_uuid: Option<uuid::Uuid>,
    /// Empty: any location.
    pub location_uuids: Vec<uuid::Uuid>,
    /// Empty: any dedicated node of those locations.
    pub node_uuids: Vec<uuid::Uuid>,
}

impl Spec {
    pub fn of_plan(plan: &Plan) -> Self {
        Self {
            cpu: plan.cpu,
            memory: plan.memory,
            disk: plan.disk,
            plan_uuid: Some(plan.uuid),
            location_uuids: plan.location_uuids.clone(),
            node_uuids: plan.node_uuids.clone(),
        }
    }

    /// A size a player built: `threads`, memory and disk in GB.
    pub fn built(size: Size) -> Self {
        Self {
            cpu: size.threads * 100,
            memory: size.memory as i64 * GB,
            disk: size.disk as i64 * GB,
            plan_uuid: None,
            location_uuids: Vec::new(),
            node_uuids: Vec::new(),
        }
    }

    pub fn threads(&self) -> usize {
        threads(self.cpu)
    }
}

/// A size a player picks on the Paid page: CPU threads, memory and disk in GB.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Size {
    pub threads: i32,
    pub memory: i32,
    pub disk: i32,
}

impl Size {
    /// "2 threads · 6 GB · 200 GB", as players read it in payments.
    pub fn label(&self) -> String {
        format!(
            "{} {} · {} GB · {} GB",
            self.threads,
            if self.threads == 1 {
                "thread"
            } else {
                "threads"
            },
            self.memory,
            self.disk
        )
    }
}

/// The price of one resource: `price` per unit (ten-thousandths of a euro), from `min` to `max` in
/// steps of `step`. The first `free` units cost nothing, the rest of the minimum costs `price` each,
/// and every unit above the minimum costs `extra` percent more.
#[derive(
    Debug, Clone, Copy, PartialEq, Eq, serde::Serialize, serde::Deserialize, utoipa::ToSchema,
)]
pub struct UnitPrice {
    /// Ten-thousandths of a euro per unit (10000 = €1.00).
    pub price: i64,
    pub min: i32,
    pub step: i32,
    pub max: i32,
    /// Percent added to each unit above the minimum.
    pub extra: i32,
    /// Units of the minimum that cost nothing (at most `min`).
    pub free: i32,
}

impl UnitPrice {
    /// Whether `units` is one of the sizes offered: from `min` to `max`, `min` plus whole steps.
    pub fn offers(&self, units: i32) -> bool {
        self.step > 0
            && units >= self.min
            && units <= self.max
            && (units - self.min) % self.step == 0
    }

    /// What `units` cost, in millionths of a euro (exact: no rounding yet).
    fn micros(&self, units: i32) -> i64 {
        let paid_min = (self.min - self.free.min(self.min)).max(0) as i64;
        let above = (units - self.min).max(0) as i64;

        paid_min * self.price * 100 + above * self.price * (100 + self.extra.max(0) as i64)
    }

    /// Whether the settings make sense together (checked when an admin saves them).
    pub fn valid(&self) -> bool {
        self.price >= 0
            && self.min >= 1
            && self.step >= 1
            && self.max >= self.min
            && self.extra >= 0
            && (0..=self.min).contains(&self.free)
    }
}

/// The per-unit prices of a paid server (the paid settings).
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize, utoipa::ToSchema)]
pub struct Pricing {
    /// Per CPU thread.
    pub cpu: UnitPrice,
    /// Per GB of memory.
    pub memory: UnitPrice,
    /// Per GB of disk.
    pub disk: UnitPrice,
}

impl Pricing {
    /// Whether every resource offers its part of `size`.
    pub fn offers(&self, size: Size) -> bool {
        self.cpu.offers(size.threads)
            && self.memory.offers(size.memory)
            && self.disk.offers(size.disk)
    }

    /// The price of `size` a month in euro cents, rounded half up once at the end:
    /// `(min - free) * price + (units - min) * price * (1 + extra / 100)` for each resource.
    pub fn price(&self, size: Size) -> i64 {
        let micros = self.cpu.micros(size.threads)
            + self.memory.micros(size.memory)
            + self.disk.micros(size.disk);

        (micros + 5_000) / 10_000
    }

    /// The smallest size offered.
    pub fn smallest(&self) -> Size {
        Size {
            threads: self.cpu.min,
            memory: self.memory.min,
            disk: self.disk.min,
        }
    }
}

#[derive(Debug)]
pub enum DedicatedError {
    /// The size is not whole CPU threads.
    NotDedicated,
    /// The node is not a dedicated node, or not one the plan allows.
    NodeNotAllowed,
    /// The node has not said how many threads it has yet (no telemetry sample).
    UnknownThreads,
    /// The node has no free threads for the plan.
    NoThreads,
    /// The node's memory is handed out already.
    NoMemory,
    Other(anyhow::Error),
}

impl DedicatedError {
    pub fn message(&self) -> &'static str {
        match self {
            Self::NotDedicated => "the size is not whole CPU threads",
            Self::NodeNotAllowed => "the node is not a dedicated node of the plan",
            Self::UnknownThreads => "the node has not reported its CPU threads yet",
            Self::NoThreads => "the node has no free CPU threads for the plan",
            Self::NoMemory => "the node has no free memory for the plan",
            Self::Other(_) => "the node could not be checked",
        }
    }
}

impl From<sqlx::Error> for DedicatedError {
    fn from(err: sqlx::Error) -> Self {
        Self::Other(err.into())
    }
}

/// The threads a plan's `cpu` stands for (100 each).
#[inline]
pub fn threads(cpu: i32) -> usize {
    (cpu.max(0) / 100) as usize
}

/// Whether `cpu` is a valid size for a dedicated plan: at least one whole thread.
#[inline]
pub fn valid_cpu(cpu: i32) -> bool {
    cpu >= 100 && cpu % 100 == 0
}

/// Whether a server of `spec` may go on `node`.
pub fn allows(spec: &Spec, node: &Node) -> bool {
    node.role == NODE_ROLE
        && (spec.node_uuids.is_empty() || spec.node_uuids.contains(&node.uuid))
        && (spec.location_uuids.is_empty() || spec.location_uuids.contains(&node.location.uuid))
}

/// Picks `wanted` threads of a node with `total` threads that are not in `used`, leaving the first
/// [`SYSTEM_THREADS`] alone (on a node with more than two threads). Whole cores first: Linux
/// numbers a core's second thread `total / 2` after its first, so `i` and `i + total / 2` go
/// together; single threads only once no whole core is left. `None` when there are not enough.
pub fn pick_threads(total: usize, used: &BTreeSet<i16>, wanted: usize) -> Option<Vec<i16>> {
    if wanted == 0 {
        return Some(Vec::new());
    }

    let reserved = if total > 2 { SYSTEM_THREADS } else { 0 };
    let free = |thread: usize| thread >= reserved && !used.contains(&(thread as i16));
    let mut picked = Vec::with_capacity(wanted);

    // whole cores (a thread and its sibling), when the threads come in pairs
    if total >= 2 && total.is_multiple_of(2) {
        let half = total / 2;
        for first in 0..half {
            if picked.len() + 2 > wanted {
                break;
            }
            let sibling = first + half;
            if free(first) && free(sibling) {
                picked.push(first as i16);
                picked.push(sibling as i16);
            }
        }
    }

    // then single threads
    for thread in 0..total {
        if picked.len() == wanted {
            break;
        }
        if free(thread) && !picked.contains(&(thread as i16)) {
            picked.push(thread as i16);
        }
    }

    if picked.len() < wanted {
        return None;
    }

    picked.sort_unstable();
    Some(picked)
}

/// Holds the node's dedicated placement while one server is put on it, so two at once never get
/// the same threads. Kept until the server exists.
pub async fn lock(
    state: &crate::State,
    node_uuid: uuid::Uuid,
) -> Result<crate::cache::CacheLock, anyhow::Error> {
    state
        .cache
        .lock(format!("dedicated::{node_uuid}"), Some(60), Some(15_000))
        .await
}

/// The threads a new server of `spec` gets on `node`, after checking the node may take it and has
/// the memory. Call it under [`lock`].
pub async fn reserve(
    state: &crate::State,
    spec: &Spec,
    node: &Node,
) -> Result<Vec<i16>, DedicatedError> {
    if !valid_cpu(spec.cpu) {
        return Err(DedicatedError::NotDedicated);
    }
    if !allows(spec, node) {
        return Err(DedicatedError::NodeNotAllowed);
    }

    let total: Option<i32> =
        sqlx::query_scalar("SELECT cpu_threads FROM node_telemetry WHERE node_uuid = $1")
            .bind(node.uuid)
            .fetch_optional(state.database.read())
            .await?
            .flatten();
    let total = total
        .filter(|total| *total > 0)
        .ok_or(DedicatedError::UnknownThreads)? as usize;

    // the servers on the node or on their way to it
    let rows = sqlx::query(
        "SELECT pinned_cpus, memory + memory_overhead AS memory
        FROM servers
        WHERE node_uuid = $1 OR destination_node_uuid = $1",
    )
    .bind(node.uuid)
    .fetch_all(state.database.read())
    .await?;

    let mut used = BTreeSet::new();
    let mut memory = 0i64;
    for row in rows {
        used.extend(row.try_get::<Vec<i16>, _>("pinned_cpus")?);
        memory += row.try_get::<i64, _>("memory")?;
    }

    if memory + spec.memory > node.memory {
        return Err(DedicatedError::NoMemory);
    }

    pick_threads(total, &used, spec.threads()).ok_or(DedicatedError::NoThreads)
}

/// What one dedicated node still has for a new server: free threads (beyond the system's), memory
/// not handed out and disk left (`None`: the node sets no disk limit).
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize, utoipa::ToSchema)]
pub struct Room {
    pub threads: i32,
    /// MiB.
    pub memory: i64,
    /// MiB.
    pub disk: Option<i64>,
}

impl Room {
    /// Whether a server of `spec` fits.
    pub fn fits(&self, spec: &Spec) -> bool {
        self.threads as usize >= spec.threads()
            && self.memory >= spec.memory
            && self.disk.is_none_or(|disk| disk >= spec.disk)
    }
}

/// A public location with dedicated nodes that take new servers, and the [`Room`] of each.
#[derive(serde::Serialize, utoipa::ToSchema)]
pub struct ApiDedicatedLocation {
    pub uuid: uuid::Uuid,
    pub name: compact_str::CompactString,
    pub flag: Option<compact_str::CompactString>,
    pub rooms: Vec<Room>,
    /// The dedicated nodes' addresses the browser times for the visitor's own ping, as the create
    /// page's free locations have them (`frontend/src/lib/locationPing.ts`).
    pub probes: Vec<compact_str::CompactString>,
}

/// The public locations with dedicated nodes open to new servers (not paused, in maintenance or
/// closed to deployments), each with the room of its nodes, in the locations' order.
pub async fn locations(state: &crate::State) -> Result<Vec<ApiDedicatedLocation>, anyhow::Error> {
    let rows = sqlx::query(
        "SELECT locations.uuid, locations.name, locations.flag, nodes.memory, nodes.disk,
            COALESCE(nodes.public_url, nodes.url)::TEXT AS probe,
            node_telemetry.cpu_threads,
            COALESCE((SELECT SUM(servers.memory + servers.memory_overhead) FROM servers
                WHERE servers.node_uuid = nodes.uuid OR servers.destination_node_uuid = nodes.uuid), 0)::BIGINT
                AS memory_used,
            COALESCE((SELECT SUM(servers.disk) FROM servers
                WHERE servers.node_uuid = nodes.uuid OR servers.destination_node_uuid = nodes.uuid), 0)::BIGINT
                AS disk_used,
            COALESCE((SELECT COUNT(DISTINCT pinned) FROM servers, UNNEST(servers.pinned_cpus) AS pinned
                WHERE servers.node_uuid = nodes.uuid OR servers.destination_node_uuid = nodes.uuid), 0)::BIGINT
                AS threads_used
        FROM nodes
        JOIN locations ON locations.uuid = nodes.location_uuid
        LEFT JOIN node_telemetry ON node_telemetry.node_uuid = nodes.uuid
        WHERE nodes.role = $1
            AND locations.public
            AND nodes.deployment_enabled
            AND NOT nodes.maintenance_enabled
            AND NOT nodes.deployment_paused
        ORDER BY locations.sort, locations.name",
    )
    .bind(NODE_ROLE)
    .fetch_all(state.database.read())
    .await?;

    let mut locations: Vec<ApiDedicatedLocation> = Vec::new();
    for row in rows {
        let total: Option<i32> = row.try_get("cpu_threads")?;
        let used: i64 = row.try_get("threads_used")?;
        let reserved = match total {
            Some(total) if total > 2 => SYSTEM_THREADS as i64,
            _ => 0,
        };
        let disk: i64 = row.try_get("disk")?;
        let room = Room {
            // a node that has not reported its threads takes nothing yet
            threads: total.map_or(0, |total| (total as i64 - reserved - used).max(0) as i32),
            memory: (row.try_get::<i64, _>("memory")? - row.try_get::<i64, _>("memory_used")?)
                .max(0),
            disk: (disk > 0)
                .then(|| (disk - row.try_get::<i64, _>("disk_used").unwrap_or(0)).max(0)),
        };

        let probe: Option<String> = row.try_get("probe")?;
        let probe = probe.map(compact_str::CompactString::from);
        let uuid: uuid::Uuid = row.try_get("uuid")?;
        match locations.iter_mut().find(|location| location.uuid == uuid) {
            Some(location) => {
                location.rooms.push(room);
                if let Some(probe) = probe
                    && !location.probes.contains(&probe)
                {
                    location.probes.push(probe);
                }
            }
            None => locations.push(ApiDedicatedLocation {
                uuid,
                name: row.try_get("name")?,
                flag: row
                    .try_get::<Option<String>, _>("flag")?
                    .map(|flag| flag.trim().into()),
                rooms: vec![room],
                probes: probe.into_iter().collect(),
            }),
        }
    }
    // https only, at the root, a few per location: as the free locations' (server_creation::probes)
    for location in &mut locations {
        let urls = location
            .probes
            .iter()
            .map(|probe| probe.to_string())
            .collect();
        location.probes = crate::server_creation::probes(Some(urls));
    }

    Ok(locations)
}

/// What the panel tells everyone about Paid (`/api/settings`): whether it is offered (the Paid
/// page, its sidebar entry and the spots that lead there) and the price of the smallest size
/// ("from €2.00 / month").
#[derive(Debug, Default, Clone, Copy, serde::Serialize, serde::Deserialize)]
pub struct Offer {
    pub offered: bool,
    /// Euro cents a month, `None` when the smallest size costs nothing.
    pub from: Option<i32>,
}

/// [`Offer`]: Paid is on in the settings and a dedicated node exists (asked once a minute);
/// nothing offered when it cannot be told.
pub async fn offer(state: &crate::State) -> Offer {
    let pricing = match state.settings.get().await {
        Ok(settings) => settings.paid.enabled.then(|| settings.paid.pricing()),
        Err(_) => None,
    };
    let Some(pricing) = pricing else {
        return Offer::default();
    };

    let database = state.database.clone();
    let nodes = state
        .cache
        .cached("dedicated::nodes", 60, || async move {
            sqlx::query_scalar::<_, bool>("SELECT EXISTS (SELECT 1 FROM nodes WHERE role = $1)")
                .bind(NODE_ROLE)
                .fetch_one(database.read())
                .await
        })
        .await
        .unwrap_or(false);

    Offer {
        offered: nodes,
        from: i32::try_from(pricing.price(pricing.smallest()))
            .ok()
            .filter(|cents| *cents > 0),
    }
}

/// Whether Paid is offered ([`offer`]).
pub async fn offered(state: &crate::State) -> bool {
    offer(state).await.offered
}

/// What paid servers are called when the setting is empty: the panel's name and "Paid"
/// (`games::dedicated_name`).
pub fn product_name(settings: &crate::settings::AppSettings) -> compact_str::CompactString {
    let name = settings.games.dedicated_name.trim();
    if name.is_empty() {
        compact_str::format_compact!("{} Paid", settings.app.name.trim())
    } else {
        name.into()
    }
}

// ---------------------------------------------------------------------------------------------
// Paid by the player: ordered here, paid monthly with noprofit.space Funds

/// Days a paid month runs.
pub const MONTH_DAYS: i64 = 30;
/// Days an unpaid server stays suspended before it is deleted (`suspension::purge_due`).
pub const GRACE_DAYS: i64 = 3;

#[derive(Debug)]
pub enum OrderError {
    /// Paid is off, or the size would cost nothing.
    NotOffered,
    /// Not one of the sizes the paid settings offer.
    InvalidSize,
    /// noprofit.space is not connected or the account is not linked to it: no Funds to pay with.
    NoFunds,
    /// The account has fewer Funds than a month costs.
    Short,
    /// noprofit.space did not answer.
    Unavailable,
    /// No node of the plan in the location has room for it now.
    SoldOut,
    Create(crate::server_creation::CreateError),
}

impl OrderError {
    pub fn message(&self) -> String {
        match self {
            Self::NotOffered => "paid servers cannot be ordered right now".into(),
            Self::InvalidSize => "pick a size the paid page offers".into(),
            Self::NoFunds => "paid servers are paid with Zaleris Funds".into(),
            Self::Short => "not enough Funds: add Funds on Zaleris".into(),
            Self::Unavailable => "Zaleris did not answer, try again in a moment".into(),
            Self::SoldOut => "this size is sold out in this location".into(),
            Self::Create(err) => err.message(),
        }
    }

    pub fn status(&self) -> u16 {
        match self {
            Self::NotOffered | Self::InvalidSize => 400,
            Self::NoFunds | Self::Short => 402,
            Self::Unavailable => 503,
            Self::SoldOut => 409,
            Self::Create(err) => err.status(),
        }
    }
}

impl From<anyhow::Error> for OrderError {
    fn from(err: anyhow::Error) -> Self {
        Self::Create(crate::server_creation::CreateError::Other(err))
    }
}

/// A paid server's month, as its players see it (`/api/client/servers/{server}/billing`).
#[derive(serde::Serialize, utoipa::ToSchema)]
pub struct ApiSubscription {
    /// Euro cents a month.
    pub price: i32,
    pub paid_until: chrono::DateTime<chrono::Utc>,
    /// Paid again from the owner's Funds when the month ends; off, the server ends then.
    pub renews: bool,
    /// The month is unpaid: the server is suspended since then and deleted at `delete_at`.
    pub unpaid_since: Option<chrono::DateTime<chrono::Utc>>,
    pub delete_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[derive(sqlx::FromRow)]
struct Subscription {
    server_uuid: uuid::Uuid,
    user_uuid: uuid::Uuid,
    price: i32,
    paid_until: chrono::NaiveDateTime,
    renews: bool,
    unpaid_since: Option<chrono::NaiveDateTime>,
}

const SUBSCRIPTION_COLUMNS: &str =
    "server_uuid, user_uuid, price, paid_until, renews, unpaid_since";

async fn subscription_row(
    state: &crate::State,
    server_uuid: uuid::Uuid,
) -> Result<Option<Subscription>, sqlx::Error> {
    sqlx::query_as(sqlx::AssertSqlSafe(format!(
        "SELECT {SUBSCRIPTION_COLUMNS} FROM server_subscriptions WHERE server_uuid = $1"
    )))
    .bind(server_uuid)
    .fetch_optional(state.database.write())
    .await
}

/// The server's paid month, `None` for a server nobody pays for here (free, or made by an admin).
pub async fn subscription(
    state: &crate::State,
    server_uuid: uuid::Uuid,
) -> Result<Option<ApiSubscription>, anyhow::Error> {
    Ok(subscription_row(state, server_uuid)
        .await?
        .map(|row| ApiSubscription {
            price: row.price,
            paid_until: row.paid_until.and_utc(),
            renews: row.renews,
            unpaid_since: row.unpaid_since.map(|at| at.and_utc()),
            delete_at: row
                .unpaid_since
                .map(|at| (at + chrono::Duration::days(GRACE_DAYS)).and_utc()),
        }))
}

/// One of the account's paid servers, for the Paid page.
#[derive(serde::Serialize, utoipa::ToSchema)]
pub struct ApiPaidServer {
    pub uuid: uuid::Uuid,
    pub uuid_short: compact_str::CompactString,
    pub name: compact_str::CompactString,
    /// Its size: CPU threads, memory and disk in MiB.
    pub threads: i32,
    pub memory: i64,
    pub disk: i64,
    #[serde(flatten)]
    #[schema(inline)]
    pub subscription: ApiSubscription,
}

/// The paid servers `user_uuid` owns, the soonest to end first.
pub async fn servers_of(
    state: &crate::State,
    user_uuid: uuid::Uuid,
) -> Result<Vec<ApiPaidServer>, anyhow::Error> {
    let rows = sqlx::query(
        "SELECT servers.uuid, servers.uuid_short, servers.name, servers.cpu, servers.memory,
            servers.disk, server_subscriptions.price, server_subscriptions.paid_until,
            server_subscriptions.renews, server_subscriptions.unpaid_since
        FROM server_subscriptions
        JOIN servers ON servers.uuid = server_subscriptions.server_uuid
        WHERE servers.owner_uuid = $1
        ORDER BY server_subscriptions.paid_until, servers.name",
    )
    .bind(user_uuid)
    .fetch_all(state.database.read())
    .await?;

    let mut servers = Vec::with_capacity(rows.len());
    for row in rows {
        let unpaid_since: Option<chrono::NaiveDateTime> = row.try_get("unpaid_since")?;
        servers.push(ApiPaidServer {
            uuid: row.try_get("uuid")?,
            uuid_short: compact_str::format_compact!(
                "{:08x}",
                row.try_get::<i32, _>("uuid_short")?
            ),
            name: row.try_get("name")?,
            threads: threads(row.try_get("cpu")?) as i32,
            memory: row.try_get("memory")?,
            disk: row.try_get("disk")?,
            subscription: ApiSubscription {
                price: row.try_get("price")?,
                paid_until: row
                    .try_get::<chrono::NaiveDateTime, _>("paid_until")?
                    .and_utc(),
                renews: row.try_get("renews")?,
                unpaid_since: unpaid_since.map(|at| at.and_utc()),
                delete_at: unpaid_since
                    .map(|at| (at + chrono::Duration::days(GRACE_DAYS)).and_utc()),
            },
        });
    }

    Ok(servers)
}

/// Whether `user_uuid` owns a paid server: the Paid page stays in their sidebar while no plan is
/// on sale.
pub async fn owns_paid_server(
    database: &crate::database::Database,
    user_uuid: uuid::Uuid,
) -> Result<bool, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT EXISTS (SELECT 1 FROM server_subscriptions
            JOIN servers ON servers.uuid = server_subscriptions.server_uuid
            WHERE servers.owner_uuid = $1)",
    )
    .bind(user_uuid)
    .fetch_one(database.read())
    .await
}

/// The Funds noprofit.space answered with after a spend, so the panel shows them before the next
/// sync.
async fn store_funds(state: &crate::State, user_uuid: uuid::Uuid, funds: i64) {
    if let Err(err) =
        sqlx::query("UPDATE user_noprofit_accounts SET funds = $2 WHERE user_uuid = $1")
            .bind(user_uuid)
            .bind(funds)
            .execute(state.database.write())
            .await
    {
        tracing::warn!(user = %user_uuid, "failed to store the Funds left after a payment: {err:#}");
    }
}

/// noprofit.space and the account's link to it: what Funds are paid with.
async fn payer(
    state: &crate::State,
    user_uuid: uuid::Uuid,
) -> Result<Option<(crate::noprofit::Config, crate::noprofit::Link)>, anyhow::Error> {
    let Some(config) = state.settings.get().await?.noprofit.config() else {
        return Ok(None);
    };
    let link = crate::noprofit::Link::by_user_uuid(&state.database, user_uuid)
        .await?
        .filter(|link| link.deleted.is_none());

    Ok(link.map(|link| (config, link)))
}

fn euros(cents: i32) -> String {
    format!("€{}.{:02}", cents / 100, cents % 100)
}

/// Orders a paid server of `size` for `user`: the price comes from the paid settings (never from
/// the client), the first month is taken from their Funds, then the server is made
/// (crate::server_creation::create_dedicated). A server that cannot be made gives the month back.
pub async fn order(
    state: &crate::State,
    user: &crate::models::user::User,
    request: crate::server_creation::CreateRequest,
    size: Size,
) -> Result<crate::models::server::Server, OrderError> {
    use crate::server_creation::CreateError;

    let pricing = {
        let settings = state.settings.get().await?;
        settings.paid.enabled.then(|| settings.paid.pricing())
    };
    let Some(pricing) = pricing else {
        return Err(OrderError::NotOffered);
    };
    if !pricing.offers(size) {
        return Err(OrderError::InvalidSize);
    }
    let Some(price) = i32::try_from(pricing.price(size))
        .ok()
        .filter(|price| *price > 0)
    else {
        return Err(OrderError::NotOffered);
    };
    if user.suspended || user.frozen {
        return Err(OrderError::Create(CreateError::AccountBlocked));
    }
    let Some((noprofit, link)) = payer(state, user.uuid).await? else {
        return Err(OrderError::NoFunds);
    };

    let Some(_lock) = crate::allowance::lock(state, user.uuid).await else {
        return Err(OrderError::Create(CreateError::Busy));
    };

    // sold out: nothing is charged
    let spec = Spec::built(size);
    let available = locations(state).await?.into_iter().any(|location| {
        location.uuid == request.location_uuid && location.rooms.iter().any(|room| room.fits(&spec))
    });
    if !available {
        return Err(OrderError::SoldOut);
    }

    let order_uuid = uuid::Uuid::new_v4();
    let description = format!(
        "{}: {} for {} days",
        request.name.trim(),
        size.label(),
        MONTH_DAYS
    );
    match noprofit
        .spend_funds(
            &state.client,
            link.account_id,
            price as i64,
            &description,
            &format!("dedicated:order:{order_uuid}"),
        )
        .await
    {
        Ok(Some(funds)) => store_funds(state, user.uuid, funds).await,
        Ok(None) => return Err(OrderError::Short),
        Err(err) => {
            tracing::warn!(user = %user.uuid, "Zaleris did not take the Funds for a paid server: {err:#}");
            return Err(OrderError::Unavailable);
        }
    }

    let server = match crate::server_creation::create_dedicated(state, user, request, &spec).await {
        Ok(server) => server,
        Err(err) => {
            if let Err(refund) = noprofit
                .refund_funds(
                    &state.client,
                    link.account_id,
                    price as i64,
                    &format!("Refund: {description} (the server could not be made)"),
                    &format!("dedicated:refund:{order_uuid}"),
                )
                .await
            {
                tracing::error!(user = %user.uuid, account = link.account_id, price, order = %order_uuid,
                    "a paid server could not be made and its Funds could not be given back, refund them by hand: {refund:#}");
            }

            return Err(OrderError::Create(err));
        }
    };

    if let Err(err) = sqlx::query(
        "INSERT INTO server_subscriptions (server_uuid, user_uuid, price, paid_until, renews)
        VALUES ($1, $2, $3, NOW() + make_interval(days => $4), FALSE)",
    )
    .bind(server.uuid)
    .bind(user.uuid)
    .bind(price)
    .bind(MONTH_DAYS as i32)
    .execute(state.database.write())
    .await
    {
        tracing::error!(server = %server.uuid, "a paid server was made but its month was not recorded: {err:#}");
    }

    Ok(server)
}

/// What paying a month came to.
#[derive(Debug, PartialEq, Eq)]
pub enum Renewal {
    Paid,
    Short,
    /// Paying ahead: more than a month is paid already.
    NotDue,
    /// noprofit.space is not connected, the account not linked, or noprofit.space did not answer.
    Unavailable,
}

/// Pays the month that starts at `paid_until` from the owner's Funds, once: the key is the server
/// and that end, so the settle task, a renewal turned back on and "Pay next month now" never take
/// the same month twice. Paid on time (or ahead), the month follows on; paid late, it starts now.
/// A paid server that was suspended for it is back.
async fn pay(state: &crate::State, row: &Subscription) -> Result<Renewal, anyhow::Error> {
    use crate::models::{ByUuid, UpdatableModel};

    let Some((noprofit, link)) = payer(state, row.user_uuid).await? else {
        return Ok(Renewal::Unavailable);
    };
    let Some(mut server) =
        crate::models::server::Server::by_uuid_optional(&state.database, row.server_uuid).await?
    else {
        return Ok(Renewal::Unavailable);
    };

    let key = format!(
        "dedicated:renew:{}:{}",
        row.server_uuid,
        row.paid_until.and_utc().timestamp()
    );
    let description = format!("{}: {} more days", server.name, MONTH_DAYS);
    match noprofit
        .spend_funds(
            &state.client,
            link.account_id,
            row.price as i64,
            &description,
            &key,
        )
        .await
    {
        Ok(Some(funds)) => store_funds(state, row.user_uuid, funds).await,
        Ok(None) => return Ok(Renewal::Short),
        Err(err) => {
            tracing::warn!(server = %row.server_uuid, "Zaleris did not take a paid server's month: {err:#}");
            return Ok(Renewal::Unavailable);
        }
    }

    // on time or ahead, the next month follows on; late, it starts now
    let paid_until: Option<chrono::NaiveDateTime> = sqlx::query_scalar(
        "UPDATE server_subscriptions
        SET paid_until = GREATEST(paid_until, NOW()) + make_interval(days => $2), unpaid_since = NULL
        WHERE server_uuid = $1 AND paid_until = $3
        RETURNING paid_until",
    )
    .bind(row.server_uuid)
    .bind(MONTH_DAYS as i32)
    .bind(row.paid_until)
    .fetch_optional(state.database.write())
    .await?;

    if server.suspension.as_ref().is_some_and(|suspension| {
        suspension.kind == crate::models::server::suspension::SuspensionKind::Unpaid
    }) {
        let options = crate::models::server::UpdateServerOptions {
            suspended: Some(false),
            ..Default::default()
        };
        if let Err(err) = server.update(state, options).await {
            tracing::warn!(server = %row.server_uuid, "failed to lift a paid server's unpaid suspension: {err:#?}");
        }
    }

    // only the one that moved the month on tells the owner (the same month paid twice is once)
    if let Some(paid_until) = paid_until {
        crate::notifications::paid_server_renewed(
            state,
            row.user_uuid,
            &server,
            row.price,
            paid_until,
        )
        .await;
    }

    Ok(Renewal::Paid)
}

/// The month ended unpaid (too few Funds, or not renewed): the server is suspended and deleted
/// after [`GRACE_DAYS`] unless it is paid first.
async fn lapse(
    state: &crate::State,
    row: &Subscription,
    reason: String,
) -> Result<(), anyhow::Error> {
    use crate::models::ByUuid;

    let lapsed = sqlx::query(
        "UPDATE server_subscriptions SET unpaid_since = NOW()
        WHERE server_uuid = $1 AND unpaid_since IS NULL",
    )
    .bind(row.server_uuid)
    .execute(state.database.write())
    .await?
    .rows_affected();

    if let Some(mut server) =
        crate::models::server::Server::by_uuid_optional(&state.database, row.server_uuid).await?
    {
        let delete_at = chrono::Utc::now() + chrono::Duration::days(GRACE_DAYS);
        server
            .suspend(
                state,
                crate::models::server::suspension::Suspend {
                    kind: crate::models::server::suspension::SuspensionKind::Unpaid,
                    reason: Some(reason),
                    by: None,
                    delete_at: Some(delete_at),
                },
            )
            .await?;

        if lapsed > 0 {
            crate::notifications::paid_server_unpaid(
                state,
                row.user_uuid,
                &server,
                row.renews,
                delete_at,
            )
            .await;
        }
    }

    Ok(())
}

/// The `settle_paid_servers` task: every paid server whose month ended is paid again from its
/// owner's Funds, or suspended (and deleted [`GRACE_DAYS`] later by the suspension purge). An
/// unpaid one is tried again each time, so Funds added later bring it back by themselves.
pub async fn settle(state: &crate::State) -> Result<(), anyhow::Error> {
    if state.settings.get().await?.noprofit.config().is_none() {
        return Ok(());
    }

    let due: Vec<Subscription> = sqlx::query_as(sqlx::AssertSqlSafe(format!(
        "SELECT {SUBSCRIPTION_COLUMNS} FROM server_subscriptions
        WHERE paid_until <= NOW()
        ORDER BY paid_until
        LIMIT 200"
    )))
    .fetch_all(state.database.read())
    .await?;

    for row in due {
        let result = if row.renews {
            match pay(state, &row).await {
                Ok(Renewal::Short) if row.unpaid_since.is_none() => lapse(
                    state,
                    &row,
                    format!(
                        "Its month ({}) could not be paid: add Funds on Zaleris and it comes back.",
                        euros(row.price)
                    ),
                )
                .await,
                Ok(_) => Ok(()),
                Err(err) => Err(err),
            }
        } else if row.unpaid_since.is_none() {
            lapse(
                state,
                &row,
                "Its renewal was cancelled: renew it from this page to keep it.".into(),
            )
            .await
        } else {
            Ok(())
        };

        if let Err(err) = result {
            tracing::warn!(server = %row.server_uuid, "failed to settle a paid server's month: {err:#}");
        }
    }

    remind(state).await
}

/// Days before a month ends that its owner hears about it ([`remind`]).
pub const REMIND_DAYS: i32 = 3;

/// [`REMIND_DAYS`] before a month ends, once per month (`reminded_until`): the owner of a paid
/// server that renews but whose Funds do not cover it, or that does not renew and ends then.
async fn remind(state: &crate::State) -> Result<(), anyhow::Error> {
    let due: Vec<Subscription> = sqlx::query_as(sqlx::AssertSqlSafe(format!(
        "SELECT {SUBSCRIPTION_COLUMNS} FROM server_subscriptions
        WHERE paid_until > NOW()
            AND paid_until <= NOW() + make_interval(days => $1)
            AND unpaid_since IS NULL
            AND reminded_until IS DISTINCT FROM paid_until
        ORDER BY paid_until
        LIMIT 200"
    )))
    .bind(REMIND_DAYS)
    .fetch_all(state.database.write())
    .await?;

    for row in due {
        // marked first, so it goes out once even when sending it fails
        let marked = sqlx::query(
            "UPDATE server_subscriptions SET reminded_until = paid_until
            WHERE server_uuid = $1 AND paid_until = $2",
        )
        .bind(row.server_uuid)
        .bind(row.paid_until)
        .execute(state.database.write())
        .await?
        .rows_affected();
        if marked == 0 {
            continue;
        }

        let funds = crate::noprofit::Link::by_user_uuid(&state.database, row.user_uuid)
            .await?
            .filter(|link| link.deleted.is_none())
            .map_or(0, |link| link.funds);
        if !needs_reminder(row.renews, funds, row.price) {
            continue;
        }

        let name: Option<compact_str::CompactString> =
            sqlx::query_scalar("SELECT name FROM servers WHERE uuid = $1")
                .bind(row.server_uuid)
                .fetch_optional(state.database.read())
                .await?;
        let Some(name) = name else {
            continue;
        };

        crate::notifications::paid_server_ends_soon(
            state,
            row.user_uuid,
            row.server_uuid,
            &name,
            row.renews,
            row.price,
            funds,
            row.paid_until,
        )
        .await;
    }

    Ok(())
}

/// Whether a month that ends soon is worth a word: it ends (renewal off), or renews from Funds
/// that do not cover it.
fn needs_reminder(renews: bool, funds: i64, price: i32) -> bool {
    !renews || funds < price as i64
}

/// "Pay next month now": pays the month after the paid one from the owner's Funds now (or the
/// unpaid one, which brings the server back). With the same key as the settle task, so that month
/// is never taken twice. [`Renewal::NotDue`] while more than a month is paid already.
pub async fn pay_ahead(
    state: &crate::State,
    server_uuid: uuid::Uuid,
) -> Result<Option<Renewal>, anyhow::Error> {
    let Some(row) = subscription_row(state, server_uuid).await? else {
        return Ok(None);
    };
    if !may_pay_ahead(row.paid_until, chrono::Utc::now().naive_utc()) {
        return Ok(Some(Renewal::NotDue));
    }

    Ok(Some(pay(state, &row).await?))
}

/// At most one month is paid ahead: once the paid time reaches past a month from now, there is
/// nothing to pay yet.
fn may_pay_ahead(paid_until: chrono::NaiveDateTime, now: chrono::NaiveDateTime) -> bool {
    paid_until <= now + chrono::Duration::days(MONTH_DAYS)
}

/// The owner turns renewal on or off. Turning it on for a month that already ended pays it now.
pub async fn set_renews(
    state: &crate::State,
    server_uuid: uuid::Uuid,
    renews: bool,
) -> Result<Option<Renewal>, anyhow::Error> {
    sqlx::query("UPDATE server_subscriptions SET renews = $2 WHERE server_uuid = $1")
        .bind(server_uuid)
        .bind(renews)
        .execute(state.database.write())
        .await?;

    let Some(row) = subscription_row(state, server_uuid).await? else {
        return Ok(None);
    };
    if renews && row.paid_until <= chrono::Utc::now().naive_utc() {
        return Ok(Some(pay(state, &row).await?));
    }

    Ok(None)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn used(threads: &[i16]) -> BTreeSet<i16> {
        threads.iter().copied().collect()
    }

    #[test]
    fn whole_cores_come_first() {
        // 8 threads: cores are (0,4) (1,5) (2,6) (3,7); thread 0 is the system's
        assert_eq!(pick_threads(8, &used(&[]), 2), Some(vec![1, 5]));
        assert_eq!(pick_threads(8, &used(&[]), 4), Some(vec![1, 2, 5, 6]));
    }

    #[test]
    fn the_system_thread_is_never_picked() {
        let picked = pick_threads(8, &used(&[]), 7).unwrap();
        assert!(!picked.contains(&0));
        assert_eq!(picked.len(), 7);
        assert_eq!(pick_threads(8, &used(&[]), 8), None);
    }

    #[test]
    fn used_threads_are_skipped() {
        assert_eq!(pick_threads(8, &used(&[1, 5]), 2), Some(vec![2, 6]));
        // no whole core left: single threads
        assert_eq!(
            pick_threads(8, &used(&[1, 2, 3, 6, 7]), 2),
            Some(vec![4, 5])
        );
        assert_eq!(pick_threads(8, &used(&[1, 2, 3, 5, 6, 7]), 2), None);
    }

    #[test]
    fn an_odd_count_takes_a_core_and_a_thread() {
        assert_eq!(pick_threads(8, &used(&[]), 3), Some(vec![1, 2, 5]));
    }

    #[test]
    fn small_nodes_keep_no_thread_back() {
        assert_eq!(pick_threads(2, &used(&[]), 2), Some(vec![0, 1]));
        assert_eq!(pick_threads(1, &used(&[]), 1), Some(vec![0]));
    }

    #[test]
    fn zero_threads_is_nothing() {
        assert_eq!(pick_threads(8, &used(&[]), 0), Some(Vec::new()));
    }

    #[test]
    fn prices_read_as_euros() {
        assert_eq!(euros(1000), "€10.00");
        assert_eq!(euros(499), "€4.99");
        assert_eq!(euros(5), "€0.05");
    }

    #[test]
    fn order_errors_have_a_status() {
        assert_eq!(OrderError::Short.status(), 402);
        assert_eq!(OrderError::SoldOut.status(), 409);
        assert_eq!(OrderError::NotOffered.status(), 400);
    }

    #[test]
    fn reminders_only_when_it_ends_or_funds_are_short() {
        assert!(needs_reminder(false, 10_000, 499));
        assert!(needs_reminder(true, 498, 499));
        assert!(!needs_reminder(true, 499, 499));
    }

    #[test]
    fn one_month_is_paid_ahead_at_most() {
        let now = chrono::NaiveDate::from_ymd_opt(2026, 11, 24)
            .unwrap()
            .and_hms_opt(12, 0, 0)
            .unwrap();
        // just ordered: the next month may be paid
        assert!(may_pay_ahead(now + chrono::Duration::days(MONTH_DAYS), now));
        // unpaid: paying brings it back
        assert!(may_pay_ahead(now - chrono::Duration::days(1), now));
        // a month and more paid already
        assert!(!may_pay_ahead(
            now + chrono::Duration::days(MONTH_DAYS) + chrono::Duration::minutes(1),
            now
        ));
    }

    /// The defaults of the paid settings.
    fn pricing() -> Pricing {
        crate::settings::paid::AppSettingsPaid::default().pricing()
    }

    fn size(threads: i32, memory: i32, disk: i32) -> Size {
        Size {
            threads,
            memory,
            disk,
        }
    }

    /// One resource's price in cents, rounded like a total.
    fn cents(unit: UnitPrice, units: i32) -> i64 {
        (unit.micros(units) + 5_000) / 10_000
    }

    #[test]
    fn threads_cost_a_quarter_more_above_the_first() {
        let cpu = pricing().cpu;
        assert_eq!(cents(cpu, 1), 100);
        assert_eq!(cents(cpu, 2), 225);
        assert_eq!(cents(cpu, 3), 350);
    }

    #[test]
    fn memory_costs_a_tenth_more_above_four_gb() {
        let memory = pricing().memory;
        assert_eq!(cents(memory, 4), 100);
        assert_eq!(cents(memory, 6), 155);
        assert_eq!(cents(memory, 8), 210);
    }

    #[test]
    fn the_first_hundred_gb_of_disk_are_free() {
        let disk = pricing().disk;
        assert_eq!(cents(disk, 100), 0);
        assert_eq!(cents(disk, 200), 100);
        assert_eq!(cents(disk, 300), 200);
        assert_eq!(cents(disk, 400), 300);
    }

    #[test]
    fn the_total_is_the_sum_rounded_once() {
        let pricing = pricing();
        assert_eq!(pricing.price(pricing.smallest()), 200);
        assert_eq!(pricing.price(size(2, 6, 200)), 225 + 155 + 100);

        // three thirds of a cent: rounded at the end, not per resource
        let third = UnitPrice {
            price: 33,
            min: 1,
            step: 1,
            max: 10,
            extra: 0,
            free: 0,
        };
        let thirds = Pricing {
            cpu: third,
            memory: third,
            disk: third,
        };
        // 3 x 0.33 cents = 0.99 cents: 1 cent
        assert_eq!(thirds.price(size(1, 1, 1)), 1);
        // 0.5 cents rounds up
        let half = Pricing {
            cpu: UnitPrice { price: 50, ..third },
            memory: UnitPrice { price: 0, ..third },
            disk: UnitPrice { price: 0, ..third },
        };
        assert_eq!(half.price(size(1, 1, 1)), 1);
    }

    #[test]
    fn only_the_offered_sizes_are_offered() {
        let pricing = pricing();
        assert!(pricing.offers(size(1, 4, 100)));
        assert!(pricing.offers(size(16, 64, 1000)));
        assert!(!pricing.offers(size(0, 4, 100)));
        assert!(!pricing.offers(size(17, 4, 100)));
        assert!(!pricing.offers(size(1, 5, 100)));
        assert!(!pricing.offers(size(1, 2, 100)));
        assert!(!pricing.offers(size(1, 4, 150)));
        assert!(!pricing.offers(size(1, 4, 1100)));
    }

    #[test]
    fn unit_prices_are_checked() {
        let pricing = pricing();
        assert!(pricing.cpu.valid() && pricing.memory.valid() && pricing.disk.valid());
        assert!(
            !UnitPrice {
                free: 101,
                ..pricing.disk
            }
            .valid()
        );
        assert!(
            !UnitPrice {
                step: 0,
                ..pricing.disk
            }
            .valid()
        );
        assert!(
            !UnitPrice {
                max: 50,
                ..pricing.disk
            }
            .valid()
        );
        assert!(
            !UnitPrice {
                min: 0,
                free: 0,
                ..pricing.cpu
            }
            .valid()
        );
    }

    #[test]
    fn built_sizes_are_whole_gb() {
        let spec = Spec::built(size(2, 6, 200));
        assert_eq!(spec.cpu, 200);
        assert_eq!(spec.memory, 6 * 1024);
        assert_eq!(spec.disk, 200 * 1024);
        assert_eq!(size(1, 4, 100).label(), "1 thread · 4 GB · 100 GB");
        assert_eq!(size(2, 6, 200).label(), "2 threads · 6 GB · 200 GB");
    }

    #[test]
    fn a_room_fits_threads_memory_and_disk() {
        let spec = Spec::built(size(2, 6, 200));
        let room = Room {
            threads: 2,
            memory: 6 * 1024,
            disk: None,
        };
        assert!(room.fits(&spec));
        assert!(!Room { threads: 1, ..room }.fits(&spec));
        assert!(
            !Room {
                memory: 6 * 1024 - 1,
                ..room
            }
            .fits(&spec)
        );
        assert!(
            !Room {
                disk: Some(100 * 1024),
                ..room
            }
            .fits(&spec)
        );
        assert!(
            Room {
                disk: Some(200 * 1024),
                ..room
            }
            .fits(&spec)
        );
    }

    #[test]
    fn dedicated_cpu_is_whole_threads() {
        assert!(valid_cpu(100));
        assert!(valid_cpu(400));
        assert!(!valid_cpu(0));
        assert!(!valid_cpu(150));
        assert_eq!(threads(400), 4);
    }
}
