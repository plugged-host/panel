// plugged.host: reports every stored SSH key to the central account service's anti-alt review
// once, for keys added before the panel reported each new one (docs/features/anti-alt.md).
use clap::{Args, FromArgMatches};
use colored::Colorize;

#[derive(Args)]
pub struct ReportSshKeysArgs {
    #[arg(
        long = "delay-ms",
        help = "how long to wait between two reports, in milliseconds",
        default_value_t = 250
    )]
    delay_ms: u64,
}

/// Failures in a row after which the run stops: the service is not taking them.
const FAILURES_IN_A_ROW: usize = 20;

pub struct ReportSshKeysCommand;

impl shared::extensions::commands::CliCommand<ReportSshKeysArgs> for ReportSshKeysCommand {
    fn get_command(&self, command: clap::Command) -> clap::Command {
        command
    }

    fn get_executor(self) -> Box<shared::extensions::commands::ExecutorFunc> {
        Box::new(|env, arg_matches| {
            Box::pin(async move {
                let args = ReportSshKeysArgs::from_arg_matches(&arg_matches)?;
                let state = shared::AppState::new_cli(env).await?;

                let Some(config) = state.settings.get().await?.noprofit.config() else {
                    eprintln!(
                        "{}",
                        "noprofit.space is not connected: there is nothing to report to".red()
                    );
                    return Ok(1);
                };

                // the keys of linked accounts only: the others have nobody to report for
                let keys: Vec<(i64, String)> = sqlx::query_as(
                    r#"
                    SELECT user_noprofit_accounts.account_id, user_ssh_keys.fingerprint
                    FROM user_ssh_keys
                    JOIN user_noprofit_accounts
                        ON user_noprofit_accounts.user_uuid = user_ssh_keys.user_uuid
                    WHERE user_noprofit_accounts.deleted IS NULL
                    ORDER BY user_ssh_keys.created
                    "#,
                )
                .fetch_all(state.database.read())
                .await?;

                let total: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM user_ssh_keys")
                    .fetch_one(state.database.read())
                    .await?;
                eprintln!(
                    "{} SSH keys stored, {} of linked accounts",
                    total.to_string().cyan(),
                    keys.len().to_string().cyan()
                );

                let delay = std::time::Duration::from_millis(args.delay_ms);
                let (mut sent, mut unreadable, mut failed, mut in_a_row) = (0, 0, 0, 0);

                for (index, (account_id, fingerprint)) in keys.iter().enumerate() {
                    let Some(fingerprint) = shared::anti_alt::openssh_sha256(fingerprint) else {
                        unreadable += 1;
                        continue;
                    };

                    match config
                        .alt_signal(
                            &state.client,
                            *account_id,
                            "ssh_key",
                            &serde_json::Value::String(fingerprint),
                        )
                        .await
                    {
                        Ok(()) => {
                            sent += 1;
                            in_a_row = 0;
                        }
                        Err(err) => {
                            failed += 1;
                            in_a_row += 1;
                            eprintln!("{} {err:#}", "failed:".red());

                            if in_a_row >= FAILURES_IN_A_ROW {
                                eprintln!(
                                    "{}",
                                    format!("stopped after {FAILURES_IN_A_ROW} failures in a row")
                                        .red()
                                );
                                break;
                            }
                        }
                    }

                    if (index + 1) % 100 == 0 {
                        eprintln!("{} of {} done", index + 1, keys.len());
                    }

                    tokio::time::sleep(delay).await;
                }

                eprintln!(
                    "sent {}, failed {}, not a SHA256 fingerprint {}",
                    sent.to_string().green(),
                    failed.to_string().red(),
                    unreadable.to_string().yellow()
                );

                Ok(if failed > 0 { 1 } else { 0 })
            })
        })
    }
}
