// plugged.host: Atlas (per-server sandbox + volume) settings section.
// Provider credentials live only in admin settings; user-facing copy only ever uses "Atlas".

use super::{
    ExtensionSettings, SettingsDeserializeExt, SettingsDeserializer, SettingsSerializeExt,
    SettingsSerializer,
};
use compact_str::ToCompactString;
use garde::Validate;
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;

#[derive(Clone, ToSchema, Serialize, Deserialize)]
pub struct AppSettingsAtlas {
    /// Enables automatic Atlas region syncing and per-server provisioning.
    pub enabled: bool,
    /// Provider token ID (stored encrypted, censored in API responses).
    #[serde(serialize_with = "super::noprofit::serialize_secret")]
    #[schema(value_type = Option<String>)]
    pub token_id: Option<compact_str::CompactString>,
    /// Provider token secret (stored encrypted, censored in API responses).
    #[serde(serialize_with = "super::noprofit::serialize_secret")]
    #[schema(value_type = Option<String>)]
    pub token_secret: Option<compact_str::CompactString>,
    /// Private loopback/mesh URL of the `atlas-gateway` service.
    pub gateway_url: compact_str::CompactString,
    /// Public HTTPS URL proxying console WebSockets to `atlas-gateway`.
    pub gateway_public_url: compact_str::CompactString,
    /// Shared bearer secret authenticating panel ↔ `atlas-gateway` control calls.
    #[serde(serialize_with = "super::noprofit::serialize_secret")]
    #[schema(value_type = Option<String>)]
    pub gateway_shared_secret: Option<compact_str::CompactString>,
    /// Maximum forwarded TCP ports per Atlas server (default: 3).
    pub max_ports: i32,
    /// Maximum session runtime in minutes before clean stop (default: 1430 = 23h50m).
    pub max_session_minutes: i32,
    /// Require a subdomain on Atlas server creation (default: true).
    pub require_subdomain: bool,
    /// Only Atlas grants the first subdomain free of token deposit (default: true).
    pub first_subdomain_free: bool,
    /// Allowed Admin › Domains UUIDs for Atlas subdomains (empty = all linked domains).
    pub subdomain_domain_uuids: Vec<uuid::Uuid>,
    /// Default location tier for newly synced Atlas locations (`None` = free for everyone).
    pub default_tier: Option<compact_str::CompactString>,
    /// Timestamp of last successful region sync (RFC 3339).
    pub last_synced_at: Option<compact_str::CompactString>,
}

impl Default for AppSettingsAtlas {
    fn default() -> Self {
        Self {
            enabled: false,
            token_id: None,
            token_secret: None,
            gateway_url: "http://127.0.0.1:8785".into(),
            gateway_public_url: compact_str::CompactString::default(),
            gateway_shared_secret: None,
            max_ports: crate::platform::ATLAS_MAX_PORTS,
            max_session_minutes: crate::platform::ATLAS_MAX_SESSION_MINUTES,
            require_subdomain: true,
            first_subdomain_free: true,
            subdomain_domain_uuids: Vec::new(),
            default_tier: None,
            last_synced_at: None,
        }
    }
}

impl AppSettingsAtlas {
    pub fn active(&self) -> bool {
        self.enabled
            && !self.gateway_url.is_empty()
            && self
                .gateway_shared_secret
                .as_deref()
                .is_some_and(|s| !s.is_empty())
    }
}

#[derive(ToSchema, Validate, Deserialize)]
pub struct PayloadAtlas {
    #[garde(skip)]
    pub enabled: Option<bool>,
    #[garde(inner(inner(length(chars, max = 512))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    #[schema(value_type = Option<String>)]
    pub token_id: Option<Option<compact_str::CompactString>>,
    #[garde(inner(inner(length(chars, max = 512))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    #[schema(value_type = Option<String>)]
    pub token_secret: Option<Option<compact_str::CompactString>>,
    #[garde(inner(length(chars, max = 512)))]
    pub gateway_url: Option<compact_str::CompactString>,
    #[garde(inner(length(chars, max = 512)))]
    pub gateway_public_url: Option<compact_str::CompactString>,
    #[garde(inner(inner(length(chars, max = 512))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    #[schema(value_type = Option<String>)]
    pub gateway_shared_secret: Option<Option<compact_str::CompactString>>,
    #[garde(inner(range(min = 1, max = 3)))]
    pub max_ports: Option<i32>,
    #[garde(inner(range(min = 5, max = 1435)))]
    pub max_session_minutes: Option<i32>,
    #[garde(skip)]
    pub require_subdomain: Option<bool>,
    #[garde(skip)]
    pub first_subdomain_free: Option<bool>,
    #[garde(skip)]
    pub subdomain_domain_uuids: Option<Vec<uuid::Uuid>>,
    #[garde(inner(inner(length(chars, max = 32))))]
    #[serde(default, with = "::serde_with::rust::double_option")]
    #[schema(value_type = Option<String>)]
    pub default_tier: Option<Option<compact_str::CompactString>>,
}

