//! plugged.host: platform tiers (`Core`, `Edge`, `Atlas`).
//!
//! User-facing strings, API responses and error messages must only ever use the
//! marketing names **Core**, **Edge** and **Atlas** — never underlying provider names.

use serde::{Deserialize, Serialize};
use utoipa::ToSchema;

/// The node role reserved for internal Atlas gateway virtual nodes.
pub const ATLAS_NODE_ROLE: &str = "atlas";
/// Edge nodes pause deployment at 90% load/memory/disk (and trigger DSS scale-out).
pub const EDGE_PAUSE_PERCENT: i32 = 90;
/// Atlas servers expose at most 3 forwarded TCP ports.
pub const ATLAS_MAX_PORTS: i32 = 3;
/// Edge default node specs (128 GiB RAM in MiB, 16 performance vCPUs, 500 GB volume).
pub const EDGE_NODE_MEMORY_MB: i64 = 131_072;
pub const EDGE_NODE_VCPUS: i32 = 16;
pub const EDGE_NODE_VOLUME_GB: i32 = 500;
/// Atlas default max session duration (23h50m, cleanly under the 24h ceiling).
pub const ATLAS_MAX_SESSION_MINUTES: i32 = 1430;

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Hash, Serialize, Deserialize, ToSchema)]
#[serde(rename_all = "lowercase")]
pub enum Platform {
    #[default]
    Core,
    Edge,
    Atlas,
}

impl Platform {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Core => "core",
            Self::Edge => "edge",
            Self::Atlas => "atlas",
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::Core => "Core",
            Self::Edge => "Edge",
            Self::Atlas => "Atlas",
        }
    }

    pub fn parse(value: &str) -> Self {
        match value.trim().to_ascii_lowercase().as_str() {
            "edge" => Self::Edge,
            "atlas" => Self::Atlas,
            _ => Self::Core,
        }
    }

    pub fn parse_strict(value: &str) -> Option<Self> {
        match value.trim().to_ascii_lowercase().as_str() {
            "core" => Some(Self::Core),
            "edge" => Some(Self::Edge),
            "atlas" => Some(Self::Atlas),
            _ => None,
        }
    }

    pub fn capabilities(self) -> PlatformCapabilities {
        match self {
            Self::Core => PlatformCapabilities {
                supports_udp: true,
                max_ports: None,
                requires_subdomain: false,
                always_on: true,
                auto_provision: false,
                first_subdomain_free: false,
            },
            Self::Edge => PlatformCapabilities {
                supports_udp: true,
                max_ports: None,
                requires_subdomain: false,
                always_on: true,
                auto_provision: true,
                first_subdomain_free: false,
            },
            Self::Atlas => PlatformCapabilities {
                supports_udp: false,
                max_ports: Some(ATLAS_MAX_PORTS),
                requires_subdomain: true,
                always_on: false,
                auto_provision: true,
                first_subdomain_free: true,
            },
        }
    }
}

impl std::fmt::Display for Platform {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(self.as_str())
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, ToSchema)]
pub struct PlatformCapabilities {
    pub supports_udp: bool,
    /// `None` means the platform uses standard allocation limits.
    pub max_ports: Option<i32>,
    pub requires_subdomain: bool,
    pub always_on: bool,
    pub auto_provision: bool,
    /// Only Atlas grants the mandatory first subdomain free of token deposit.
    pub first_subdomain_free: bool,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_and_labels_platforms() {
        assert_eq!(Platform::parse("core"), Platform::Core);
        assert_eq!(Platform::parse("EDGE"), Platform::Edge);
        assert_eq!(Platform::parse("atlas"), Platform::Atlas);
        assert_eq!(Platform::parse("unknown"), Platform::Core);
        assert_eq!(Platform::parse_strict("unknown"), None);
        assert_eq!(Platform::Core.label(), "Core");
        assert_eq!(Platform::Edge.label(), "Edge");
        assert_eq!(Platform::Atlas.label(), "Atlas");
    }

    #[test]
    fn atlas_and_edge_capabilities_match_contract() {
        let atlas = Platform::Atlas.capabilities();
        assert!(!atlas.supports_udp);
        assert_eq!(atlas.max_ports, Some(3));
        assert!(atlas.requires_subdomain);
        assert!(!atlas.always_on);
        assert!(atlas.first_subdomain_free);

        let edge = Platform::Edge.capabilities();
        assert!(edge.supports_udp);
        assert!(edge.always_on);
        assert!(edge.auto_provision);
        assert!(!edge.first_subdomain_free);

        let core = Platform::Core.capabilities();
        assert!(core.supports_udp);
        assert!(!core.auto_provision);
        assert!(!core.first_subdomain_free);
    }
}
