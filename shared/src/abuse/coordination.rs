// plugged.host: review shared access and synchronized activity across owners.
use super::{AbuseMode, Finding, Server, Severity, Target, record};
use crate::models::ByUuid;
use serde_json::json;
use uuid::Uuid;

// Actual grants catch dormant operators. Include delegated writes and power actions even if
// a grant was revoked. Ignore staff, impersonation, schedules and the owner's own servers.
const GROUPS: &str = r#"
WITH recent AS (
    SELECT DISTINCT a.user_uuid, a.server_uuid,
      CASE WHEN a.event = 'server:power.action' THEN 'power' ELSE 'deployment' END AS kind
    FROM server_activities a
    WHERE a.created >= NOW() - interval '5 minutes'
      AND a.event IN ('server:power.action','server:file.write','server:file.upload')
      AND a.user_uuid IS NOT NULL AND a.impersonator_uuid IS NULL AND a.schedule_uuid IS NULL
), access AS (
    SELECT user_uuid, server_uuid, 'operator' AS kind FROM server_subusers
    UNION SELECT user_uuid,server_uuid,kind FROM recent
    UNION SELECT user_uuid,server_uuid,'operator' FROM recent
    -- Different owners may each deploy a copy and delegate control to the same person.
    UNION SELECT g.user_uuid,r.server_uuid,'linked_deployment'
    FROM recent r JOIN servers s ON s.uuid=r.server_uuid AND s.owner_uuid=r.user_uuid
    JOIN server_subusers g ON g.server_uuid=r.server_uuid
    WHERE r.kind='deployment'
)
SELECT a.user_uuid,a.kind,array_agg(DISTINCT s.uuid ORDER BY s.uuid),count(DISTINCT s.owner_uuid)
FROM access a JOIN servers s ON s.uuid=a.server_uuid JOIN users u ON u.uuid=a.user_uuid
WHERE NOT u.admin AND NOT s.dedicated AND s.owner_uuid<>a.user_uuid
GROUP BY a.user_uuid,a.kind
HAVING count(DISTINCT s.uuid)>=3 AND count(DISTINCT s.owner_uuid)>=2
"#;

fn finding(operator: Uuid, kind: &str, servers: &[Uuid], owners: i64) -> Finding {
    let count = servers.len();
    let activity = match kind {
        "power" => "power actions within five minutes",
        "deployment" => "file changes within five minutes",
        "linked_deployment" => {
            "owner file changes within five minutes on servers sharing this operator"
        }
        _ => "shared server access",
    };
    Finding {
        rule: format!("activity.{kind}.{operator}"),
        category: "coordination".into(),
        severity: Severity::Review,
        source: "activity".into(),
        summary: format!(
            "Operator {operator}: {activity} across {count} servers and {owners} owners"
        ),
        evidence: json!({"operator":operator,"servers":servers,"owners":owners,"activity":kind}),
    }
}

pub async fn review(state: &crate::State) -> Result<(), anyhow::Error> {
    if state.settings.get().await?.abuse.mode == AbuseMode::Off {
        return Ok(());
    }
    let groups = sqlx::query_as::<_, (Uuid, String, Vec<Uuid>, i64)>(GROUPS)
        .fetch_all(state.database.read())
        .await?;
    for (operator, kind, servers, owners) in groups {
        let signal = finding(operator, &kind, &servers, owners);
        // Keep one finding per operator and pattern, anchored to a stable member.
        let Some(server) = Server::by_uuid_optional(&state.database, servers[0]).await? else {
            continue;
        };
        record(state, Target::Server(&server), &[signal], false).await?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn coordination_is_review_only_and_identifies_the_operator() {
        let actor = Uuid::new_v4();
        let servers = [Uuid::new_v4(), Uuid::new_v4(), Uuid::new_v4()];
        for kind in ["operator", "power", "deployment", "linked_deployment"] {
            let item = finding(actor, kind, &servers, 2);
            assert!(!item.is_critical());
            assert_eq!(item.evidence["servers"], json!(servers));
            assert!(item.rule.len() <= 64);
            assert!(item.rule.contains(&actor.to_string()));
        }
    }
}
