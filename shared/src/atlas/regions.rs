//! plugged.host: Atlas region metadata mapping.
//! User-facing labels NEVER mention the underlying provider name.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct AtlasRegionInfo {
    pub code: String,
    pub name: String,
    pub flag: String,
    pub sort: i32,
}

/// Maps provider region identifiers to clean Atlas display names and ISO flags.
/// Unknown regions discovered dynamically still sync cleanly with a fallback label.
pub fn describe(code: &str, api_label: Option<&str>) -> AtlasRegionInfo {
    let code = code.trim().to_ascii_lowercase();
    let (label, flag, sort) = match code.as_str() {
        "us" => ("United States", "us", 10),
        "us-east" | "us-east-1" | "us-east-2" => ("US East", "us", 11),
        "us-central" | "us-central1" => ("US Central", "us", 12),
        "us-south" => ("US South", "us", 13),
        "us-west" | "us-west-1" | "us-west-2" => ("US West", "us", 14),
        "ca" | "ca-central" => ("Canada", "ca", 20),
        "mx" => ("Mexico", "mx", 21),
        "sa" => ("South America", "br", 25),
        "eu" => ("Europe", "eu", 30),
        "eu-west" | "eu-west-1" => ("EU West", "ie", 31),
        "eu-central" | "eu-central-1" => ("EU Central", "de", 32),
        "eu-north" | "eu-north-1" => ("EU North", "se", 33),
        "eu-south" => ("EU South", "it", 34),
        "uk" => ("United Kingdom", "gb", 35),
        "me" => ("Middle East", "ae", 45),
        "af" => ("Africa", "za", 50),
        "ap" => ("Asia Pacific", "sg", 60),
        "ap-south" | "ap-south-1" => ("India (AP South)", "in", 61),
        "ap-southeast" | "ap-southeast-1" => ("AP Southeast", "sg", 62),
        "ap-southeast-2" => ("Sydney, AU", "au", 63),
        "ap-northeast" | "ap-northeast-1" => ("AP Northeast", "jp", 64),
        "ap-northeast-2" => ("Seoul, KR", "kr", 65),
        "jp" => ("Japan", "jp", 66),
        "kr" => ("South Korea", "kr", 67),
        "au" => ("Australia", "au", 68),
        "in" => ("India", "in", 69),
        other => {
            let fallback = api_label
                .map(str::trim)
                .filter(|s| !s.is_empty())
                .map(|s| s.to_string())
                .unwrap_or_else(|| other.to_ascii_uppercase());
            return AtlasRegionInfo {
                code,
                name: format!("Atlas — {fallback}"),
                flag: "un".into(),
                sort: 200,
            };
        }
    };

    AtlasRegionInfo {
        code,
        name: format!("Atlas — {label}"),
        flag: flag.into(),
        sort,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn maps_regions_without_provider_name() {
        let eu = describe("eu-central", None);
        assert_eq!(eu.name, "Atlas — EU Central");
        assert_eq!(eu.flag, "de");
        assert!(!eu.name.to_ascii_lowercase().contains("modal"));

        let fallback = describe("sa-east-1", Some("São Paulo"));
        assert_eq!(fallback.name, "Atlas — São Paulo");
        assert!(!fallback.name.to_ascii_lowercase().contains("modal"));
    }
}
