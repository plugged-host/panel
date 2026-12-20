//! plugged.host: rux scheduled / recurring tasks (`create_schedule`, `list_schedules`,
//! `update_schedule`, `delete_schedule`). Admins can schedule recurring (`daily`, `weekly`,
//! `interval`) or one-shot (`once`) giveaways and channel messages in rux's time zone.
//!
//! `tick` runs once a minute from `rux::tick` on the primary instance only. Each due row is
//! claimed atomically (advancing `next_run_at` before calling Discord) so restarts never double
//! fire a giveaway or message. Scheduled giveaways go straight through `giveaways::service::create`
//! so every limit, channel check, and linked-account requirement still applies.

use super::{Tool, ToolError, ToolResult, boolean, int, required, schema, string};
use crate::rux::{
    access::Level,
    config::Config,
    context::Context,
    discord::Rest,
    handler,
    models::prize_kind,
    resolver, time,
    tools::giveaways::service as giveaways,
};
use chrono::{DateTime, Datelike, Duration, LocalResult, NaiveTime, TimeZone, Utc};
use chrono_tz::Tz;
use serde_json::{Value, json};
use sqlx::FromRow;
use std::sync::Arc;

const COLUMNS: &str = "id, guild_id, name, kind, payload, schedule_type, time_of_day, weekdays, interval_minutes, next_run_at, last_run_at, last_result, run_count, enabled, created_by_discord_id, created_by_account_id, created_by_user_uuid, created, updated";
const MIN_INTERVAL_MINUTES: i64 = 5;
const MAX_INTERVAL_MINUTES: i64 = 30 * 24 * 60;
const MISSED_GRACE_MINUTES: i64 = 30;
const MAX_SCHEDULES_PER_GUILD: i64 = 50;

#[derive(Debug, Clone, FromRow)]
pub struct Schedule {
    pub id: i64,
    pub guild_id: String,
    pub name: String,
    pub kind: String,
    pub payload: Value,
    pub schedule_type: String,
    pub time_of_day: Option<String>,
    pub weekdays: Option<Value>,
    pub interval_minutes: Option<i32>,
    pub next_run_at: DateTime<Utc>,
    pub last_run_at: Option<DateTime<Utc>>,
    pub last_result: Option<String>,
    pub run_count: i32,
    pub enabled: bool,
    pub created_by_discord_id: String,
    pub created_by_account_id: Option<i64>,
    pub created_by_user_uuid: Option<uuid::Uuid>,
}

fn parse_hhmm(raw: &str) -> Result<(u32, u32), ToolError> {
    let raw = raw.trim();
    let (h, m) = raw
        .split_once(':')
        .ok_or_else(|| ToolError::invalid("time_of_day must be HH:MM (24-hour), e.g. \"14:00\"."))?;
    let hour: u32 = h
        .parse()
        .map_err(|_| ToolError::invalid("time_of_day hour must be 00–23."))?;
    let min: u32 = m
        .parse()
        .map_err(|_| ToolError::invalid("time_of_day minute must be 00–59."))?;
    if hour > 23 || min > 59 {
        return Err(ToolError::invalid("time_of_day must be between 00:00 and 23:59."));
    }
    Ok((hour, min))
}

fn normalize_hhmm(raw: &str) -> Result<String, ToolError> {
    let (h, m) = parse_hhmm(raw)?;
    Ok(format!("{h:02}:{m:02}"))
}

