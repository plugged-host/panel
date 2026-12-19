// plugged.host: Edge (DSS) settings section. Provider credentials live only in admin settings;
// user-facing copy only ever uses "Edge".

use super::{
    ExtensionSettings, SettingsDeserializeExt, SettingsDeserializer, SettingsSerializeExt,
    SettingsSerializer,
};
use compact_str::ToCompactString;
use garde::Validate;
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;

#[derive(Clone, ToSchema, Serialize, Deserialize)]
pub struct AppSettingsEdge {
    /// Enables automatic Edge region syncing and dynamic node provisioning.
    pub enabled: bool,
    /// API token for Edge cloud provider (stored encrypted, censored in API responses).
    #[serde(serialize_with = "super::noprofit::serialize_secret")]
    #[schema(value_type = Option<String>)]
    pub api_token: Option<compact_str::CompactString>,
    /// Organization slug where Edge apps/machines are created.
    pub org_slug: compact_str::CompactString,
    /// Prefix for auto-created app and hostname names (e.g. `ph-edge`).
    pub app_prefix: compact_str::CompactString,
    /// Admin › Domains UUID used for auto DNS A records on Edge nodes.
    pub node_domain_uuid: Option<uuid::Uuid>,
    /// OCI image reference running Docker + Calagopus Wings + Certbot.
    pub node_image: compact_str::CompactString,
    /// Machine memory in MiB (default: 131072 = 128 GiB).
    pub node_memory_mb: i64,
    /// Machine vCPU count (default: 16).
    pub node_vcpus: i32,
    /// Machine CPU class (default: `performance`).
    pub node_cpu_kind: compact_str::CompactString,
    /// Persistent volume size in GiB (default: 500, provider maximum).
    pub node_volume_gb: i32,
    /// Deployment pause line for Edge nodes in percent (default: 90).
    pub pause_percent: i32,
    /// TCP/UDP game port range exposed on each Edge node's dedicated IPv4.
    pub port_ranges: compact_str::CompactString,
    /// Maximum nodes per Edge location (`0` = unlimited).
    pub max_nodes_per_location: i32,
    /// Auto-destroy completely empty Edge nodes after this many minutes (`0` = never).
    pub idle_reap_minutes: i32,
    /// Default location tier for newly synced Edge locations (`None` = free for everyone).
    pub default_tier: Option<compact_str::CompactString>,
    /// Timestamp of last successful region sync (RFC 3339).
    pub last_synced_at: Option<compact_str::CompactString>,
}

impl Default for AppSettingsEdge {
    fn default() -> Self {
        Self {
            enabled: false,
            api_token: None,
            org_slug: "personal".into(),
            app_prefix: "ph-edge".into(),
            node_domain_uuid: None,
            node_image: compact_str::CompactString::default(),
            node_memory_mb: crate::platform::EDGE_NODE_MEMORY_MB,
            node_vcpus: crate::platform::EDGE_NODE_VCPUS,
            node_cpu_kind: "performance".into(),
            node_volume_gb: crate::platform::EDGE_NODE_VOLUME_GB,
            pause_percent: crate::platform::EDGE_PAUSE_PERCENT,
            port_ranges: "25500-25599".into(),
            max_nodes_per_location: 0,
            idle_reap_minutes: 0,
            default_tier: None,
            last_synced_at: None,
        }
    }
}

impl AppSettingsEdge {
    pub fn active(&self) -> bool {
        self.enabled && self.api_token.as_deref().is_some_and(|t| !t.is_empty())
    }
}

