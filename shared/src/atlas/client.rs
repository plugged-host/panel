//! plugged.host: HTTP client talking to the private `atlas-gateway` service.

use serde::{Deserialize, Serialize};
use std::time::Duration;
use utoipa::ToSchema;

const TIMEOUT: Duration = Duration::from_secs(60);

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct GatewayRegion {
    pub code: String,
    #[serde(default)]
    pub label: Option<String>,
    #[serde(default)]
    pub broad: bool,
}

#[derive(Debug, Clone, Deserialize, Serialize, ToSchema)]
pub struct TunnelEndpoint {
    pub internal_port: i32,
    pub host: String,
    pub port: i32,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct EnsureVolumeResponse {
    pub volume_id: String,
    pub volume_name: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct StartSandboxRequest<'a> {
    pub server_uuid: uuid::Uuid,
    pub region: &'a str,
    pub volume_name: &'a str,
    pub image: &'a str,
    pub startup: &'a str,
    pub cpu_millicores: i32,
    pub memory_mb: i64,
    pub tcp_ports: &'a [i32],
    pub timeout_seconds: i32,
    pub env: &'a std::collections::BTreeMap<String, String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub install_image: Option<&'a str>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub install_entrypoint: Option<&'a str>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub install_script: Option<&'a str>,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct SandboxStatusResponse {
    pub sandbox_id: Option<String>,
    pub state: String,
    pub expires_at: Option<chrono::DateTime<chrono::Utc>>,
    #[serde(default)]
    pub tunnel_endpoints: Vec<TunnelEndpoint>,
    #[serde(default)]
    pub last_error: Option<String>,
}

pub struct AtlasGatewayClient<'a> {
    client: &'a reqwest::Client,
    base_url: &'a str,
    secret: &'a str,
}

impl<'a> AtlasGatewayClient<'a> {
    pub fn new(client: &'a reqwest::Client, base_url: &'a str, secret: &'a str) -> Self {
        Self {
            client,
            base_url: base_url.trim_end_matches('/'),
            secret,
        }
    }

    pub async fn health(&self) -> Result<bool, anyhow::Error> {
        let res = self
            .client
            .get(format!("{}/internal/health", self.base_url))
            .header("X-Atlas-Secret", self.secret)
            .timeout(Duration::from_secs(5))
            .send()
            .await?;
        Ok(res.status().is_success())
    }

    pub async fn list_regions(&self) -> Result<Vec<GatewayRegion>, anyhow::Error> {
        #[derive(Deserialize)]
        struct Resp {
            regions: Vec<GatewayRegion>,
        }
        let res = self
            .client
            .get(format!("{}/internal/regions", self.base_url))
            .header("X-Atlas-Secret", self.secret)
            .timeout(TIMEOUT)
            .send()
            .await?;
        if !res.status().is_success() {
            anyhow::bail!("Atlas gateway regions request failed ({})", res.status());
        }
        Ok(res.json::<Resp>().await?.regions)
    }

    pub async fn ensure_volume(
        &self,
        server_uuid: uuid::Uuid,
    ) -> Result<EnsureVolumeResponse, anyhow::Error> {
        let res = self
            .client
            .post(format!(
                "{}/internal/sandboxes/{server_uuid}/ensure-volume",
                self.base_url
            ))
            .header("X-Atlas-Secret", self.secret)
            .timeout(TIMEOUT)
            .send()
            .await?;
        if !res.status().is_success() {
            anyhow::bail!("Atlas volume setup failed ({})", res.status());
        }
        Ok(res.json().await?)
    }

    pub async fn import_archive(
        &self,
        server_uuid: uuid::Uuid,
        region: &str,
        volume_name: &str,
        download_url: &str,
    ) -> Result<EnsureVolumeResponse, anyhow::Error> {
        let res = self
            .client
            .post(format!(
                "{}/internal/sandboxes/{server_uuid}/import-archive",
                self.base_url
            ))
            .header("X-Atlas-Secret", self.secret)
            .timeout(Duration::from_secs(900))
            .json(&serde_json::json!({
                "region": region,
                "volume_name": volume_name,
                "download_url": download_url,
            }))
            .send()
            .await?;
        if !res.status().is_success() {
            let status = res.status();
            let text = res.text().await.unwrap_or_default();
            anyhow::bail!("Atlas file import failed ({status}): {text}");
        }
        Ok(res.json().await?)
    }

    pub async fn start_sandbox(
        &self,
        req: &StartSandboxRequest<'_>,
    ) -> Result<SandboxStatusResponse, anyhow::Error> {
        let res = self
            .client
            .post(format!(
                "{}/internal/sandboxes/{}/start",
                self.base_url, req.server_uuid
            ))
            .header("X-Atlas-Secret", self.secret)
            .timeout(TIMEOUT)
            .json(req)
            .send()
            .await?;
        if !res.status().is_success() {
            let status = res.status();
            let text = res.text().await.unwrap_or_default();
            anyhow::bail!("Atlas server start failed ({status}): {text}");
        }
        Ok(res.json().await?)
    }

    pub async fn stop_sandbox(
        &self,
        server_uuid: uuid::Uuid,
    ) -> Result<SandboxStatusResponse, anyhow::Error> {
        let res = self
            .client
            .post(format!(
                "{}/internal/sandboxes/{server_uuid}/stop",
                self.base_url
            ))
            .header("X-Atlas-Secret", self.secret)
            .timeout(TIMEOUT)
            .send()
            .await?;
        if !res.status().is_success() {
            anyhow::bail!("Atlas server stop failed ({})", res.status());
        }
        Ok(res.json().await?)
    }

    pub async fn delete_sandbox(&self, server_uuid: uuid::Uuid) -> Result<(), anyhow::Error> {
        let res = self
            .client
            .delete(format!(
                "{}/internal/sandboxes/{server_uuid}",
                self.base_url
            ))
            .header("X-Atlas-Secret", self.secret)
            .timeout(TIMEOUT)
            .send()
            .await?;
        if !res.status().is_success() && res.status().as_u16() != 404 {
            anyhow::bail!("Atlas cleanup failed ({})", res.status());
        }
        Ok(())
    }

    pub async fn sync_node_tokens(&self, tokens: &[String]) -> Result<(), anyhow::Error> {
        let res = self
            .client
            .post(format!("{}/internal/node-tokens", self.base_url))
            .header("X-Atlas-Secret", self.secret)
            .timeout(Duration::from_secs(10))
            .json(&serde_json::json!({ "tokens": tokens }))
            .send()
            .await?;
        if !res.status().is_success() {
            anyhow::bail!("Atlas gateway rejected node tokens ({})", res.status());
        }
        Ok(())
    }

    pub async fn configure_credentials(
        &self,
        token_id: &str,
        token_secret: &str,
    ) -> Result<(), anyhow::Error> {
        let res = self
            .client
            .post(format!("{}/internal/credentials", self.base_url))
            .header("X-Atlas-Secret", self.secret)
            .timeout(Duration::from_secs(10))
            .json(&serde_json::json!({
                "token_id": token_id,
                "token_secret": token_secret,
            }))
            .send()
            .await?;
        if !res.status().is_success() {
            anyhow::bail!("Atlas gateway rejected credentials ({})", res.status());
        }
        Ok(())
    }
}
