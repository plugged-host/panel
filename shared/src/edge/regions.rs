//! plugged.host: Edge region metadata mapping.
//! User-facing labels NEVER mention the underlying provider name.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct EdgeRegionInfo {
    pub code: String,
    pub name: String,
    pub flag: String,
    pub sort: i32,
}

/// Regions that the provider marks deprecated and refuses new resources in.
pub const DEPRECATED_REGIONS: &[&str] = &[
    "arn", "cdg", "dfw", "ewr", "gru", "jnb", "lax", "ord", "syd", "yyz",
];

pub fn is_deprecated(code: &str) -> bool {
    let code = code.trim().to_ascii_lowercase();
    DEPRECATED_REGIONS.contains(&code.as_str())
}

/// Known active regions mapped to clean Edge display names and ISO 3166-1 alpha-2 flags.
/// Unknown codes returned dynamically by the provider API still sync cleanly with a fallback label.
pub fn describe(code: &str, api_name: Option<&str>) -> EdgeRegionInfo {
    let code = code.trim().to_ascii_lowercase();
    let (city, flag, sort) = match code.as_str() {
        "iad" => ("Ashburn, US", "us", 10),
        "ewr" => ("Secaucus, US", "us", 11),
        "ord" => ("Chicago, US", "us", 12),
        "dfw" => ("Dallas, US", "us", 13),
        "lax" => ("Los Angeles, US", "us", 14),
        "sjc" => ("San Jose, US", "us", 15),
        "yyz" => ("Toronto, CA", "ca", 20),
        "lhr" => ("London, UK", "gb", 30),
        "ams" => ("Amsterdam, NL", "nl", 31),
        "fra" => ("Frankfurt, DE", "de", 32),
        "cdg" => ("Paris, FR", "fr", 33),
        "arn" => ("Stockholm, SE", "se", 34),
        "gru" => ("São Paulo, BR", "br", 50),
        "jnb" => ("Johannesburg, ZA", "za", 60),
        "bom" => ("Mumbai, IN", "in", 70),
        "sin" => ("Singapore, SG", "sg", 71),
        "nrt" => ("Tokyo, JP", "jp", 72),
        "syd" => ("Sydney, AU", "au", 80),
        other => {
            let fallback = api_name
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .map(|s| s.to_string())
                .unwrap_or_else(|| other.to_ascii_uppercase());
            return EdgeRegionInfo {
                code,
                name: format!("Edge — {fallback}"),
                flag: "un".into(),
                sort: 200,
            };
        }
    };

    EdgeRegionInfo {
        code,
        name: format!("Edge — {city}"),
        flag: flag.into(),
        sort,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn maps_regions_without_provider_name() {
        let fra = describe("fra", Some("Frankfurt, Germany"));
        assert_eq!(fra.name, "Edge — Frankfurt, DE");
        assert_eq!(fra.flag, "de");
        assert!(!fra.name.to_ascii_lowercase().contains("fly"));

        let custom = describe("zzz", Some("Zurich, CH"));
        assert_eq!(custom.name, "Edge — Zurich, CH");
        assert_eq!(custom.code, "zzz");
        assert!(!custom.name.to_ascii_lowercase().contains("fly"));
    }
}