#[derive(ToSchema, Validate, Deserialize)]
pub struct PayloadEdge {
    #[garde(skip)]
    pub enabled: Option<bool>,
    #[garde(inner(inner(length(chars, max = 2048))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    #[schema(value_type = Option<String>)]
    pub api_token: Option<Option<compact_str::CompactString>>,
    #[garde(inner(length(chars, min = 1, max = 128)))]
    pub org_slug: Option<compact_str::CompactString>,
    #[garde(inner(length(chars, min = 2, max = 32)))]
    pub app_prefix: Option<compact_str::CompactString>,
    #[garde(skip)]
    #[serde(default, with = "::serde_with::rust::double_option")]
    pub node_domain_uuid: Option<Option<uuid::Uuid>>,
    #[garde(inner(length(chars, max = 512)))]
    pub node_image: Option<compact_str::CompactString>,
    #[garde(inner(range(min = 1024, max = 1_048_576)))]
    pub node_memory_mb: Option<i64>,
    #[garde(inner(range(min = 1, max = 128)))]
    pub node_vcpus: Option<i32>,
    #[garde(inner(length(chars, min = 1, max = 32)))]
    pub node_cpu_kind: Option<compact_str::CompactString>,
    #[garde(inner(range(min = 10, max = 500)))]
    pub node_volume_gb: Option<i32>,
    #[garde(inner(range(min = 50, max = 100)))]
    pub pause_percent: Option<i32>,
    #[garde(inner(custom(crate::allocations::validate_ranges)))]
    #[schema(value_type = Option<String>)]
    pub port_ranges: Option<compact_str::CompactString>,
    #[garde(inner(range(min = 0, max = 10000)))]
    pub max_nodes_per_location: Option<i32>,
    #[garde(inner(range(min = 0, max = 100_800)))]
    pub idle_reap_minutes: Option<i32>,
    #[garde(inner(inner(length(chars, max = 32))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    #[schema(value_type = Option<String>)]
    pub default_tier: Option<Option<compact_str::CompactString>>,
}

impl PayloadEdge {
    pub fn apply(self, settings: &mut AppSettingsEdge) {
        macro_rules! set {
            ($($field:ident),*) => {
                $(if let Some(value) = self.$field {
                    settings.$field = value;
                })*
            };
        }
        set!(
            enabled,
            node_memory_mb,
            node_vcpus,
            node_volume_gb,
            pause_percent,
            max_nodes_per_location,
            idle_reap_minutes
        );
        match self.api_token {
            Some(Some(token))
                if token.trim().is_empty() || token == crate::censor::CENSORED_PLACEHOLDER => {}
            Some(token) => settings.api_token = token.map(|t| t.trim().into()),
            None => {}
        }
        if let Some(v) = self.org_slug {
            settings.org_slug = v.trim().into();
        }
        if let Some(v) = self.app_prefix {
            settings.app_prefix = v.trim().to_ascii_lowercase().into();
        }
        if let Some(v) = self.node_domain_uuid {
            settings.node_domain_uuid = v;
        }
        if let Some(v) = self.node_image {
            settings.node_image = v.trim().into();
        }
        if let Some(v) = self.node_cpu_kind {
            settings.node_cpu_kind = v.trim().to_ascii_lowercase().into();
        }
        if let Some(v) = self.port_ranges {
            settings.port_ranges = v.trim().into();
        }
        if let Some(v) = self.default_tier {
            settings.default_tier = v
                .map(|t| t.trim().to_ascii_lowercase())
                .filter(|t| !t.is_empty())
                .map(Into::into);
        }
    }
}

