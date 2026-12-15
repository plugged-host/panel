//! plugged.host: player-facing excerpts adapted from docs/features, independent of live state.
use super::{Tool, ToolContext, ToolError, ToolOutcome, ToolResult, ToolScope};
use serde_json::{Value, json};
use std::borrow::Cow;

pub struct HostGuide;

// Keep the schema and the allowed lookups together. No user-supplied path or URL is opened.
const TOPICS: &[(&str, &str)] = &[
    (
        "creation",
        "Compare each requested dimension with the remaining allowance, including server count. A size can fit total RAM but exceed remaining disk or CPU. A locked location needs access, a full location lacks capacity. Check the current choices before suggesting a smaller size or another location. When an allowance drops, only usage above the new allowance up to the reduction is reclaimed across servers. If resources changed, compare the account allowance and each server's Settings before blaming a crash. Never delete a server to diagnose quota.",
    ),
    (
        "startup",
        "Read the panel state before the console. A setup prompt, pending install, restore, queue or waiting room needs its own next step when shown. Repeating Start cannot fix a pending gate. An empty console during a gate is expected. For an exit after launch, match the failing path or variable to Startup and the actual file names, including case. Check runtime compatibility and available disk. A refused custom command is not saved. Read the refusal and use an allowed command. Do not work around the check.",
    ),
    (
        "network",
        "Get the current address from the panel. Network shows allocated ports. A setting in a file alone cannot allocate a port. A locked allocation cannot be removed by the user. Compare the configured listener, protocol and primary or extra allocation. After a move or recovery check Notifications for a changed address. Test the direct panel hostname and port before debugging a custom name. If only one player fails, compare client version, access list and their exact error with a working player. Never expose a management port to fix a game connection.",
    ),
    (
        "files",
        "Settings → SFTP Information requires files.sftp. Use SFTP with the host, port and username shown there, separate from the game address. For login failures check the protocol and account permissions before touching server files. For upload failures compare free disk, target directory and file permissions. Check for an extra directory level after extraction. Before replacing a world or database, stop writes and preserve a separate copy. Avoid printing configuration values that contain credentials.",
    ),
    (
        "backups",
        "Account → Backups shows the newest finished successful copy for each eligible server. Waiting for the first copy means no completed copy is available there yet. Use the server's Backups page for specific restore points. System Backups are read-only to players. For a deleted server look for an available download and its Kept until date if retention is enabled. A download does not recreate a server. Confirm the target and timestamp, preserve newer changes separately and verify completion before starting. Never promise recovery from an incomplete or missing copy.",
    ),
    (
        "performance",
        "Separate slow joins, high network latency, slow game ticks and a process being killed. Compare timestamps, player count and resource graphs under the same workload. High allocated memory alone does not establish an out-of-memory kill. Check the exit reason, disk errors and recent changes. If one extension is implicated, preserve its data and test one reversible change. Recheck under similar load before recommending more resources. Multiple unrelated servers failing together warrant checking incident reports before changing configs.",
    ),
    (
        "minecraft",
        "Identify edition, game version, server software and loader before picking content. Match plugins to the server API and mods to the loader, game version and dependencies. A client-only mod can break a dedicated server. For startup failures find the first relevant caused-by line and the named dependency. Before changing versions or modpacks protect worlds and configuration. Do not open a newer world on an older release without a safe copy. For Bedrock via Geyser use its assigned Bedrock port and UDP. Check the edition and port before changing authentication.",
    ),
    (
        "access",
        "Distinguish a missing sidebar action from a failed action. Confirm the selected server, owner or subuser role and the permission for that operation. Startup command selection and permission for a custom command are separate. A server suspension, an account restriction and an idle restore screen have different remedies. Use the displayed reason and official review route. For a disputed charge collect time, amount and transaction reference privately. Check history before suggesting a retry. Never promise a refund or ask for payment credentials.",
    ),
];

fn lookup(topic: &str) -> Option<&'static str> {
    TOPICS
        .iter()
        .find(|(key, _)| *key == topic)
        .map(|(_, text)| *text)
}

#[async_trait::async_trait]
impl Tool for HostGuide {
    fn name(&self) -> &'static str {
        "host_guide"
    }
    fn description(&self) -> Cow<'static, str> {
        "Look up a player support guide by topic. General guidance only. Check enabled features, permissions and current state separately.".into()
    }
    fn parameters(&self) -> Value {
        let topics: Vec<_> = TOPICS.iter().map(|(key, _)| key).collect();
        json!({"type":"object","properties":{"topic":{"type":"string","enum":topics}},"required":["topic"],"additionalProperties":false})
    }
    fn scope(&self) -> ToolScope {
        ToolScope::Any
    }
    fn summarize(&self, _: &Value) -> String {
        "Read host guide".into()
    }
    async fn execute(&self, _: &ToolContext<'_>, arguments: &Value) -> ToolOutcome {
        let text = arguments["topic"]
            .as_str()
            .and_then(lookup)
            .ok_or_else(|| ToolError::invalid("Choose a listed guide topic."))?;
        Ok(ToolResult::ok(text))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn guide_only_reads_listed_topics() {
        for (key, text) in TOPICS {
            assert_eq!(lookup(key), Some(*text));
        }
        assert_eq!(lookup("../settings"), None);
        assert_eq!(HostGuide.risk(&Value::Null), super::super::ToolRisk::Read);
    }
}