fn parse_weekdays(raw: &Value) -> Result<Vec<u32>, ToolError> {
    let mut days = Vec::new();
    match raw {
        Value::Array(items) => {
            for item in items {
                let n = match item {
                    Value::Number(v) => v.as_u64(),
                    Value::String(s) => match s.trim().to_ascii_lowercase().as_str() {
                        "mon" | "monday" | "1" => Some(1),
                        "tue" | "tuesday" | "2" => Some(2),
                        "wed" | "wednesday" | "3" => Some(3),
                        "thu" | "thursday" | "4" => Some(4),
                        "fri" | "friday" | "5" => Some(5),
                        "sat" | "saturday" | "6" => Some(6),
                        "sun" | "sunday" | "7" | "0" => Some(7),
                        _ => None,
                    },
                    _ => None,
                }
                .ok_or_else(|| {
                    ToolError::invalid("weekdays must be ISO numbers 1 (Mon) through 7 (Sun).")
                })?;
                if !(1..=7).contains(&n) {
                    return Err(ToolError::invalid("weekdays must be between 1 (Mon) and 7 (Sun)."));
                }
                let d = n as u32;
                if !days.contains(&d) {
                    days.push(d);
                }
            }
        }
        _ => {
            return Err(ToolError::invalid(
                "weekdays must be a list like [1, 3, 5] (1=Mon .. 7=Sun).",
            ));
        }
    }
    if days.is_empty() {
        return Err(ToolError::invalid("weekdays cannot be empty for weekly schedules."));
    }
    days.sort_unstable();
    Ok(days)
}

fn local_at(zone: Tz, date: chrono::NaiveDate, hour: u32, min: u32) -> Option<DateTime<Utc>> {
    let nt = NaiveTime::from_hms_opt(hour, min, 0)?;
    let ndt = date.and_time(nt);
    match zone.from_local_datetime(&ndt) {
        LocalResult::Single(dt) => Some(dt.with_timezone(&Utc)),
        LocalResult::Ambiguous(a, _) => Some(a.with_timezone(&Utc)),
        // Spring-forward gap: move forward 1 hour.
        LocalResult::None => zone
            .from_local_datetime(&(ndt + Duration::hours(1)))
            .earliest()
            .map(|dt| dt.with_timezone(&Utc)),
    }
}

/// Computes the strictly future next run time (`> after`) in `zone`.
pub fn compute_next_run(
    schedule_type: &str,
    time_of_day: Option<&str>,
    weekdays: &[u32],
    interval_minutes: Option<i64>,
    after: DateTime<Utc>,
    zone: Tz,
) -> Result<DateTime<Utc>, ToolError> {
    let local_after = after.with_timezone(&zone);
    match schedule_type {
        "daily" => {
            let (hour, min) = parse_hhmm(
                time_of_day
                    .ok_or_else(|| ToolError::invalid("time_of_day (HH:MM) is required for daily schedules."))?,
            )?;
            for offset in 0..=2 {
                let date = local_after.date_naive() + Duration::days(offset);
                if let Some(candidate) = local_at(zone, date, hour, min)
                    && candidate > after
                {
                    return Ok(candidate);
                }
            }
            Err(ToolError::invalid("Could not compute next daily run time."))
        }
        "weekly" => {
            if weekdays.is_empty() {
                return Err(ToolError::invalid("weekdays is required for weekly schedules."));
            }
            let (hour, min) = parse_hhmm(
                time_of_day
                    .ok_or_else(|| ToolError::invalid("time_of_day (HH:MM) is required for weekly schedules."))?,
            )?;
            for offset in 0..=14 {
                let date = local_after.date_naive() + Duration::days(offset);
                let iso = date.weekday().number_from_monday();
                if weekdays.contains(&iso)
                    && let Some(candidate) = local_at(zone, date, hour, min)
                    && candidate > after
                {
                    return Ok(candidate);
                }
            }
            Err(ToolError::invalid("Could not compute next weekly run time."))
        }
        "interval" => {
            let mins = interval_minutes.ok_or_else(|| {
                ToolError::invalid("interval_minutes is required for interval schedules.")
            })?;
            if !(MIN_INTERVAL_MINUTES..=MAX_INTERVAL_MINUTES).contains(&mins) {
                return Err(ToolError::invalid(format!(
                    "interval_minutes must be between {MIN_INTERVAL_MINUTES} and {MAX_INTERVAL_MINUTES}."
                )));
            }
            Ok(after + Duration::minutes(mins))
        }
        other => Err(ToolError::invalid(format!(
            "schedule_type must be daily, weekly, interval, or once (got \"{other}\")."
        ))),
    }
}

