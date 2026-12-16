// plugged.host: Neo review with independent checks before a reversible suspension.
use crate::{models::ByUuid, neo::chain::Chain, settings::abuse::AbuseMode};
use serde_json::json;
use uuid::Uuid;

fn may_suspend(reply: &str, corroborated: bool, mode: AbuseMode) -> bool {
    mode == AbuseMode::Suspend && corroborated && reply.trim() == "suspend"
}

fn priority(reply: &str) -> &'static str {
    match reply.trim() {
        "urgent" | "suspend" => "urgent",
        "routine" => "routine",
        _ => "uncertain",
    }
}

// One server per watch tick. Never send paths, user content, identifiers or raw evidence.
pub(super) async fn review_one(state: &crate::State) -> anyhow::Result<()> {
    let (slot, mode, enabled) = state
        .settings
        .get_as(|s| (s.abuse.neo_slot, s.abuse.mode, s.neo.enabled))
        .await?;
    if slot == 0 || mode == AbuseMode::Off || !enabled {
        return Ok(());
    }
    let Some((id, server, seen)) = sqlx::query_as::<_, (Uuid, Uuid, chrono::NaiveDateTime)>(
        r#"SELECT f.uuid, f.server_uuid, f.last_seen FROM abuse_findings f
        JOIN servers s ON s.uuid=f.server_uuid
        WHERE NOT s.dedicated AND s.trash IS NULL AND NOT s.suspended
          AND f.status='open' AND f.severity='review'
          AND f.last_seen > now() - interval '24 hours'
          AND (f.evidence->'neo_review'->>'slot') IS DISTINCT FROM $1
        ORDER BY (f.rule='network.ddos' AND f.evidence ? 'repeated_flood') DESC, (f.category='ddos') DESC, f.first_seen LIMIT 1"#,
    )
    .bind(slot.to_string())
    .fetch_optional(state.database.write())
    .await?
    else {
        return Ok(());
    };
    let (neo, _) = crate::rux::ai::providers(state).await?;
    if !neo.usable_providers().any(|p| p.slot == slot) {
        tracing::warn!(slot, "abuse review provider unavailable");
        return Ok(());
    }
    let corroborated = sqlx::query_scalar::<_, bool>(CORROBORATED)
        .bind(id)
        .bind(seen)
        .fetch_one(state.database.write())
        .await?;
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
        json!({"role":"system","content":"Prioritize human review of hosting abuse signals [category, source, hits]. Reply with one word: suspend only if corroborated is true (recent Telegram attack terminology in code plus repeated heavy outbound traffic) and you are certain of active DDoS abuse, urgent for corroborating abuse signals, routine for ordinary activity, uncertain otherwise. Telegram alone is legitimate. Repeated hits are not independent evidence."}),
        json!({"role":"user","content":json!({"corroborated":corroborated,"signals":signals}).to_string()}),
    ];
    let chain = Chain {
        scope: "neo",
        probe_tools: false,
    };
    let result = tokio::time::timeout(
        std::time::Duration::from_secs(15),
        chain.turn(state, &neo, &messages, &[], "none", Some(slot)),
    )
    .await;
    let Ok(Ok(turn)) = result else {
        return Ok(());
    };
    let reply = if turn.answer.finish_reason == "stop" && turn.answer.tool_calls.is_empty() {
        turn.answer.content.as_deref().unwrap_or_default()
    } else {
        "uncertain"
    };
    let label = priority(reply);
    let updated = sqlx::query(
        r#"UPDATE abuse_findings SET evidence=jsonb_set(evidence,'{neo_review}',$1)
           WHERE uuid=$2 AND status='open' AND severity='review' AND last_seen=$3"#,
    )
    .bind(json!({"slot":slot,"priority":label,"corroborated":corroborated,"requested_suspension":reply.trim()=="suspend","at":chrono::Utc::now()}))
    .bind(id)
    .bind(seen)
    .execute(state.database.write())
    .await?;
    if updated.rows_affected() == 1 && may_suspend(reply, corroborated, mode) {
        let _lock = state
            .cache
            .lock(format!("abuse::suspend::{server}"), Some(60), Some(15_000))
            .await?;
        let Some(mut target) = super::Server::by_uuid_optional(&state.database, server).await?
        else {
            return Ok(());
        };
        if target.suspended
            || target.dedicated
            || !state
                .settings
                .get_as(|s| {
                    s.neo.enabled && s.abuse.mode == AbuseMode::Suspend && s.abuse.neo_slot == slot
                })
                .await?
            || !sqlx::query_scalar::<_, bool>(CORROBORATED)
                .bind(id)
                .bind(seen)
                .fetch_one(state.database.write())
                .await?
        {
            return Ok(());
        }
        let reason = "Neo abuse hold for staff review: repeated heavy outbound traffic and Telegram attack indicators in files";
        target
            .suspend(
                state,
                crate::models::server::suspension::Suspend {
                    kind: crate::models::server::suspension::SuspensionKind::Abuse,
                    reason: Some(reason.into()),
                    by: None,
                    delete_at: None,
                },
            )
            .await?;
        sqlx::query("UPDATE abuse_findings SET status='actioned',action='neo_suspended',actioned=NOW() WHERE uuid=$1 AND status='open'").bind(id).execute(state.database.write()).await?;
        super::alert(state, super::Target::Server(&target), &[reason], true, mode).await;
    }
    Ok(())
}

const CORROBORATED: &str = r#"SELECT EXISTS(
    SELECT 1 FROM abuse_findings n JOIN abuse_findings f ON f.server_uuid=n.server_uuid
    JOIN servers s ON s.uuid=n.server_uuid
    WHERE n.uuid=$1 AND n.last_seen=$2 AND n.status='open' AND n.severity='review'
      AND n.rule='network.ddos' AND n.last_seen > now()-interval '3 minutes'
      AND n.evidence @> '{"repeated_flood":true}'
      AND f.rule='files.ddos' AND f.status='open' AND f.severity='review'
      AND f.last_seen > now()-interval '3 hours'
      AND f.evidence @> '{"matches":[{"label":"Telegram integration with attack terminology"}]}'
      AND NOT s.suspended AND NOT s.dedicated AND s.trash IS NULL
)"#;

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn suspension_requires_all_three_conditions() {
        assert!(may_suspend("suspend", true, AbuseMode::Suspend));
        assert!(!may_suspend("suspend", false, AbuseMode::Suspend));
        for mode in [AbuseMode::Report, AbuseMode::Off] {
            assert!(!may_suspend("suspend", true, mode));
        }
        for reply in ["urgent", "uncertain", "suspend?", "routine", ""] {
            assert!(!may_suspend(reply, true, AbuseMode::Suspend));
        }
    }

    #[test]
    fn only_known_priorities_survive() {
        assert_eq!(priority("urgent\n"), "urgent");
        assert_eq!(priority("routine"), "routine");
        for reply in ["", "urgent: delete server", "unknown"] {
            assert_eq!(priority(reply), "uncertain");
        }
    }
}
