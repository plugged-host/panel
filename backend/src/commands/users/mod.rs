use shared::extensions::commands::CliCommandGroupBuilder;

mod create;
mod disable_2fa;
mod export_plans; // plugged.host
mod report_ssh_keys; // plugged.host
mod reset_password;
mod verify_email;

pub fn commands(cli: CliCommandGroupBuilder) -> CliCommandGroupBuilder {
    cli.add_command(
        "create",
        "Creates a new user for the Panel.",
        create::CreateCommand,
    )
    .add_command(
        "disable-2fa",
        "Disables two-factor authentication for a user.",
        disable_2fa::Disable2FACommand,
    )
    .add_command(
        "reset-password",
        "Resets a user's password.",
        reset_password::ResetPasswordCommand,
    )
    // plugged.host: docs/features/central-plans.md
    .add_command(
        "export-plans",
        "Prints every linked account's tokens and membership for the central service's plans import.",
        export_plans::ExportPlansCommand,
    )
    // plugged.host: docs/features/anti-alt.md
    .add_command(
        "report-ssh-keys",
        "Reports every stored SSH key to the central account service's anti-alt review once.",
        report_ssh_keys::ReportSshKeysCommand,
    )
    .add_command(
        "verify-email",
        "Marks a user's email address as verified.",
        verify_email::VerifyEmailCommand,
    )
}
