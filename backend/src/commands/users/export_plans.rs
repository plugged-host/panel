// plugged.host: prints every linked account's tokens and membership for the central service's
// plans import (docs/features/central-plans.md).
use clap::{Args, FromArgMatches};
use colored::Colorize;
use sqlx::Row;

#[derive(Args)]
pub struct ExportPlansArgs {}

pub struct ExportPlansCommand;

/// The plan a membership becomes: the second membership is Max, the first (bought here, not
/// the central bundle, which the central service moves itself) is Pro, anything else Free.
pub fn plan_of(
    plus_until: Option<chrono::NaiveDateTime>,
    plusplus_until: Option<chrono::NaiveDateTime>,
    now: chrono::NaiveDateTime,
) -> (&'static str, Option<chrono::NaiveDateTime>) {
    match (plusplus_until, plus_until) {
        (Some(until), _) if until > now => ("max", Some(until)),
        (_, Some(until)) if until > now => ("pro", Some(until)),
        _ => ("free", None),
    }
}

/// One `account_id<TAB>tokens (hundredths)<TAB>plan<TAB>until<TAB>auto_renew` line.
pub fn line(
    account_id: i64,
    tokens: i64,
    plan: &str,
    until: Option<chrono::NaiveDateTime>,
    auto_renew: bool,
) -> String {
    format!(
        "{account_id}\t{}\t{plan}\t{}\t{}",
        tokens.max(0) * 100,
        until
            .map(|until| until
                .and_utc()
                .to_rfc3339_opts(chrono::SecondsFormat::Secs, true))
            .unwrap_or_default(),
        u8::from(auto_renew)
    )
}

impl shared::extensions::commands::CliCommand<ExportPlansArgs> for ExportPlansCommand {
    fn get_command(&self, command: clap::Command) -> clap::Command {
        command
    }

    fn get_executor(self) -> Box<shared::extensions::commands::ExecutorFunc> {
        Box::new(|env, arg_matches| {
            Box::pin(async move {
                ExportPlansArgs::from_arg_matches(&arg_matches)?;
                let state = shared::AppState::new_cli(env).await?;

                // accounts already on a central plan keep their tokens there
                let rows = sqlx::query(
                    r#"
                    SELECT user_noprofit_accounts.account_id, users.tokens,
                        user_memberships.plus_until, user_memberships.plusplus_until,
                        user_memberships.plus_auto_renew, user_memberships.plusplus_auto_renew
                    FROM user_noprofit_accounts
                    JOIN users ON users.uuid = user_noprofit_accounts.user_uuid
                    LEFT JOIN user_memberships ON user_memberships.user_uuid = users.uuid
                    WHERE user_noprofit_accounts.deleted IS NULL
                        AND jsonb_typeof(user_noprofit_accounts.tier) IS DISTINCT FROM 'object'
                    ORDER BY user_noprofit_accounts.account_id
                    "#,
                )
                .fetch_all(state.database.read())
                .await?;

                let now = chrono::Utc::now().naive_utc();
                let (mut pro, mut max, mut tokens) = (0, 0, 0i64);
                for row in &rows {
                    let account_id: i64 = row.try_get("account_id")?;
                    let balance: i64 = row.try_get("tokens")?;
                    let (plan, until) = plan_of(
                        row.try_get("plus_until")?,
                        row.try_get("plusplus_until")?,
                        now,
                    );
                    let auto_renew = match plan {
                        "max" => row
                            .try_get::<Option<bool>, _>("plusplus_auto_renew")?
                            .unwrap_or(false),
                        "pro" => row
                            .try_get::<Option<bool>, _>("plus_auto_renew")?
                            .unwrap_or(false),
                        _ => false,
                    };
                    match plan {
                        "max" => max += 1,
                        "pro" => pro += 1,
                        _ => {}
                    }
                    tokens += balance.max(0);
                    println!("{}", line(account_id, balance, plan, until, auto_renew));
                }

                eprintln!(
                    "{} accounts, {} on Pro, {} on Max, {} tokens",
                    rows.len().to_string().cyan(),
                    pro.to_string().cyan(),
                    max.to_string().cyan(),
                    tokens.to_string().cyan()
                );

                Ok(0)
            })
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn at(hours: i64) -> chrono::NaiveDateTime {
        chrono::DateTime::from_timestamp(1_800_000_000 + hours * 3600, 0)
            .unwrap()
            .naive_utc()
    }

    #[test]
    fn the_higher_running_membership_wins() {
        assert_eq!(
            plan_of(Some(at(5)), Some(at(2)), at(0)),
            ("max", Some(at(2)))
        );
        assert_eq!(
            plan_of(Some(at(5)), Some(at(-1)), at(0)),
            ("pro", Some(at(5)))
        );
        assert_eq!(plan_of(Some(at(-1)), None, at(0)), ("free", None));
        assert_eq!(plan_of(None, None, at(0)), ("free", None));
    }

    #[test]
    fn lines_carry_hundredths_and_rfc3339() {
        assert_eq!(line(7, 12, "free", None, false), "7\t1200\tfree\t\t0");
        assert_eq!(
            line(7, -3, "pro", Some(at(0)), true),
            format!(
                "7\t0\tpro\t{}\t1",
                at(0)
                    .and_utc()
                    .to_rfc3339_opts(chrono::SecondsFormat::Secs, true)
            )
        );
    }
}