fn schedule_summary(s: &Schedule, zone: Tz) -> Value {
    json!({
        "id": s.id,
        "name": s.name,
        "kind": s.kind,
        "enabled": s.enabled,
        "schedule_type": s.schedule_type,
        "time_of_day": s.time_of_day,
        "weekdays": s.weekdays,
        "interval_minutes": s.interval_minutes,
        "timezone": zone.name(),
        "next_run": time::human(s.next_run_at, zone),
        "next_run_iso": s.next_run_at.to_rfc3339(),
        "last_run": s.last_run_at.map(|dt| time::human(dt, zone)),
        "last_result": s.last_result,
        "run_count": s.run_count,
        "payload": s.payload,
    })
}

async fn validate_payload(
    context: &Context,
    kind: &str,
    payload: &Value,
) -> Result<Value, ToolError> {
    match kind {
        "giveaway" => {
            let prize_kind_val = payload
                .get("prize_kind")
                .and_then(Value::as_str)
                .unwrap_or("credits")
                .trim()
                .to_ascii_lowercase();
            if !prize_kind::ALL.contains(&prize_kind_val.as_str()) {
                return Err(ToolError::Invalid(format!(
                    "prize_kind must be one of {}.",
                    prize_kind::ALL.join(", ")
                )));
            }
            let credits = int(payload, "credits")
                .ok_or_else(|| ToolError::invalid("credits (prize amount) is required for giveaway schedules."))?;
            let duration_str = string(payload, "duration")
                .ok_or_else(|| ToolError::invalid("duration (e.g. \"2h\", \"30m\") is required for giveaway schedules."))?;
            let seconds = time::duration(&duration_str).map_err(ToolError::Invalid)?;
            let now = context.config.now();
            let ends = now + Duration::seconds(seconds);
            let winners = int(payload, "winners").unwrap_or(1);
            giveaways::validate(&context.config, &prize_kind_val, credits, winners, ends, now)?;
            let exclude_recent = int(payload, "exclude_recent_winners").unwrap_or(0);
            if !(0..=giveaways::MAX_EXCLUDE_RECENT).contains(&exclude_recent) {
                return Err(ToolError::Invalid(format!(
                    "exclude_recent_winners must be between 0 and {}.",
                    giveaways::MAX_EXCLUDE_RECENT
                )));
            }
            let title = string(payload, "title")
                .map(|t| giveaways::prize_title(&prize_kind_val, &t))
                .transpose()?;
            let channel_opt = string(payload, "channel");
            let resolved_channel = if let Some(ch_in) = channel_opt
                .clone()
                .or_else(|| context.guild().and_then(|g| g.giveaway_channel_id.clone()))
            {
                let ch = resolver::postable_channel(&context.rest, &context.guild_id, &ch_in).await?;
                ch["id"].as_str().map(str::to_string)
            } else {
                return Err(ToolError::invalid(
                    "No channel given and no default giveaway channel is set.",
                ));
            };
            Ok(json!({
                "prize_kind": prize_kind_val,
                "credits": credits,
                "duration": duration_str,
                "winners": winners,
                "channel": resolved_channel,
                "exclude_recent_winners": exclude_recent,
                "title": title,
            }))
        }
        "message" => {
            let channel_in = required(payload, "channel")?;
            let content = required(payload, "content")?;
            if content.chars().count() > 2000 {
                return Err(ToolError::invalid("content must be 2000 characters or fewer."));
            }
            let ch = resolver::postable_channel(&context.rest, &context.guild_id, &channel_in).await?;
            let ch_id = ch["id"]
                .as_str()
                .ok_or_else(|| ToolError::invalid("Could not resolve channel ID."))?;
            Ok(json!({
                "channel": ch_id,
                "content": content,
            }))
        }
        other => Err(ToolError::invalid(format!(
            "kind must be \"giveaway\" or \"message\" (got \"{other}\")."
        ))),
    }
}