impl PayloadAtlas {
    pub fn apply(self, settings: &mut AppSettingsAtlas) {
        macro_rules! set {
            ($($field:ident),*) => {
                $(if let Some(value) = self.$field {
                    settings.$field = value;
                })*
            };
        }
        macro_rules! set_secret {
            ($($field:ident),*) => {
                $(match self.$field {
                    Some(Some(val))
                        if val.trim().is_empty() || val == crate::censor::CENSORED_PLACEHOLDER => {}
                    Some(val) => settings.$field = val.map(|s| s.trim().into()),
                    None => {}
                })*
            };
        }
        set!(
            enabled,
            max_ports,
            max_session_minutes,
            require_subdomain,
            first_subdomain_free,
            subdomain_domain_uuids
        );
        set_secret!(token_id, token_secret, gateway_shared_secret);
        if let Some(v) = self.gateway_url {
            settings.gateway_url = v.trim().trim_end_matches('/').into();
        }
        if let Some(v) = self.gateway_public_url {
            settings.gateway_public_url = v.trim().trim_end_matches('/').into();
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
impl SettingsSerializeExt for AppSettingsAtlas {
    async fn serialize(
        &self,
        serializer: SettingsSerializer,
    ) -> Result<SettingsSerializer, anyhow::Error> {
        let mut serializer = serializer;
        for (key, value) in [
            ("token_id", &self.token_id),
            ("token_secret", &self.token_secret),
            ("gateway_shared_secret", &self.gateway_shared_secret),
        ] {
            serializer = match value {
                Some(secret) => {
                    serializer
                        .write_raw_encrypted_setting(key, secret.clone())
                        .await?
                }
                None => serializer.write_raw_setting(key, ""),
            };
        }

        let domains =
            serde_json::to_string(&self.subdomain_domain_uuids).unwrap_or_else(|_| "[]".into());

        Ok(serializer
            .write_raw_setting("enabled", self.enabled.to_compact_string())
            .write_raw_setting("gateway_url", self.gateway_url.clone())
            .write_raw_setting("gateway_public_url", self.gateway_public_url.clone())
            .write_raw_setting("max_ports", self.max_ports.to_compact_string())
            .write_raw_setting(
                "max_session_minutes",
                self.max_session_minutes.to_compact_string(),
            )
            .write_raw_setting(
                "require_subdomain",
                self.require_subdomain.to_compact_string(),
            )
            .write_raw_setting(
                "first_subdomain_free",
                self.first_subdomain_free.to_compact_string(),
            )
            .write_raw_setting("subdomain_domain_uuids", domains)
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

pub struct AppSettingsAtlasDeserializer;

#[async_trait::async_trait]
impl SettingsDeserializeExt for AppSettingsAtlasDeserializer {
    async fn deserialize_boxed(
        &self,
        mut deserializer: SettingsDeserializer<'_>,
    ) -> Result<ExtensionSettings, anyhow::Error> {
        let defaults = AppSettingsAtlas::default();

        macro_rules! read_secret {
            ($field:ident) => {
                match deserializer.take_raw_setting(stringify!($field)) {
                    Some(v) if !v.is_empty() => {
                        Some(deserializer.database.decrypt_base64(v).await?)
                    }
                    _ => None,
                }
            };
        }
        macro_rules! read {
            ($field:ident) => {
                deserializer
                    .take_raw_setting(stringify!($field))
                    .and_then(|s| s.parse().ok())
                    .unwrap_or(defaults.$field)
            };
        }

        let subdomain_domain_uuids = deserializer
            .take_raw_setting("subdomain_domain_uuids")
            .and_then(|raw| serde_json::from_str::<Vec<uuid::Uuid>>(&raw).ok())
            .unwrap_or_default();

        Ok(Box::new(AppSettingsAtlas {
            enabled: read!(enabled),
            token_id: read_secret!(token_id),
            token_secret: read_secret!(token_secret),
            gateway_url: deserializer
                .take_raw_setting("gateway_url")
                .filter(|s| !s.is_empty())
                .unwrap_or(defaults.gateway_url),
            gateway_public_url: deserializer
                .take_raw_setting("gateway_public_url")
                .unwrap_or(defaults.gateway_public_url),
            gateway_shared_secret: read_secret!(gateway_shared_secret),
            max_ports: read!(max_ports),
            max_session_minutes: read!(max_session_minutes),
            require_subdomain: read!(require_subdomain),
            first_subdomain_free: read!(first_subdomain_free),
            subdomain_domain_uuids,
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
    fn defaults_match_atlas_spec() {
        let s = AppSettingsAtlas::default();
        assert!(!s.active());
        assert_eq!(s.max_ports, 3);
        assert_eq!(s.max_session_minutes, 1430);
        assert!(s.require_subdomain);
        assert!(s.first_subdomain_free);
        assert!(s.default_tier.is_none());
    }
}
