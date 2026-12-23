//! plugged.host: minimal internal HTTP client for Edge node provisioning.
//! Never bubble raw provider names into user-facing errors.

use serde::{Deserialize, Serialize};
use std::time::Duration;

const MACHINES_API: &str = "https://api.machines.dev/v1";
const GRAPHQL_API: &str = "https://api.fly.io/graphql";
const TIMEOUT: Duration = Duration::from_secs(30);

#[derive(Debug, Clone, Deserialize)]
pub struct ProviderRegion {
    pub code: String,
    #[serde(default)]
    pub name: Option<String>,
    #[serde(default)]
    pub latitude: Option<f64>,
    #[serde(default)]
    pub longitude: Option<f64>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct IpAssignment {
    #[serde(default)]
    pub id: String,
    #[serde(alias = "ip")]
    pub address: String,
    #[serde(default, rename = "type")]
    pub kind: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Volume {
    pub id: String,
    #[serde(default)]
    pub name: String,
    #[serde(default)]
    pub size_gb: i32,
    #[serde(default)]
    pub region: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Machine {
    pub id: String,
    #[serde(default)]
    pub state: String,
    #[serde(default)]
    pub region: String,
}

#[derive(Debug, Serialize)]
pub struct MachinePort {
    pub port: u16,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub handlers: Vec<&'static str>,
}

#[derive(Debug, Serialize)]
pub struct MachineService {
    pub protocol: &'static str,
    pub internal_port: u16,
    pub ports: Vec<MachinePort>,
}

#[derive(Debug, Serialize)]
pub struct MachineGuest {
    pub cpu_kind: String,
    pub cpus: i32,
    pub memory_mb: i64,
}

#[derive(Debug, Serialize)]
pub struct MachineMount {
    pub volume: String,
    pub path: String,
}

#[derive(Debug, Serialize)]
pub struct CreateMachineSpec {
    pub name: String,
    pub region: String,
    pub image: String,
    pub guest: MachineGuest,
    pub env: std::collections::BTreeMap<String, String>,
    pub mounts: Vec<MachineMount>,
    pub services: Vec<MachineService>,
}

pub struct EdgeProviderClient<'a> {
    client: &'a reqwest::Client,
    token: &'a str,
}

impl<'a> EdgeProviderClient<'a> {
    pub fn new(client: &'a reqwest::Client, token: &'a str) -> Self {
        Self { client, token }
    }

    pub async fn list_regions(&self) -> Result<Vec<ProviderRegion>, anyhow::Error> {
        #[derive(Deserialize)]
        struct GqlResp {
            data: Option<GqlData>,
            errors: Option<Vec<GqlError>>,
        }
        #[derive(Deserialize)]
        struct GqlData {
            platform: Option<GqlPlatform>,
        }
        #[derive(Deserialize)]
        struct GqlPlatform {
            regions: Vec<ProviderRegion>,
        }
        #[derive(Deserialize)]
        struct GqlError {
            message: String,
        }

        let response = self
            .client
            .post(GRAPHQL_API)
            .bearer_auth(self.token)
            .timeout(TIMEOUT)
            .json(&serde_json::json!({
                "query": "query { platform { regions { code name latitude longitude } } }"
            }))
            .send()
            .await?;

        let status = response.status();
        let body: GqlResp = response.json().await?;
        if !status.is_success() {
            anyhow::bail!("Edge region query failed with HTTP {status}");
        }
        if let Some(err) = body.errors.and_then(|e| e.into_iter().next()) {
            anyhow::bail!("Edge region query error: {}", err.message);
        }
        Ok(body
            .data
            .and_then(|d| d.platform)
            .map(|p| p.regions)
            .unwrap_or_default())
    }

    pub async fn create_app(&self, app_name: &str, org_slug: &str) -> Result<(), anyhow::Error> {
        let response = self
            .client
            .post(format!("{MACHINES_API}/apps"))
            .bearer_auth(self.token)
            .timeout(TIMEOUT)
            .json(&serde_json::json!({
                "app_name": app_name,
                "org_slug": org_slug,
            }))
            .send()
            .await?;

        if !response.status().is_success() {
            let status = response.status();
            let text = response.text().await.unwrap_or_default();
            anyhow::bail!("Edge app creation failed ({status}): {text}");
        }
        Ok(())
    }

    pub async fn delete_app(&self, app_name: &str) -> Result<(), anyhow::Error> {
        let response = self
            .client
            .delete(format!("{MACHINES_API}/apps/{app_name}?force=true"))
            .bearer_auth(self.token)
            .timeout(TIMEOUT)
            .send()
            .await?;

        if !response.status().is_success() && response.status().as_u16() != 404 {
            let status = response.status();
            let text = response.text().await.unwrap_or_default();
            anyhow::bail!("Edge app deletion failed ({status}): {text}");
        }
        Ok(())
    }

    pub async fn allocate_dedicated_ipv4(
        &self,
        app_name: &str,
    ) -> Result<IpAssignment, anyhow::Error> {
        let response = self
            .client
            .post(format!("{MACHINES_API}/apps/{app_name}/ip_assignments"))
            .bearer_auth(self.token)
            .timeout(TIMEOUT)
            .json(&serde_json::json!({ "type": "v4" }))
            .send()
            .await?;

        if !response.status().is_success() {
            let status = response.status();
            let text = response.text().await.unwrap_or_default();
            anyhow::bail!("Edge dedicated IPv4 allocation failed ({status}): {text}");
        }
        let text = response.text().await.unwrap_or_default();
        serde_json::from_str(&text)
            .map_err(|err| anyhow::anyhow!("Edge IPv4 response decode failed ({err}): {text}"))
    }

    pub async fn create_volume(
        &self,
        app_name: &str,
        name: &str,
        region: &str,
        size_gb: i32,
    ) -> Result<Volume, anyhow::Error> {
        let response = self
            .client
            .post(format!("{MACHINES_API}/apps/{app_name}/volumes"))
            .bearer_auth(self.token)
            .timeout(TIMEOUT)
            .json(&serde_json::json!({
                "name": name,
                "region": region,
                "size_gb": size_gb,
                "encrypted": false,
            }))
            .send()
            .await?;

        if !response.status().is_success() {
            let status = response.status();
            let text = response.text().await.unwrap_or_default();
            anyhow::bail!("Edge volume creation failed ({status}): {text}");
        }
        let text = response.text().await.unwrap_or_default();
        serde_json::from_str(&text)
            .map_err(|err| anyhow::anyhow!("Edge IPv4 response decode failed ({err}): {text}"))
    }

    pub async fn create_machine(
        &self,
        app_name: &str,
        spec: &CreateMachineSpec,
    ) -> Result<Machine, anyhow::Error> {
        let response = self
            .client
            .post(format!("{MACHINES_API}/apps/{app_name}/machines"))
            .bearer_auth(self.token)
            .timeout(TIMEOUT)
            .json(&serde_json::json!({
                "name": spec.name,
                "region": spec.region,
                "config": {
                    "image": spec.image,
                    "guest": spec.guest,
                    "env": spec.env,
                    "mounts": spec.mounts,
                    "services": spec.services,
                    "auto_destroy": false,
                    "restart": { "policy": "always" },
                }
            }))
            .send()
            .await?;

        if !response.status().is_success() {
            let status = response.status();
            let text = response.text().await.unwrap_or_default();
            anyhow::bail!("Edge machine creation failed ({status}): {text}");
        }
        let text = response.text().await.unwrap_or_default();
        serde_json::from_str(&text)
            .map_err(|err| anyhow::anyhow!("Edge IPv4 response decode failed ({err}): {text}"))
    }
}

// plugged.host: leave transitions and destroyed machines alone.
fn recovery_action(state: &str) -> Option<&'static str> {
    match state {
        "started" => Some("restart"),
        "stopped" | "suspended" => Some("start"),
        _ => None,
    }
}

impl EdgeProviderClient<'_> {
    pub async fn recover(&self, app: &str, id: &str) -> anyhow::Result<()> {
        let url = format!("{MACHINES_API}/apps/{app}/machines/{id}");
        let machine: Machine = self
            .client
            .get(&url)
            .bearer_auth(self.token)
            .timeout(TIMEOUT)
            .send()
            .await?
            .error_for_status()?
            .json()
            .await?;
        anyhow::ensure!(machine.id == id, "unexpected machine identity");
        if let Some(action) = recovery_action(&machine.state) {
            self.client
                .post(format!("{url}/{action}"))
                .bearer_auth(self.token)
                .timeout(TIMEOUT)
                .json(&serde_json::json!({}))
                .send()
                .await?
                .error_for_status()?;
            tracing::info!(app, action, "Edge recovery requested");
        }
        Ok(())
    }
}

#[test]
fn recovery_respects_machine_lifecycle() {
    assert_eq!(recovery_action("started"), Some("restart"));
    for state in ["suspended", "stopped"] {
        assert_eq!(recovery_action(state), Some("start"));
    }
    for state in ["starting", "stopping", "restarting", "destroyed", "unknown"] {
        assert_eq!(recovery_action(state), None);
    }
}