async fn execute_schedule(
    state: &crate::State,
    config: &Arc<Config>,
    rest: &Rest,
    schedule: &Schedule,
) -> Result<String, String> {
    let me = handler::me().unwrap_or_default();
    let actor_ctx = Context {
        state: state.clone(),
        config: config.clone(),
        rest: rest.clone(),
        me,
        guild_id: schedule.guild_id.clone(),
        actor_discord_id: schedule.created_by_discord_id.clone(),
        actor_name: config.settings.name.to_string(),
        actor_account_id: schedule.created_by_account_id,
        actor_user_uuid: schedule.created_by_user_uuid,
        channel_id: String::new(),
        direct: false,
        source_message_id: None,
        order_id: None,
        level: Level::Admin,
        evidence: None,
    };

    match schedule.kind.as_str() {
        "giveaway" => {
            let p = &schedule.payload;
            let input = giveaways::NewGiveaway {
                kind: p
                    .get("prize_kind")
                    .and_then(Value::as_str)
                    .unwrap_or("credits")
                    .to_string(),
                credits: int(p, "credits").ok_or_else(|| "missing credits".to_string())?,
                ends_at: string(p, "duration").ok_or_else(|| "missing duration".to_string())?,
                winners: int(p, "winners").unwrap_or(1),
                channel: string(p, "channel"),
                exclude_recent: int(p, "exclude_recent_winners").unwrap_or(0),
                title: string(p, "title"),
            };
            let g = giveaways::create(&actor_ctx, input)
                .await
                .map_err(|e| e.for_model())?;
            Ok(format!("started giveaway #{} ({})", g.id, g.prize))
        }
        "message" => {
            let channel = string(&schedule.payload, "channel")
                .ok_or_else(|| "missing channel".to_string())?;
            let content = string(&schedule.payload, "content")
                .ok_or_else(|| "missing content".to_string())?;
            rest.create_message(
                &channel,
                &json!({
                    "content": content,
                    "allowed_mentions": { "parse": [] },
                }),
            )
            .await
            .map_err(|e| e.message)?;
            Ok(format!("posted message in <#{channel}>"))
        }
        other => Err(format!("unknown kind: {other}")),
    }
}

/// Runs due scheduled tasks (called once a minute from `rux::tick` on the primary instance).
pub async fn tick(
    state: &crate::State,
    config: &Arc<Config>,
    rest: &Rest,
) -> Result<(), anyhow::Error> {
    let now = Utc::now();
    let zone = config.tz();
    let due: Vec<Schedule> = sqlx::query_as(sqlx::AssertSqlSafe(format!(
        "SELECT {COLUMNS} FROM rux_schedules
         WHERE enabled AND next_run_at <= $1
         ORDER BY next_run_at ASC LIMIT 10"
    )))
    .bind(now)
    .fetch_all(state.database.read())
    .await?;

    for s in due {
        if config.guild(&s.guild_id).is_none() {
            continue;
        }
        let weekdays: Vec<u32> = s
            .weekdays
            .as_ref()
            .and_then(Value::as_array)
            .map(|arr| arr.iter().filter_map(|v| v.as_u64().map(|n| n as u32)).collect())
            .unwrap_or_default();

        let (next_run_at, next_enabled) = if s.schedule_type == "once" {
            (s.next_run_at, false)
        } else {
            let anchor = if s.schedule_type == "interval" {
                s.next_run_at
            } else {
                now
            };
            let next_res = (|| {
                let mut candidate = compute_next_run(
                    &s.schedule_type,
                    s.time_of_day.as_deref(),
                    &weekdays,
                    s.interval_minutes.map(i64::from),
                    anchor,
                    zone,
                )?;
                if s.schedule_type == "interval" {
                    let step = s.interval_minutes.map(i64::from).unwrap_or(0).max(1);
                    while candidate <= now {
                        candidate += Duration::minutes(step);
                    }
                }
                Ok::<_, ToolError>(candidate)
            })();
            match next_res {
                Ok(next) => (next, true),
                Err(err) => {
                    tracing::warn!(schedule_id = s.id, error = %err, "rux: pausing invalid schedule");
                    let _ = sqlx::query(
                        "UPDATE rux_schedules SET enabled = false, last_result = $2, updated = NOW() WHERE id = $1",
                    )
                    .bind(s.id)
                    .bind(format!("paused: {err}"))
                    .execute(state.database.write())
                    .await;
                    continue;
                }
            }
        };

        let stale = s.schedule_type != "once" && (now - s.next_run_at) > Duration::minutes(MISSED_GRACE_MINUTES);

        let claimed: Option<(i64,)> = sqlx::query_as(
            "UPDATE rux_schedules
             SET next_run_at = $2, enabled = $3, updated = NOW()
             WHERE id = $1 AND enabled AND next_run_at <= $4
             RETURNING id",
        )
        .bind(s.id)
        .bind(next_run_at)
        .bind(next_enabled)
        .bind(now)
        .fetch_optional(state.database.write())
        .await?;
        if claimed.is_none() {
            continue;
        }

        if stale {
            let _ = sqlx::query(
                "UPDATE rux_schedules SET last_result = $2, updated = NOW() WHERE id = $1",
            )
            .bind(s.id)
            .bind("skipped: missed run window (>30m late)")
            .execute(state.database.write())
            .await;
            continue;
        }

        let outcome = match execute_schedule(state, config, rest, &s).await {
            Ok(msg) => {
                tracing::info!(schedule_id = s.id, name = %s.name, outcome = %msg, "rux: ran scheduled task");
                msg
            }
            Err(err) => {
                tracing::warn!(schedule_id = s.id, name = %s.name, error = %err, "rux: scheduled task failed");
                format!("error: {err}")
            }
        };

        let _ = sqlx::query(
            "UPDATE rux_schedules SET last_run_at = $2, last_result = $3, run_count = run_count + 1, updated = NOW() WHERE id = $1",
        )
        .bind(s.id)
        .bind(now)
        .bind(outcome)
        .execute(state.database.write())
        .await;
    }

    Ok(())
}

