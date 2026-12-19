use rand::RngExt;
use shared::models::{
    ByUuid, CreatableModel,
    admin_activity::AdminActivity,
    announcement::Announcement,
    backup_configuration::BackupConfiguration,
    egg_repository::EggRepository,
    node::Node,
    oauth_provider_mapping::OAuthProviderMapping,
    server::Server,
    server_activity::ServerActivity,
    server_backup::{BackupDisk, ServerBackup},
    server_database_instance::ServerDatabaseInstance,
    system_backup_policy::SystemBackupPolicy,
    user_activity::UserActivity,
    user_api_key::UserApiKey,
    user_command_snippet::UserCommandSnippet,
    user_email_verification::UserEmailVerification,
    user_password_reset::UserPasswordReset,
    user_security_key::UserSecurityKey,
    user_server_group::UserServerGroup,
    user_session::UserSession,
    user_two_factor_code::UserTwoFactorCode,
};
use std::str::FromStr;

async fn database_instance_running(
    state: &shared::State,
    database_instance: &ServerDatabaseInstance,
) -> bool {
    let api_client = match database_instance
        .database_agent_host
        .api_client(&state.database)
        .await
    {
        Ok(api_client) => api_client,
        Err(err) => {
            tracing::warn!(
                database_instance = %database_instance.uuid,
                "failed to create database agent client for system backup: {err:#?}"
            );

            return false;
        }
    };

    match api_client
        .get_instances_instance_utilization(database_instance.uuid)
        .await
    {
        Ok(utilization) => matches!(
            utilization.utilization.state,
            db_agent_api::ContainerState::Running
        ),
        Err(err) => {
            tracing::debug!(
                database_instance = %database_instance.uuid,
                "failed to load database instance utilization for system backup: {err:#?}"
            );

            false
        }
    }
}

