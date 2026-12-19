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
        "us-west" | "us-west-1" | "us-west-2" => ("US West", "us", 13),
        "ca-central" => ("Canada", "ca", 20),
        "eu" => ("Europe", "eu", 30),
        "eu-west" | "eu-west-1" => ("EU West", "ie", 31),
        "eu-central" | "eu-central-1" => ("EU Central", "de", 32),
        "eu-north" | "eu-north-1" => ("EU North", "se", 33),
        "ap" => ("Asia Pacific", "sg", 60),
        "ap-south" | "ap-south-1" => ("Mumbai, IN", "in", 61),
        "ap-southeast" | "ap-southeast-1" => ("Singapore, SG", "sg", 62),
        "ap-southeast-2" => ("Sydney, AU", "au", 63),
        "ap-northeast" | "ap-northeast-1" => ("Tokyo, JP", "jp", 64),
        "ap-northeast-2" => ("Seoul, KR", "kr", 65),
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