pub struct CreateSchedule;

#[async_trait::async_trait]
impl Tool for CreateSchedule {
    fn name(&self) -> &'static str {
        "create_schedule"
    }

    fn description(&self, context: &Context) -> String {
        format!(
            "Schedule a recurring (daily, weekly, interval) or one-shot (once) task on this server in {} time. Supported kinds: \"giveaway\" (starts a giveaway using normal giveaway caps/rules, e.g. daily speed giveaway at 14:00 with duration \"2h\") and \"message\" (posts a message to a channel, link previews suppressed, no pings).",
            context.config.tz().name(),
        )
    }

    fn parameters(&self) -> Value {
        schema(
            json!({
                "name": { "type": "string", "description": "Short label, e.g. \"Daily 2pm speed giveaway\"." },
                "kind": { "type": "string", "enum": ["giveaway", "message"], "description": "What runs on each trigger." },
                "schedule_type": { "type": "string", "enum": ["daily", "weekly", "interval", "once"], "description": "Recurrence mode." },
                "time_of_day": { "type": "string", "description": "24-hour \"HH:MM\" in rux's time zone (required for daily and weekly), e.g. \"14:00\"." },
                "weekdays": { "type": "array", "items": { "type": "integer" }, "description": "For weekly only: ISO days 1 (Mon) through 7 (Sun), e.g. [1, 3, 5]." },
                "interval_minutes": { "type": "integer", "description": "For interval only: minutes between runs (5 to 43200). Example: 1560 (26h) shifts 2h later every day; 2880 (48h) runs every 2 days." },
                "run_at": { "type": "string", "description": "For once: exact time to run. For interval: optional first run anchor (e.g. \"2026-12-21 14:00\" in rux's time zone); omit to start one interval from now." },
                "prize_kind": { "type": "string", "enum": ["credits", "tokens", "plus_days", "plusplus_days"], "description": "Giveaway only: prize unit (default credits)." },
                "credits": { "type": "integer", "description": "Giveaway only: prize amount per winner." },
                "duration": { "type": "string", "description": "Giveaway only: how long entrants have to enter, e.g. \"2h\" or \"30m\"." },
                "winners": { "type": "integer", "description": "Giveaway only: number of winners (default 1)." },
                "exclude_recent_winners": { "type": "integer", "description": "Giveaway only: skip winners of the last N giveaways." },
                "title": { "type": "string", "description": "Giveaway only: optional headline, e.g. \"Daily Speed Giveaway\"." },
                "channel": { "type": "string", "description": "Channel (#name, <#id> or id). For giveaways, optional if the default giveaway channel is set." },
                "content": { "type": "string", "description": "Message only: text to post (max 2000 chars)." },
            }),
            &["name", "kind", "schedule_type"],
        )
    }

    async fn execute(&self, context: &Context, arguments: &Value) -> Result<ToolResult, ToolError> {
        let count: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM rux_schedules WHERE guild_id = $1",
        )
        .bind(&context.guild_id)
        .fetch_one(context.state.database.read())
        .await?;
        if count >= MAX_SCHEDULES_PER_GUILD {
            return Err(ToolError::invalid(format!(
                "This server already has {MAX_SCHEDULES_PER_GUILD} scheduled tasks. Delete an unused one first."
            )));
        }

        let name = required(arguments, "name")?;
        if name.chars().count() > 120 {
            return Err(ToolError::invalid("name must be 120 characters or fewer."));
        }
        let kind = required(arguments, "kind")?.to_ascii_lowercase();
        let schedule_type = required(arguments, "schedule_type")?.to_ascii_lowercase();
        let zone = context.config.tz();
        let now = Utc::now();

        let (time_of_day, weekdays_json, interval_minutes, next_run_at) = match schedule_type.as_str() {
            "daily" => {
                let hhmm = normalize_hhmm(&required(arguments, "time_of_day")?)?;
                let next = compute_next_run("daily", Some(&hhmm), &[], None, now, zone)?;
                (Some(hhmm), None, None, next)
            }
            "weekly" => {
                let hhmm = normalize_hhmm(&required(arguments, "time_of_day")?)?;
                let days = parse_weekdays(&arguments["weekdays"])?;
                let next = compute_next_run("weekly", Some(&hhmm), &days, None, now, zone)?;
                (Some(hhmm), Some(json!(days)), None, next)
            }
            "interval" => {
                let mins = int(arguments, "interval_minutes")
                    .ok_or_else(|| ToolError::invalid("interval_minutes is required for interval schedules."))?;
                let next = match string(arguments, "run_at") {
                    Some(raw) => {
                        // Validate interval bounds even when an explicit anchor is given.
                        let _ = compute_next_run("interval", None, &[], Some(mins), now, zone)?;
                        let parsed = time::parse(&raw, context.config.now())
                            .map_err(ToolError::Invalid)?
                            .with_timezone(&Utc);
                        if parsed <= now {
                            return Err(ToolError::invalid("run_at must be in the future."));
                        }
                        parsed
                    }
                    None => compute_next_run("interval", None, &[], Some(mins), now, zone)?,
                };
                (None, None, Some(mins as i32), next)
            }
            "once" => {
                let run_at_raw = required(arguments, "run_at")?;
                let parsed = time::parse(&run_at_raw, context.config.now())
                    .map_err(ToolError::Invalid)?
                    .with_timezone(&Utc);
                if parsed <= now {
                    return Err(ToolError::invalid("run_at must be in the future."));
                }
                (None, None, None, parsed)
            }
            other => {
                return Err(ToolError::invalid(format!(
                    "schedule_type must be daily, weekly, interval, or once (got \"{other}\")."
                )));
            }
        };

        let payload = validate_payload(context, &kind, arguments).await?;

        let row: Schedule = sqlx::query_as(sqlx::AssertSqlSafe(format!(
            "INSERT INTO rux_schedules
             (guild_id, name, kind, payload, schedule_type, time_of_day, weekdays, interval_minutes, next_run_at,
              created_by_discord_id, created_by_account_id, created_by_user_uuid)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
             RETURNING {COLUMNS}"
        )))
        .bind(&context.guild_id)
        .bind(&name)
        .bind(&kind)
        .bind(&payload)
        .bind(&schedule_type)
        .bind(&time_of_day)
        .bind(&weekdays_json)
        .bind(interval_minutes)
        .bind(next_run_at)
        .bind(&context.actor_discord_id)
        .bind(context.actor_account_id)
        .bind(context.actor_user_uuid)
        .fetch_one(context.state.database.write())
        .await?;

        Ok(ToolResult::json(&json!({
            "created": true,
            "schedule": schedule_summary(&row, zone),
        })))
    }
}

