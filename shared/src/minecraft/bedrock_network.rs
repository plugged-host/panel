// plugged.host: advertise the node's public IPv4 for Bedrock and Geyser behind NAT.
use super::{Edition, PROPERTIES_FILE};
use crate::models::nest_egg::{ProcessConfigurationFile, ProcessConfigurationFileReplacement};
use compact_str::CompactString;
use indexmap::IndexMap;
use serde_json::Value;
use std::net::{IpAddr, Ipv4Addr};

fn public_v4(ip: IpAddr) -> Option<Ipv4Addr> {
    match ip {
        IpAddr::V4(ip)
            if !ip.is_private()
                && !ip.is_loopback()
                && !ip.is_unspecified()
                && !ip.is_link_local()
                && !ip.is_multicast()
                && !ip.is_broadcast()
                && !matches!(ip.octets(), [100, 64..=127, _, _]) =>
        {
            Some(ip)
        }
        _ => None,
    }
}

pub(crate) async fn address(
    state: &crate::State,
    server: &crate::models::server::Server,
) -> anyhow::Result<Option<Ipv4Addr>> {
    use crate::platform::Platform;

    Ok(match server.platform {
        Platform::Core => crate::subdomains::target(state, server)
            .await?
            .and_then(|target| public_v4(target.ip)),
        Platform::Edge => server
            .node
            .fetch_cached(&state.database)
            .await?
            .provider_ref
            .as_ref()
            .and_then(|r| r.get("ip"))
            .and_then(|ip| ip.as_str())
            .and_then(|ip| ip.parse().ok()),
        Platform::Atlas => None,
    })
}

pub(crate) fn configure(
    edition: Edition,
    ip: Ipv4Addr,
    primary: i32,
    geyser: Option<i32>,
    configs: &mut [ProcessConfigurationFile],
    environment: &mut IndexMap<CompactString, Value>,
) {
    if edition == Edition::Bedrock {
        for file in configs
            .iter_mut()
            .filter(|f| f.file.trim_start_matches(['/', '.']) == PROPERTIES_FILE)
        {
            for (key, value) in [
                ("server-public-ip", ip.to_string()),
                ("server-udp-ports", primary.to_string()),
            ] {
                file.replace.retain(|rule| rule.r#match != key);
                file.replace.push(ProcessConfigurationFileReplacement {
                    r#match: key.into(),
                    insert_new: true,
                    update_existing: true,
                    if_value: None,
                    replace_with: Value::String(value),
                });
            }
        }
        return;
    }

    // Geyser reads these hosting-provider properties. Manual installs keep their own port.
    let mut options = environment
        .get("JAVA_TOOL_OPTIONS")
        .and_then(Value::as_str)
        .unwrap_or_default()
        .to_owned();
    use std::fmt::Write;
    let _ = write!(
        options,
        " -DgeyserTransport=nethernet -DgeyserAdvertiseAddresses={ip}"
    );
    if let Some(port) = geyser {
        let _ = write!(options, " -DgeyserUdpPort={port}");
    }
    environment.insert("JAVA_TOOL_OPTIONS".into(), Value::String(options));
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::nest_egg::ServerConfigurationFileParser;

    #[test]
    fn core_uses_public_ipv4_only() {
        let ip = Ipv4Addr::new(192, 0, 2, 1);
        assert_eq!(public_v4(ip.into()), Some(ip));
        for host in [
            "0.0.0.0",
            "127.0.0.1",
            "172.18.0.20",
            "100.64.0.1",
            "169.254.1.1",
            "::1",
        ] {
            assert_eq!(public_v4(host.parse().unwrap()), None);
        }
    }

    #[test]
    fn refreshes_bedrock_address_and_port() {
        let mut files = [ProcessConfigurationFile {
            file: "./server.properties".into(),
            create_new: false,
            parser: ServerConfigurationFileParser::Properties,
            replace: vec![],
        }];
        for last in [1, 2] {
            configure(
                Edition::Bedrock,
                Ipv4Addr::new(192, 0, 2, last),
                20000 + i32::from(last),
                None,
                &mut files,
                &mut IndexMap::new(),
            );
        }
        assert_eq!(files[0].replace.len(), 2);
        assert_eq!(files[0].replace[0].replace_with, "192.0.2.2");
        assert_eq!(files[0].replace[1].replace_with, "20002");
    }

    #[test]
    fn geyser_preserves_options_and_manual_ports() {
        for port in [None, Some(20001)] {
            let mut env = IndexMap::from([("JAVA_TOOL_OPTIONS".into(), Value::from("-Xms64m"))]);
            configure(
                Edition::Java,
                Ipv4Addr::new(192, 0, 2, 1),
                20000,
                port,
                &mut [],
                &mut env,
            );
            let options = env["JAVA_TOOL_OPTIONS"].as_str().unwrap();
            assert!(options.starts_with("-Xms64m "));
            assert!(options.contains("-DgeyserAdvertiseAddresses=192.0.2.1"));
            assert_eq!(options.contains("-DgeyserUdpPort=20001"), port.is_some());
        }
    }
}