pub async fn define_background_tasks(
    background_task_builder: &shared::extensions::background_tasks::BackgroundTaskBuilder,
) {
    background_task_builder
        .add_task("collect_telemetry", async |state| {
            fn generate_randomized_cron_schedule() -> croner::Cron {
                let mut rng = rand::rng();
                let seconds: u8 = rng.random_range(0..60);
                let minutes: u8 = rng.random_range(0..60);
                let hours: u8 = rng.random_range(0..24);

                format!("{} {} {} * * *", seconds, minutes, hours)
                    .parse()
                    .unwrap()
            }

            let settings = state.settings.get().await?;
            if !settings.app.telemetry_enabled {
                drop(settings);
                tokio::time::sleep(std::time::Duration::from_mins(60)).await;

                return Ok(());
            }
            let cron_schedule = settings
                .telemetry_cron_schedule
                .clone()
                .unwrap_or_else(generate_randomized_cron_schedule);
            if settings.telemetry_cron_schedule.is_none() {
                drop(settings);
                let mut new_settings = state.settings.get_mut().await?;
                new_settings.telemetry_cron_schedule = Some(cron_schedule.clone());
                new_settings.save().await?;
            } else {
                drop(settings);
            }

            let schedule_iter = cron_schedule.iter_after(chrono::Utc::now());

            for target_datetime in schedule_iter {
                let target_timestamp = target_datetime.timestamp();
                let now_timestamp = chrono::Utc::now().timestamp();
                let sleep_duration = target_timestamp - now_timestamp;
                if sleep_duration <= 0 {
                    tokio::time::sleep(std::time::Duration::from_secs(1)).await;
                    continue;
                }

                tokio::time::sleep(std::time::Duration::from_secs(sleep_duration as u64)).await;

                let telemetry_data = match shared::telemetry::TelemetryData::collect(&state).await {
                    Ok(data) => data,
                    Err(err) => {
                        tracing::error!("failed to collect telemetry data: {:#?}", err);
                        continue;
                    }
                };

                if let Err(err) = state
                    .client
                    .post("https://calagopus.com/api/telemetry")
                    .json(&telemetry_data)
                    .send()
                    .await
                {
                    tracing::error!("failed to send telemetry data: {:#?}", err);
                } else {
                    tracing::info!("successfully sent telemetry data");
                }
            }

            Ok(())
        })
        .await;
    background_task_builder
        .add_cron_task(
            "delete_expired_sessions",
            croner::Cron::from_str("0 */5 * * * *").unwrap(),
            async |state| {
                let session_duration = state
                    .settings
                    .get_as(|s| s.app.session_duration_seconds)
                    .await?;

                let deleted_sessions =
                    UserSession::delete_unused(&state.database, session_duration as i64).await?;
                if deleted_sessions > 0 {
                    tracing::info!("deleted {} expired user sessions", deleted_sessions);
                }

                Ok(())
            },
        )
        .await;
    background_task_builder
        .add_cron_task(
            "delete_expired_api_keys",
            croner::Cron::from_str("0 */30 * * * *").unwrap(),
            async |state| {
                let deleted_api_keys = UserApiKey::delete_expired(&state.database).await?;
                if deleted_api_keys > 0 {
                    tracing::info!("deleted {} expired user api keys", deleted_api_keys);
                }

                Ok(())
            },
        )
        .await;
    background_task_builder
        .add_cron_task(
            "delete_expired_email_verifications",
            croner::Cron::from_str("0 */30 * * * *").unwrap(),
            async |state| {
                let deleted_email_verifications =
                    UserEmailVerification::delete_expired(&state.database).await?;
                if deleted_email_verifications > 0 {
                    tracing::info!(
                        "deleted {} expired user email verifications",
                        deleted_email_verifications
                    );
                }

                Ok(())
            },
        )
        .await;
    background_task_builder
        .add_cron_task(
            "delete_expired_two_factor_codes",
            croner::Cron::from_str("0 */5 * * * *").unwrap(),
            async |state| {
                let deleted_two_factor_codes =
                    UserTwoFactorCode::delete_expired(&state.database).await?;
                if deleted_two_factor_codes > 0 {
                    tracing::info!(
                        "deleted {} expired user two factor codes",
                        deleted_two_factor_codes
                    );
                }

                Ok(())
            },
        )
        .await;
    background_task_builder
        .add_cron_task(
            "delete_expired_password_resets",
            croner::Cron::from_str("0 */30 * * * *").unwrap(),
            async |state| {
                let deleted_password_resets =
                    UserPasswordReset::delete_expired(&state.database).await?;
                if deleted_password_resets > 0 {
                    tracing::info!(
                        "deleted {} expired user password resets",
                        deleted_password_resets
                    );
                }

                Ok(())
            },
        )
        .await;
    background_task_builder
        .add_cron_task(
            "delete_unconfigured_security_keys",
            croner::Cron::from_str("0 */30 * * * *").unwrap(),
            async |state| {
                let registration_timeout = state
                    .settings
                    .get_as(|s| s.webauthn.registration_timeout_seconds)
                    .await?;

                let deleted_security_keys = UserSecurityKey::delete_unconfigured(
                    &state.database,
                    registration_timeout as i64,
                )
                .await?;
                if deleted_security_keys > 0 {
                    tracing::info!(
                        "deleted {} unconfigured user security keys",
                        deleted_security_keys
                    );
                }

                Ok(())
            },
        )
        .await;
    background_task_builder
        .add_cron_task(
            "cleanup_uuid_arrays",
            croner::Cron::from_str("0 * * * * *").unwrap(),
            async |state| {
                let cleaned_announcements =
                    Announcement::cleanup_uuid_arrays(&state.database).await?;
                if cleaned_announcements > 0 {
                    tracing::info!(
                        "cleaned up {} invalid UUIDs in announcements",
                        cleaned_announcements
                    );
                }

                let cleaned_user_command_snippets =
                    UserCommandSnippet::cleanup_uuid_arrays(&state.database).await?;
                if cleaned_user_command_snippets > 0 {
                    tracing::info!(
                        "cleaned up {} invalid UUIDs in user command snippets",
                        cleaned_user_command_snippets
                    );
                }

                let cleaned_user_server_groups =
                    UserServerGroup::cleanup_uuid_arrays(&state.database).await?;
                if cleaned_user_server_groups > 0 {
                    tracing::info!(
                        "cleaned up {} invalid UUIDs in user server groups",
                        cleaned_user_server_groups
                    );
                }

                let cleaned_prune_jobs =
                    BackupConfiguration::cleanup_uuid_arrays(&state.database).await?;
                if cleaned_prune_jobs > 0 {
                    tracing::info!(
                        "cleaned up stale node uuids in {} backup configuration prune jobs",
                        cleaned_prune_jobs
                    );
                }

                let cleaned_oauth_provider_mappings =
                    OAuthProviderMapping::cleanup_uuid_arrays(&state.database).await?;
                if cleaned_oauth_provider_mappings > 0 {
                    tracing::info!(
                        "cleaned up {} oauth provider mappings with stale references",
                        cleaned_oauth_provider_mappings
                    );
                }

                let cleaned_ratelimit_exempt_api_keys =
                    state.settings.cleanup_ratelimit_exempt_api_keys().await?;
                if cleaned_ratelimit_exempt_api_keys > 0 {
                    tracing::info!(
                        "cleaned up {} stale api key uuids in ratelimit exemptions",
                        cleaned_ratelimit_exempt_api_keys
                    );
                }

                Ok(())
            },
        )
        .await;
    background_task_builder
        .add_task("run_restic_prune_jobs", async |state| {
            const CHECK_INTERVAL: std::time::Duration = std::time::Duration::from_secs(60);
            const NODE_REQUEST_TIMEOUT: std::time::Duration = std::time::Duration::from_secs(30);

            let mut interval = tokio::time::interval(CHECK_INTERVAL);
            interval.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);

            let mut last_check = chrono::Utc::now();

            loop {
                interval.tick().await;
                let now = chrono::Utc::now();

                let mut page = 1;
                let mut completed = true;

                loop {
                    let backup_configurations = match BackupConfiguration::all_with_pagination(
                        &state.database,
                        page,
                        50,
                        None,
                    )
                    .await
                    {
                        Ok(configs) => configs,
                        Err(err) => {
                            tracing::error!(
                                page,
                                "failed to load backup configurations for prune sweep: {err:#?}"
                            );
                            completed = false;
                            break;
                        }
                    };

                    if backup_configurations.data.is_empty() {
                        break;
                    }

                    for backup_configuration in &backup_configurations.data {
                        let config_uuid = backup_configuration.uuid;
                        let Some(restic) = &backup_configuration.backup_configs.restic else {
                            continue;
                        };
                        if restic.prune_jobs.is_empty() {
                            continue;
                        }

                        let mut due_nodes: std::collections::HashSet<uuid::Uuid> = Default::default();
                        for prune_job in &restic.prune_jobs {
                            let due = prune_job
                                .cron
                                .iter_after(last_check)
                                .next()
                                .is_some_and(|next| next <= now);
                            if due {
                                due_nodes.extend(prune_job.nodes.iter().copied());
                            }
                        }

                        if due_nodes.is_empty() {
                            continue;
                        }

                        let mut restic = restic.clone();
                        if let Err(err) = restic.decrypt(&state.database).await {
                            tracing::error!(
                                backup_configuration = %config_uuid,
                                "failed to decrypt restic configuration for prune job: {err:#?}"
                            );
                            continue;
                        }
                        let configuration = restic.into_wings_configuration();

                        for node_uuid in due_nodes {
                            let node = match Node::by_uuid_optional_cached(&state.database, node_uuid).await {
                                Ok(Some(node)) => node,
                                Ok(None) => continue,
                                Err(err) => {
                                    tracing::warn!(node = %node_uuid, "failed to load node for restic prune job: {err:#?}");
                                    continue;
                                }
                            };

                            let client = match node.api_client(&state.database).await {
                                Ok(client) => client,
                                Err(err) => {
                                    tracing::warn!(node = %node_uuid, "failed to create wings client for restic prune job: {err:#?}");
                                    continue;
                                }
                            };

                            let request_data = wings_api::system_restic_prune::post::RequestBody {
                                configuration: Some(configuration.clone()),
                                dry_run: false,
                                foreground: false,
                            };
                            let request = client.post_system_restic_prune(
                                &request_data
                            );

                            match tokio::time::timeout(NODE_REQUEST_TIMEOUT, request).await {
                                Ok(Ok(_)) => tracing::info!(
                                    node = %node_uuid,
                                    backup_configuration = %config_uuid,
                                    "started restic prune job"
                                ),
                                Ok(Err(err)) => tracing::error!(
                                    node = %node_uuid,
                                    backup_configuration = %config_uuid,
                                    "failed to start restic prune job: {err:#?}"
                                ),
                                Err(_) => tracing::error!(
                                    node = %node_uuid,
                                    backup_configuration = %config_uuid,
                                    "restic prune request timed out"
                                ),
                            }
                        }
                    }

                    page += 1;
                }

                if completed {
                    last_check = now;
                }
            }
        })
        .await;
    background_task_builder
        .add_cron_task("delete_old_activity", croner::Cron::from_str("0 */30 * * * *").unwrap(), async |state| {
            let settings = state.settings.get().await?;
            let admin_retention_days = settings.activity.admin_log_retention_days;
            let admin_retention_count = settings.activity.admin_log_retention_count;
            let user_retention_days = settings.activity.user_log_retention_days;
            let user_retention_count = settings.activity.user_log_retention_count;
            let server_retention_days = settings.activity.server_log_retention_days;
            let server_retention_count = settings.activity.server_log_retention_count;
            drop(settings);

            let deleted_admin_activity = AdminActivity::delete_older_than(
                &state.database,
                chrono::Utc::now() - chrono::Duration::days(admin_retention_days as i64),
            )
            .await?;
            if deleted_admin_activity > 0 {
                tracing::info!("deleted {} old admin activity logs", deleted_admin_activity);
            }

            if let Some(admin_retention_count) = admin_retention_count {
                let deleted_admin_activity = AdminActivity::retain_latest_logs(
                    &state.database,
                    admin_retention_count as i64,
                )
                .await?;
                if deleted_admin_activity > 0 {
                    tracing::info!(
                        "deleted {} old admin activity logs to retain latest {} logs",
                        deleted_admin_activity,
                        admin_retention_count
                    );
                }
            }

            let deleted_user_activity = UserActivity::delete_older_than(
                &state.database,
                chrono::Utc::now() - chrono::Duration::days(user_retention_days as i64),
            )
            .await?;
            if deleted_user_activity > 0 {
                tracing::info!("deleted {} old user activity logs", deleted_user_activity);
            }

            if let Some(user_retention_count) = user_retention_count {
                let deleted_user_activity = UserActivity::retain_latest_logs_per_user(
                    &state.database,
                    user_retention_count as i64,
                )
                .await?;
                if deleted_user_activity > 0 {
                    tracing::info!(
                        "deleted {} old user activity logs to retain latest {} logs",
                        deleted_user_activity,
                        user_retention_count
                    );
                }
            }

            let deleted_server_activity = ServerActivity::delete_older_than(
                &state.database,
                chrono::Utc::now() - chrono::Duration::days(server_retention_days as i64),
            )
            .await?;
            if deleted_server_activity > 0 {
                tracing::info!(
                    "deleted {} old server activity logs",
                    deleted_server_activity
                );
            }

            if let Some(server_retention_count) = server_retention_count {
                let deleted_server_activity = ServerActivity::retain_latest_logs_per_server(
                    &state.database,
                    server_retention_count as i64,
                )
                .await?;
                if deleted_server_activity > 0 {
                    tracing::info!(
                        "deleted {} old server activity logs to retain latest {} logs per server",
                        deleted_server_activity,
                        server_retention_count
                    );
                }
            }

            // plugged.host: old notifications go with old activity (docs/features/notifications.md)
            let deleted_notifications = shared::notifications::prune(&state).await?;
            if deleted_notifications > 0 {
                tracing::info!("deleted {} old notifications", deleted_notifications);
            }

            Ok(())
        })
        .await;
    background_task_builder
        .add_cron_task(
            "redispatch_stale_backup_deletions",
            croner::Cron::from_str("0 * * * * *").unwrap(),
            async |state| {
                let redispatched =
                    shared::models::server_backup::ServerBackup::redispatch_stale_deletions(&state)
                        .await?;
                if redispatched > 0 {
                    tracing::info!("retried {} pending backup deletions", redispatched);
                }

                Ok(())
            },
        )
        .await;
    background_task_builder
        .add_cron_task(
            "prune_backup_groups",
            croner::Cron::from_str("0 0 * * * *").unwrap(),
            async |state| {
                let pruned =
                    shared::models::server_backup::ServerBackup::prune_group_backups(&state)
                        .await?;
                if pruned > 0 {
                    tracing::info!("pruned {} backups outside their group retention", pruned);
                }

                Ok(())
            },
        )
        .await;
    background_task_builder
        .add_cron_task(
            "sync_egg_repositories",
            croner::Cron::from_str("0 0 3 * * *").unwrap(),
            async |state| {
                for egg_repository in EggRepository::all_auto_sync(&state.database).await? {
                    match egg_repository.sync(&state).await {
                        Ok(found) => tracing::info!(
                            egg_repository = %egg_repository.uuid,
                            "synced egg repository {}, found {} eggs",
                            egg_repository.name,
                            found
                        ),
                        Err(err) => tracing::error!(
                            egg_repository = %egg_repository.uuid,
                            "failed to sync egg repository {}: {:#?}",
                            egg_repository.name,
                            err
                        ),
                    }
                }

                Ok(())
            },
        )
        .await;
    background_task_builder
        .add_cron_task(
            "prune_ungrouped_backups",
            croner::Cron::from_str("0 15 * * * *").unwrap(),
            async |state| {
                let pruned =
                    shared::models::server_backup::ServerBackup::prune_ungrouped_backups(&state)
                        .await?;
                if pruned > 0 {
                    tracing::info!("pruned {} failed ungrouped backups", pruned);
                }

                Ok(())
            },
        )
        .await;
    background_task_builder
        .add_task("run_system_backup_policies", async |state| {
            const CHECK_INTERVAL: std::time::Duration = std::time::Duration::from_secs(60);
            const CANDIDATE_LIMIT: i64 = 256;

            let mut interval = tokio::time::interval(CHECK_INTERVAL);
            interval.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);

            loop {
                interval.tick().await;
                let now = chrono::Utc::now();

                let policies = match SystemBackupPolicy::all_schedulable(&state.database).await {
                    Ok(policies) => policies,
                    Err(err) => {
                        tracing::error!(
                            "failed to load system backup policies for scheduling: {err:#?}"
                        );
                        continue;
                    }
                };

                for policy in policies {
                    let candidates =
                        match policy.due_candidates(&state.database, CANDIDATE_LIMIT).await {
                            Ok(candidates) => candidates,
                            Err(err) => {
                                tracing::error!(
                                    policy = %policy.uuid,
                                    "failed to load due servers for system backup policy: {err:#?}"
                                );
                                continue;
                            }
                        };

                    let candidate_count = candidates.len() as i64;
                    let mut pending_trigger = false;
                    let mut inflight_by_scope: std::collections::HashMap<uuid::Uuid, i64> =
                        Default::default();

                    for candidate in candidates {
                        let cron_due = policy.enabled
                            && policy
                                .cron
                                .iter_after(
                                    candidate
                                        .last_attempt
                                        .unwrap_or(candidate.coverage_start)
                                        .and_utc(),
                                )
                                .next()
                                .is_some_and(|next| next <= now);
                        let trigger_due = policy.triggered.is_some_and(|triggered| {
                            candidate
                                .last_attempt
                                .is_none_or(|last_attempt| last_attempt < triggered)
                        });
                        if !cron_due && !trigger_due {
                            continue;
                        }

                        let parallelism_scope = candidate
                            .database_agent_host_uuid
                            .unwrap_or(candidate.node_uuid);
                        let inflight = match inflight_by_scope.entry(parallelism_scope) {
                            std::collections::hash_map::Entry::Occupied(entry) => entry.into_mut(),
                            std::collections::hash_map::Entry::Vacant(entry) => {
                                let count = match candidate.database_agent_host_uuid {
                                    Some(database_agent_host_uuid) => ServerBackup::count_system_inflight_by_system_backup_policy_uuid_database_agent_host_uuid(
                                        &state.database,
                                        policy.uuid,
                                        database_agent_host_uuid,
                                    )
                                    .await,
                                    None => ServerBackup::count_system_inflight_by_system_backup_policy_uuid_node_uuid(
                                        &state.database,
                                        policy.uuid,
                                        candidate.node_uuid,
                                    )
                                    .await,
                                };

                                match count {
                                    Ok(count) => entry.insert(count),
                                    Err(err) => {
                                        tracing::error!(
                                            policy = %policy.uuid,
                                            scope = %parallelism_scope,
                                            "failed to count in-flight system backups: {err:#?}"
                                        );
                                        continue;
                                    }
                                }
                            }
                        };
                        if *inflight >= policy.parallelism as i64 {
                            pending_trigger = pending_trigger || trigger_due;
                            continue;
                        }

                        let server = match Server::by_uuid_optional(
                            &state.database,
                            candidate.server_uuid,
                        )
                        .await
                        {
                            Ok(Some(server)) => server,
                            Ok(None) => continue,
                            Err(err) => {
                                tracing::warn!(
                                    server = %candidate.server_uuid,
                                    "failed to load server for system backup: {err:#?}"
                                );
                                continue;
                            }
                        };

                        let node = match server.node.fetch_cached(&state.database).await {
                            Ok(node) => node,
                            Err(err) => {
                                tracing::warn!(
                                    node = %candidate.node_uuid,
                                    "failed to load node for system backup: {err:#?}"
                                );
                                continue;
                            }
                        };
                        if node.maintenance_enabled {
                            continue;
                        }

                        let database_instance = match candidate.database_instance_uuid {
                            Some(database_instance_uuid) => {
                                match ServerDatabaseInstance::by_server_uuid_uuid(
                                    &state.database,
                                    server.uuid,
                                    database_instance_uuid,
                                )
                                .await
                                {
                                    Ok(Some(database_instance)) => Some(database_instance),
                                    Ok(None) => continue,
                                    Err(err) => {
                                        tracing::warn!(
                                            database_instance = %database_instance_uuid,
                                            "failed to load database instance for system backup: {err:#?}"
                                        );
                                        continue;
                                    }
                                }
                            }
                            None => None,
                        };

                        let backup_configuration = match &policy.backup_configuration {
                            Some(backup_configuration) => {
                                match backup_configuration.fetch_cached(&state.database).await {
                                    Ok(backup_configuration) => Some(backup_configuration),
                                    Err(err) => {
                                        tracing::warn!(
                                            policy = %policy.uuid,
                                            "failed to load backup configuration for system backup policy: {err:#?}"
                                        );
                                        continue;
                                    }
                                }
                            }
                            None => server.backup_configuration(&state.database).await,
                        };
                        let Some(backup_configuration) = backup_configuration else {
                            continue;
                        };
                        if backup_configuration.maintenance_enabled {
                            continue;
                        }

                        let metadata = match &database_instance {
                            Some(database_instance) => {
                                if matches!(
                                    backup_configuration.backup_disk,
                                    BackupDisk::Btrfs | BackupDisk::Zfs
                                ) {
                                    continue;
                                }

                                if !database_instance_running(&state, database_instance).await {
                                    continue;
                                }

                                ServerBackup::generate_database_metadata(database_instance)
                            }
                            None => match ServerBackup::generate_metadata(&state, &server).await {
                                Ok(metadata) => metadata,
                                Err(err) => {
                                    tracing::warn!(
                                        server = %server.uuid,
                                        "failed to generate metadata for system backup: {err:#?}"
                                    );
                                    continue;
                                }
                            },
                        };

                        let options = shared::models::server_backup::CreateServerBackupOptions {
                            server: &server,
                            name: ServerBackup::default_name(),
                            backup_group_uuid: None,
                            system_backup_policy_uuid: Some(policy.uuid),
                            database_instance: database_instance.as_ref(),
                            backup_configuration: Some(backup_configuration),
                            ignored_files: Vec::new(),
                            metadata,
                        };
                        let backup = match ServerBackup::create(&state, options).await {
                            Ok(backup) => backup,
                            Err(err) => {
                                tracing::error!(
                                    server = %server.uuid,
                                    policy = %policy.uuid,
                                    "failed to create system backup: {err:#?}"
                                );
                                continue;
                            }
                        };

                        *inflight += 1;
                        pending_trigger = pending_trigger || trigger_due;

                        let (event, data) = match &database_instance {
                            Some(database_instance) => (
                                "server:database-backup.create",
                                serde_json::json!({
                                    "source": "system-backup-policy",
                                    "uuid": backup.uuid,
                                    "name": backup.name,
                                    "policy": policy.name,
                                    "database_instance_uuid": database_instance.uuid,
                                    "database_instance_name": database_instance.name,
                                }),
                            ),
                            None => (
                                "server:backup.create",
                                serde_json::json!({
                                    "source": "system-backup-policy",
                                    "uuid": backup.uuid,
                                    "name": backup.name,
                                    "policy": policy.name,
                                }),
                            ),
                        };

                        if let Err(err) = ServerActivity::create(
                            &state,
                            shared::models::server_activity::CreateServerActivityOptions {
                                server_uuid: server.uuid,
                                user_uuid: None,
                                impersonator_uuid: None,
                                api_key_uuid: None,
                                schedule_uuid: None,
                                event: event.into(),
                                ip: None,
                                data,
                                created: None,
                            },
                        )
                        .await
                        {
                            tracing::warn!(
                                server = %server.uuid,
                                "failed to log system backup creation activity: {err:#?}"
                            );
                        }
                    }

                    if let Some(triggered) = policy.triggered
                        && !pending_trigger
                        && candidate_count < CANDIDATE_LIMIT
                        && let Err(err) = policy.clear_trigger(&state.database, triggered).await
                    {
                        tracing::error!(
                            policy = %policy.uuid,
                            "failed to clear system backup policy trigger: {err:#?}"
                        );
                    }
                }
            }
        })
        .await;
    // plugged.host: keep noprofit.space users in step (shared::noprofit; a no-op without it).
    background_task_builder
        .add_cron_task(
            "sync_noprofit_accounts",
            croner::Cron::from_str("0 * * * * *").unwrap(),
            async |state| shared::noprofit::sync_all(&state).await,
        )
        .await;
    // plugged.host: node telemetry (shared::node_telemetry): every node once a minute, a week kept.
    background_task_builder
        .add_cron_task(
            "sample_nodes",
            croner::Cron::from_str("30 * * * * *").unwrap(),
            async |state| {
                shared::node_telemetry::sample_all(&state).await?;
                // the deployment pause goes by the samples just taken
                shared::models::node::placement::pause_overloaded(&state).await
            },
        )
        .await;
    // plugged.host: moves of servers (shared::server_transfers): done, retried, queued ones started
    background_task_builder
        .add_cron_task(
            "settle_transfers",
            croner::Cron::from_str("*/15 * * * * *").unwrap(),
            async |state| shared::server_transfers::settle(&state).await,
        )
        .await;
    // plugged.host: node failover (shared::node_failover): automatic ones started, servers moved
    // along, old copies removed once their node is back
    background_task_builder
        .add_cron_task(
            "settle_failovers",
            croner::Cron::from_str("*/15 * * * * *").unwrap(),
            async |state| shared::node_failover::settle(&state).await,
        )
        .await;
    // plugged.host: servers giving back a lowered allowance (shared::allowance_cuts)
    background_task_builder
        .add_cron_task(
            "settle_allowance_cuts",
            croner::Cron::from_str("45 * * * * *").unwrap(),
            async |state| shared::allowance_cuts::settle(&state).await,
        )
        .await;
    // plugged.host: the start queue (shared::start_queue): the front of each line let go once its
    // node has room, everyone who waited long enough regardless
    background_task_builder
        .add_cron_task(
            "release_start_queue",
            croner::Cron::from_str("*/10 * * * * *").unwrap(),
            async |state| shared::start_queue::settle(&state).await,
        )
        .await;
    // plugged.host: limbo (shared::limbo): idle servers stopped and parked, parks and restores
    // moved along
    background_task_builder
        .add_cron_task(
            "settle_limbo",
            croner::Cron::from_str("50 * * * * *").unwrap(),
            async |state| shared::limbo::settle(&state).await,
        )
        .await;
    // plugged.host: devboxes (shared::devboxes::reconcile): idle and max-runtime stops, stops
    // finished, moved or unused devboxes removed, stray devbox containers killed
    background_task_builder
        .add_cron_task(
            "reconcile_devboxes",
            croner::Cron::from_str("40 * * * * *").unwrap(),
            async |state| shared::devboxes::reconcile::run(&state).await,
        )
        .await;
    // plugged.host: Edge DSS maintenance + proactive 90% scale-out & optional idle reap
    background_task_builder
        .add_cron_task(
            "reconcile_edge",
            croner::Cron::from_str("20 * * * * *").unwrap(),
            async |state| shared::edge::reconcile(&state).await,
        )
        .await;
    // plugged.host: Atlas clean stop before 24h session limit (volumes preserved)
    background_task_builder
        .add_cron_task(
            "reconcile_atlas",
            croner::Cron::from_str("55 * * * * *").unwrap(),
            async |state| shared::atlas::stop_expired(&state).await,
        )
        .await;
    // plugged.host: the in-game ad (shared::ads)
    background_task_builder
        .add_cron_task(
            "send_in_game_ads",
            croner::Cron::from_str("30 * * * * *").unwrap(),
            async |state| shared::ads::send_in_game(&state).await,
        )
        .await;
    // plugged.host: memberships renewing by themselves, ending soon and running out (shared::economy)
    background_task_builder
        .add_cron_task(
            "settle_memberships",
            croner::Cron::from_str("15 * * * * *").unwrap(),
            async |state| shared::economy::settle_memberships(&state).await,
        )
        .await;
    // plugged.host: paid servers' months paid again from their owners' Funds, or suspended
    // (shared::dedicated, docs/features/dedicated.md)
    background_task_builder
        .add_cron_task(
            "settle_paid_servers",
            croner::Cron::from_str("45 */5 * * * *").unwrap(),
            async |state| shared::dedicated::settle(&state).await,
        )
        .await;
    // plugged.host: server upgrades that ran out ended (limits back, boosts synced), ends-soon
    // notifications (shared::server_upgrades)
    background_task_builder
        .add_cron_task(
            "settle_upgrades",
            croner::Cron::from_str("25 * * * * *").unwrap(),
            async |state| shared::server_upgrades::settle(&state).await,
        )
        .await;
    // plugged.host: referrers of friends who earned the threshold (shared::referrals)
    background_task_builder
        .add_cron_task(
            "pay_referrals",
            croner::Cron::from_str("25 * * * * *").unwrap(),
            async |state| shared::referrals::pay(&state).await,
        )
        .await;
    // plugged.host: the second membership's end sent to the panel whose membership comes with it
    // (shared::membership_bundle; a no-op until it is set up)
    background_task_builder
        .add_cron_task(
            "sync_membership_bundle",
            croner::Cron::from_str("25 * * * * *").unwrap(),
            async |state| shared::membership_bundle::sync(&state).await,
        )
        .await;
    // plugged.host: neo's chats past their retention (shared::neo::conversations)
    background_task_builder
        .add_cron_task(
            "prune_neo_conversations",
            croner::Cron::from_str("0 45 4 * * *").unwrap(),
            async |state| {
                let days = state.settings.get().await?.neo.retention_days;
                let pruned =
                    shared::neo::conversations::Conversation::prune(&state.database, days).await?;
                if pruned > 0 {
                    tracing::info!("pruned {} neo conversations", pruned);
                }

                Ok(())
            },
        )
        .await;
    // plugged.host: Discord (shared::discord): the bots' gateway sessions started and stopped as
    // the settings ask, linked members checked, matured invites paid, departures the bot missed
    background_task_builder
        .add_cron_task(
            "discord_gateway",
            croner::Cron::from_str("*/15 * * * * *").unwrap(),
            async |state| shared::discord::gateway::supervise(&state).await,
        )
        .await;
    // plugged.host: rux (shared::rux): due giveaway draws, lost orders, the tools' and watch's ticks
    background_task_builder
        .add_cron_task(
            "rux",
            croner::Cron::from_str("*/10 * * * * *").unwrap(),
            async |state| shared::rux::tick(&state).await,
        )
        .await;
    // plugged.host: neo on Discord (shared::neo::discord): messages whose answer was lost, and
    // its old messages after neo's retention days
    background_task_builder
        .add_cron_task(
            "recover_neo_discord_messages",
            croner::Cron::from_str("20 * * * * *").unwrap(),
            async |state| shared::neo::discord::recover(&state).await,
        )
        .await;
    background_task_builder
        .add_cron_task(
            "prune_neo_discord_messages",
            croner::Cron::from_str("0 50 4 * * *").unwrap(),
            async |state| shared::neo::discord::prune(&state).await,
        )
        .await;
    background_task_builder
        .add_cron_task(
            "sync_discord_members",
            croner::Cron::from_str("0 */5 * * * *").unwrap(),
            async |state| shared::discord::members::sync(&state).await,
        )
        .await;
    background_task_builder
        .add_cron_task(
            "settle_discord_invites",
            croner::Cron::from_str("30 */5 * * * *").unwrap(),
            async |state| shared::discord::invites::settle_all(&state).await,
        )
        .await;
    background_task_builder
        .add_cron_task(
            "reconcile_discord_invites",
            croner::Cron::from_str("0 23 * * * *").unwrap(),
            async |state| shared::discord::invites::reconcile(&state).await,
        )
        .await;
    background_task_builder
        .add_cron_task(
            "prune_node_telemetry",
            croner::Cron::from_str("0 15 4 * * *").unwrap(),
            async |state| {
                let pruned = shared::node_telemetry::prune(&state.database).await?;
                if pruned > 0 {
                    tracing::info!("pruned {} node telemetry samples", pruned);
                }

                Ok(())
            },
        )
        .await;
    // plugged.host: deleted servers' held copies: the older ones at once, the newest when the hold
    // ends (shared::deleted_servers)
    background_task_builder
        .add_cron_task(
            "purge_deleted_servers",
            croner::Cron::from_str("30 */10 * * * *").unwrap(),
            async |state| shared::deleted_servers::purge(&state).await,
        )
        .await;
    // plugged.host: suspended servers whose deletion time passed (docs/features/suspension.md)
    background_task_builder
        .add_cron_task(
            "purge_suspended_servers",
            croner::Cron::from_str("0 */5 * * * *").unwrap(),
            async |state| {
                shared::models::server::suspension::purge_due(&state).await?;

                Ok(())
            },
        )
        .await;
    // plugged.host: the public status page (shared::status): a check a minute, after the nodes' sample.
    background_task_builder
        .add_cron_task(
            "collect_status",
            croner::Cron::from_str("45 * * * * *").unwrap(),
            async |state| shared::status::collect(&state).await,
        )
        .await;
    background_task_builder
        .add_cron_task(
            "prune_status",
            croner::Cron::from_str("0 20 4 * * *").unwrap(),
            async |state| {
                let pruned = shared::status::prune(&state).await?;
                if pruned > 0 {
                    tracing::info!("pruned {} days of status uptime", pruned);
                }

                Ok(())
            },
        )
        .await;
    // plugged.host: shared operators and coordinated deployments never auto-suspend.
    background_task_builder
        .add_cron_task(
            "review_coordination",
            croner::Cron::from_str("30 * * * * *").unwrap(),
            async |state| shared::abuse::coordination::review(&state).await,
        )
        .await;
    // plugged.host: verify even manual suspensions when scanning is off.
    background_task_builder
        .add_cron_task(
            "verify_suspensions",
            croner::Cron::from_str("45 * * * * *").unwrap(),
            async |state| shared::abuse::enforcement::retry(&state).await,
        )
        .await;
    // plugged.host: retry interrupted support turns without replaying writes.
    background_task_builder
        .add_cron_task(
            "recover_tickets",
            croner::Cron::from_str("30 */5 * * * *").unwrap(),
            async |state| shared::tickets::recover(&state).await,
        )
        .await;
    // plugged.host: abuse protection (shared::abuse): the CPU and process watch every minute, the
    // full scan of every server every three hours.
    background_task_builder
        .add_cron_task(
            "watch_abuse",
            croner::Cron::from_str("15 * * * * *").unwrap(),
            async |state| shared::abuse::watch(&state).await,
        )
        .await;
    background_task_builder
        .add_cron_task(
            "scan_abuse",
            croner::Cron::from_str("0 7 */3 * * *").unwrap(),
            async |state| shared::abuse::scan_all(&state).await,
        )
        .await;
    // plugged.host: the partner program (shared::partners): partnerships whose payment day came
    // checked and paid, held or suspended; suspended ones checked again once a day
    background_task_builder
        .add_cron_task(
            "settle_partners",
            croner::Cron::from_str("0 */15 * * * *").unwrap(),
            async |state| shared::partners::settle(&state).await,
        )
        .await;
    background_task_builder
        .add_cron_task(
            "prune_system_backups",
            croner::Cron::from_str("0 30 * * * *").unwrap(),
            async |state| {
                let pruned =
                    shared::models::server_backup::ServerBackup::prune_system_backups(&state)
                        .await?;
                if pruned > 0 {
                    tracing::info!(
                        "pruned {} system backups past their policy retention window",
                        pruned
                    );
                }

                Ok(())
            },
        )
        .await;
}