pub struct ListSchedules;

#[async_trait::async_trait]
impl Tool for ListSchedules {
    fn name(&self) -> &'static str {
        "list_schedules"
    }

    fn description(&self, _context: &Context) -> String {
        "List this server's scheduled/recurring tasks (active and paused), with next run time, last run, and run count.".into()
    }

    fn parameters(&self) -> Value {
        schema(json!({}), &[])
    }

    async fn execute(&self, context: &Context, _arguments: &Value) -> Result<ToolResult, ToolError> {
        let zone = context.config.tz();
        let rows: Vec<Schedule> = sqlx::query_as(sqlx::AssertSqlSafe(format!(
            "SELECT {COLUMNS} FROM rux_schedules WHERE guild_id = $1 ORDER BY id ASC"
        )))
        .bind(&context.guild_id)
        .fetch_all(context.state.database.read())
        .await?;

        Ok(ToolResult::json(&json!({
            "timezone": zone.name(),
            "schedules": rows.iter().map(|s| schedule_summary(s, zone)).collect::<Vec<_>>(),
        })))
    }
}

pub struct UpdateSchedule;

#[async_trait::async_trait]
impl Tool for UpdateSchedule {
    fn name(&self) -> &'static str {
        "update_schedule"
    }

    fn description(&self, _context: &Context) -> String {
        "Pause/resume a scheduled task, rename it, or update its time/days/interval.".into()
    }

    fn parameters(&self) -> Value {
        schema(
            json!({
                "schedule_id": { "type": "integer", "description": "ID from list_schedules." },
                "enabled": { "type": "boolean", "description": "true to enable/resume, false to pause." },
                "name": { "type": "string" },
                "time_of_day": { "type": "string", "description": "24-hour \"HH:MM\" in rux's time zone." },
                "weekdays": { "type": "array", "items": { "type": "integer" }, "description": "ISO days 1=Mon..7=Sun." },
                "interval_minutes": { "type": "integer" },
            }),
            &["schedule_id"],
        )
    }

    async fn execute(&self, context: &Context, arguments: &Value) -> Result<ToolResult, ToolError> {
        let id = int(arguments, "schedule_id")
            .ok_or_else(|| ToolError::invalid("schedule_id is required."))?;
        let existing: Schedule = sqlx::query_as(sqlx::AssertSqlSafe(format!(
            "SELECT {COLUMNS} FROM rux_schedules WHERE id = $1 AND guild_id = $2"
        )))
        .bind(id)
        .bind(&context.guild_id)
        .fetch_optional(context.state.database.read())
        .await?
        .ok_or_else(|| ToolError::invalid(format!("No schedule #{id} on this server.")))?;

        let zone = context.config.tz();
        let name = string(arguments, "name").unwrap_or(existing.name);
        let enabled = if arguments.get("enabled").is_some() {
            boolean(arguments, "enabled", existing.enabled)
        } else {
            existing.enabled
        };
        let time_of_day = match string(arguments, "time_of_day") {
            Some(raw) => Some(normalize_hhmm(&raw)?),
            None => existing.time_of_day,
        };
        let weekdays_val = if arguments.get("weekdays").is_some() {
            Some(json!(parse_weekdays(&arguments["weekdays"])?))
        } else {
            existing.weekdays
        };
        let interval_minutes = int(arguments, "interval_minutes")
            .map(|m| m as i32)
            .or(existing.interval_minutes);

        let weekdays_vec: Vec<u32> = weekdays_val
            .as_ref()
            .and_then(Value::as_array)
            .map(|arr| arr.iter().filter_map(|v| v.as_u64().map(|n| n as u32)).collect())
            .unwrap_or_default();

        let next_run_at = if existing.schedule_type == "once" {
            existing.next_run_at
        } else {
            compute_next_run(
                &existing.schedule_type,
                time_of_day.as_deref(),
                &weekdays_vec,
                interval_minutes.map(i64::from),
                Utc::now(),
                zone,
            )?
        };

        let updated: Schedule = sqlx::query_as(sqlx::AssertSqlSafe(format!(
            "UPDATE rux_schedules
             SET name = $3, enabled = $4, time_of_day = $5, weekdays = $6, interval_minutes = $7, next_run_at = $8, updated = NOW()
             WHERE id = $1 AND guild_id = $2
             RETURNING {COLUMNS}"
        )))
        .bind(id)
        .bind(&context.guild_id)
        .bind(&name)
        .bind(enabled)
        .bind(&time_of_day)
        .bind(&weekdays_val)
        .bind(interval_minutes)
        .bind(next_run_at)
        .fetch_one(context.state.database.write())
        .await?;

        Ok(ToolResult::json(&json!({
            "updated": true,
            "schedule": schedule_summary(&updated, zone),
        })))
    }
}