#[async_trait::async_trait]
impl SettingsSerializeExt for AppSettingsEdge {
    async fn serialize(
        &self,
        serializer: SettingsSerializer,
    ) -> Result<SettingsSerializer, anyhow::Error> {
        let serializer = match &self.api_token {
            Some(token) => {
                serializer
                    .write_raw_encrypted_setting("api_token", token.clone())
                    .await?
            }
            None => serializer.write_raw_setting("api_token", ""),
        };

        Ok(serializer
            .write_raw_setting("enabled", self.enabled.to_compact_string())
            .write_raw_setting("org_slug", self.org_slug.clone())
            .write_raw_setting("app_prefix", self.app_prefix.clone())
            .write_raw_setting(
                "node_domain_uuid",
                self.node_domain_uuid
                    .map(|u| u.to_compact_string())
                    .unwrap_or_default(),
            )
            .write_raw_setting("node_image", self.node_image.clone())
            .write_raw_setting("node_memory_mb", self.node_memory_mb.to_compact_string())
            .write_raw_setting("node_vcpus", self.node_vcpus.to_compact_string())
            .write_raw_setting("node_cpu_kind", self.node_cpu_kind.clone())
            .write_raw_setting("node_volume_gb", self.node_volume_gb.to_compact_string())
            .write_raw_setting("pause_percent", self.pause_percent.to_compact_string())
            .write_raw_setting("port_ranges", self.port_ranges.clone())
            .write_raw_setting(
                "max_nodes_per_location",
                self.max_nodes_per_location.to_compact_string(),
            )
            .write_raw_setting(
                "idle_reap_minutes",
                self.idle_reap_minutes.to_compact_string(),
            )
            .write_raw_setting(
                "default_tier",
                self.default_tier.clone().unwrap_or_default(),
            )
            .write_raw_setting(
                "last_synced_at",
                self.last_synced_at.clone().unwrap_or_default(),
            ))
    }
}

pub struct AppSettingsEdgeDeserializer;

#[async_trait::async_trait]
impl SettingsDeserializeExt for AppSettingsEdgeDeserializer {
    async fn deserialize_boxed(
        &self,
        mut deserializer: SettingsDeserializer<'_>,
    ) -> Result<ExtensionSettings, anyhow::Error> {
        let defaults = AppSettingsEdge::default();
        let api_token = match deserializer.take_raw_setting("api_token") {
            Some(token) if !token.is_empty() => {
                Some(deserializer.database.decrypt_base64(token).await?)
            }
            _ => None,
        };

        macro_rules! read {
            ($field:ident) => {
                deserializer
                    .take_raw_setting(stringify!($field))
                    .and_then(|s| s.parse().ok())
                    .unwrap_or(defaults.$field)
            };
        }

        Ok(Box::new(AppSettingsEdge {
            enabled: read!(enabled),
            api_token,
            org_slug: deserializer
                .take_raw_setting("org_slug")
                .filter(|s| !s.is_empty())
                .unwrap_or(defaults.org_slug),
            app_prefix: deserializer
                .take_raw_setting("app_prefix")
                .filter(|s| !s.is_empty())
                .unwrap_or(defaults.app_prefix),
            node_domain_uuid: deserializer
                .take_raw_setting("node_domain_uuid")
                .and_then(|s| uuid::Uuid::parse_str(&s).ok()),
            node_image: deserializer
                .take_raw_setting("node_image")
                .unwrap_or(defaults.node_image),
            node_memory_mb: read!(node_memory_mb),
            node_vcpus: read!(node_vcpus),
            node_cpu_kind: deserializer
                .take_raw_setting("node_cpu_kind")
                .filter(|s| !s.is_empty())
                .unwrap_or(defaults.node_cpu_kind),
            node_volume_gb: read!(node_volume_gb),
            pause_percent: read!(pause_percent),
            port_ranges: deserializer
                .take_raw_setting("port_ranges")
                .filter(|v| crate::allocations::parse_ranges(v).is_ok())
                .unwrap_or(defaults.port_ranges),
            max_nodes_per_location: read!(max_nodes_per_location),
            idle_reap_minutes: read!(idle_reap_minutes),
            default_tier: deserializer
                .take_raw_setting("default_tier")
                .filter(|s| !s.is_empty()),
            last_synced_at: deserializer
                .take_raw_setting("last_synced_at")
                .filter(|s| !s.is_empty()),
        }))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn defaults_match_edge_spec() {
        let s = AppSettingsEdge::default();
        assert!(!s.active());
        assert_eq!(s.node_memory_mb, 131_072);
        assert_eq!(s.node_vcpus, 16);
        assert_eq!(s.node_volume_gb, 500);
        assert_eq!(s.pause_percent, 90);
        assert_eq!(s.max_nodes_per_location, 0);
        assert!(s.default_tier.is_none());
    }
}
