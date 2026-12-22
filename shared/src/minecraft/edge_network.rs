// plugged.host: advertise the Edge node's public IPv4 for Bedrock and Geyser behind NAT.
use super::{Edition, PROPERTIES_FILE};
use crate::models::nest_egg::{ProcessConfigurationFile, ProcessConfigurationFileReplacement};
use compact_str::CompactString;
use indexmap::IndexMap;
use serde_json::Value;
use std::net::Ipv4Addr;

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