pub struct DeleteSchedule;

#[async_trait::async_trait]
impl Tool for DeleteSchedule {
    fn name(&self) -> &'static str {
        "delete_schedule"
    }

    fn description(&self, _context: &Context) -> String {
        "Permanently delete a scheduled task by ID.".into()
    }

    fn parameters(&self) -> Value {
        schema(
            json!({
                "schedule_id": { "type": "integer", "description": "ID from list_schedules." },
            }),
            &["schedule_id"],
        )
    }

    async fn execute(&self, context: &Context, arguments: &Value) -> Result<ToolResult, ToolError> {
        let id = int(arguments, "schedule_id")
            .ok_or_else(|| ToolError::invalid("schedule_id is required."))?;
        let deleted = sqlx::query("DELETE FROM rux_schedules WHERE id = $1 AND guild_id = $2")
            .bind(id)
            .bind(&context.guild_id)
            .execute(context.state.database.write())
            .await?
            .rows_affected();
        if deleted == 0 {
            return Err(ToolError::invalid(format!("No schedule #{id} on this server.")));
        }
        Ok(ToolResult::json(&json!({ "deleted": true, "id": id })))
    }
}

pub fn tools() -> Vec<Box<dyn Tool>> {
    vec![
        Box::new(CreateSchedule),
        Box::new(ListSchedules),
        Box::new(UpdateSchedule),
        Box::new(DeleteSchedule),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn computes_daily_before_and_after_time() {
        let zone: Tz = "Europe/Paris".parse().unwrap();
        // 2026-12-20 12:00 CET = 11:00 UTC -> next 14:00 CET is same day 13:00 UTC
        let before: DateTime<Utc> = "2026-12-20T11:00:00Z".parse().unwrap();
        let next = compute_next_run("daily", Some("14:00"), &[], None, before, zone).unwrap();
        assert_eq!(next.to_rfc3339(), "2026-12-20T13:00:00+00:00");

        // 2026-12-20 14:00 CET = 13:00 UTC -> next 14:00 CET is next day 13:00 UTC
        let at: DateTime<Utc> = "2026-12-20T13:00:00Z".parse().unwrap();
        let next2 = compute_next_run("daily", Some("14:00"), &[], None, at, zone).unwrap();
        assert_eq!(next2.to_rfc3339(), "2026-12-21T13:00:00+00:00");
    }

    #[test]
    fn computes_weekly_and_interval() {
        let zone: Tz = "UTC".parse().unwrap();
        // 2026-12-20 is Sunday (ISO 7)
        let sun: DateTime<Utc> = "2026-12-20T15:00:00Z".parse().unwrap();
        // Weekly Mon (1) and Wed (3) at 14:00 -> Monday 2026-12-21 14:00
        let next = compute_next_run("weekly", Some("14:00"), &[1, 3], None, sun, zone).unwrap();
        assert_eq!(next.to_rfc3339(), "2026-12-21T14:00:00+00:00");

        let iv = compute_next_run("interval", None, &[], Some(60), sun, zone).unwrap();
        assert_eq!(iv.to_rfc3339(), "2026-12-20T16:00:00+00:00");
        assert!(compute_next_run("interval", None, &[], Some(1), sun, zone).is_err());
    }
}
