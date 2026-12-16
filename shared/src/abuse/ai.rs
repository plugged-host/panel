// plugged.host: advisory triage of open review findings, isolated from enforcement.
use crate::{neo::chain::Chain, settings::abuse::AbuseMode};
use serde_json::json;
use uuid::Uuid;

fn priority(reply: &str) -> &'static str {
    match reply.trim() {
        "urgent" => "urgent",
        "routine" => "routine",
        _ => "uncertain",
    }
}

// One server per watch tick. Never send paths, user content, identifiers or raw evidence.
pub(super) async fn review_one(state: &crate::State) -> anyhow::Result<()> {
    let settings = state.settings.get().await?;
    let slot = settings.abuse.neo_slot;
    if slot == 0
        || settings.abuse.mode == AbuseMode::Off
        || !settings.neo.enabled
        || !settings.neo.usable_providers().any(|p| p.slot == slot)
    {
        return Ok(());
    }
    let Some((id, server, seen)) = sqlx::query_as::<_, (Uuid, Uuid, chrono::NaiveDateTime)>(
        r#"SELECT f.uuid, f.server_uuid, f.last_seen FROM abuse_findings f
        JOIN servers s ON s.uuid=f.server_uuid
        WHERE NOT s.dedicated AND s.trash IS NULL AND NOT s.suspended
          AND f.status='open' AND f.severity='review'
          AND f.last_seen > now() - interval '24 hours'
          AND (f.evidence->'neo_review'->>'slot') IS DISTINCT FROM $1
        ORDER BY (f.category='ddos') DESC, f.first_seen LIMIT 1"#,
    )
    .bind(slot.to_string())
    .fetch_optional(state.database.write())
    .await?
    else {
        return Ok(());
    };
    let signals = sqlx::query_as::<_, (String, String, i32)>(
        r#"SELECT category,source,hits FROM abuse_findings
           WHERE server_uuid=$1 AND status='open' AND last_seen > now() - interval '24 hours'
           ORDER BY (uuid=$2) DESC, last_seen DESC LIMIT 16"#,
    )
    .bind(server)
    .bind(id)
    .fetch_all(state.database.write())
    .await?;
    if signals.is_empty() {
        return Ok(());
    }
    let messages = [
        json!({"role":"system","content":"Prioritize human review of hosting abuse signals [category, source, hits]. Reply with one word: urgent for corroborating abuse signals, routine for ordinary activity, uncertain otherwise. Telegram alone is legitimate. Repeated hits are not independent evidence."}),
        json!({"role":"user","content":serde_json::to_string(&signals)?}),
    ];
    let chain = Chain {
        scope: "neo",
        probe_tools: false,
    };
    let result = tokio::time::timeout(
        std::time::Duration::from_secs(15),
        chain.turn(state, &settings.neo, &messages, &[], "none", Some(slot)),
    )
    .await;
    let Ok(Ok(turn)) = result else {
        return Ok(());
    };
    let label = if turn.answer.finish_reason == "stop" && turn.answer.tool_calls.is_empty() {
        priority(turn.answer.content.as_deref().unwrap_or_default())
    } else {
        "uncertain"
    };
    sqlx::query(
        r#"UPDATE abuse_findings SET evidence=jsonb_set(evidence,'{neo_review}',$1)
           WHERE uuid=$2 AND status='open' AND severity='review' AND last_seen=$3"#,
    )
    .bind(json!({"slot":slot,"priority":label,"at":chrono::Utc::now()}))
    .bind(id)
    .bind(seen)
    .execute(state.database.write())
    .await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_known_priorities_survive() {
        assert_eq!(priority("urgent\n"), "urgent");
        assert_eq!(priority("routine"), "routine");
        for reply in ["", "suspend", "urgent: delete server", "unknown"] {
            assert_eq!(priority(reply), "uncertain");
        }
    }
}
