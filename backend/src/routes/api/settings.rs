use super::State;
use utoipa_axum::{router::OpenApiRouter, routes};

// plugged.host: IP fallback for browsers without a device timezone.
// Only use a country when IANA zone.tab lists exactly one zone for it.
fn ip_timezone(headers: &axum::http::HeaderMap) -> Option<chrono_tz::Tz> {
    let header = |name: &'static str| headers.get(name)?.to_str().ok();
    if let Some(zone) = header("cf-timezone").and_then(|value| value.parse().ok()) {
        return Some(zone);
    }
    let country = header("cf-ipcountry")?;
    include_str!("country_zones.txt").lines().find_map(|line| {
        let (code, name) = line.split_once(' ')?;
        (code == country).then(|| name.parse().ok()).flatten()
    })
}

mod get {
    use serde::Serialize;
    use shared::{
        GetState,
        response::{ApiResponse, ApiResponseResult},
    };
    use utoipa::ToSchema;

    #[derive(ToSchema, Serialize)]
    struct ResponseApp<'a> {
        url: &'a str,
        additional_urls: &'a [compact_str::CompactString],
        icon: &'a str,
        icon_light: Option<&'a str>,
        banner: Option<&'a str>,
        banner_light: Option<&'a str>,
        name: &'a str,
        language: &'a str,
        registration_enabled: bool,
        password_login_enabled: bool,
        email_two_factor_enabled: bool,
        email_verification_required: bool,
        two_factor_accepted_methods: &'a [shared::settings::app::TwoFactorMethod],
        debug: bool,
        release: &'a str,
        ip_timezone: Option<&'static str>, // plugged.host
        /// plugged.host: the theme colour, Theme v2's accent (frontend lib/accent.ts).
        theme_color: &'a str,
        /// plugged.host: the seasonal theme over it (frontend lib/seasonalTheme.ts).
        seasonal_theme: shared::settings::metadata::SeasonalTheme,
    }

    #[derive(ToSchema, Serialize)]
    struct ResponseWebauthn {
        enabled: bool,
        allow_discoverable: bool,
    }

    #[derive(ToSchema, Serialize)]
    struct ResponseServer<'a> {
        max_file_manager_view_size: u64,
        max_file_manager_content_search_size: u64,
        max_file_manager_search_results: u64,
        max_subuser_count: u64,
        max_schedule_step_count: u64,
        max_backup_group_count: u64,
        max_firewall_rule_count: u64,
        max_firewall_rule_source_count: u64,
        max_tunnel_connection_count: u64,
        max_tunnel_port_count: u64,
        max_database_instance_database_count: u64,
        max_database_instance_user_count: u64,

        allow_overwriting_custom_docker_image: bool,
        allow_acknowledging_installation_failure: bool,
        allow_changing_trash_settings: bool,

        container_prelude: &'a str,
    }

    #[derive(ToSchema, Serialize)]
    struct ResponseUser<'a> {
        max_server_group_count: u64,
        max_api_key_count: u64,
        max_command_snippet_count: u64,
        max_security_key_count: u64,
        max_ssh_key_count: u64,

        allow_changing_language: bool,
        allow_changing_avatar: bool,

        route_order: Option<&'a [shared::settings::RouteOrderItem]>,
    }

    /// plugged.host: noprofit.space sign-in, when it is set up.
    #[derive(ToSchema, Serialize)]
    struct ResponseNoprofit<'a> {
        enabled: bool,
        accounts_url: Option<&'a str>,
        admins_only: bool,
        /// SFTP passwords are checked by noprofit.space (its account API is set up).
        sftp_passwords: bool,
    }

    /// plugged.host: what players may do with servers themselves.
    #[derive(ToSchema, Serialize)]
    struct ResponseGames {
        create_enabled: bool,
        allow_resizing: bool,
        allow_deleting: bool,
        transfer_enabled: bool,
        /// Servers have a Subdomains page (docs/features/subdomains.md).
        subdomains_enabled: bool,
        /// Servers have a VS Code page (docs/features/devboxes.md).
        devboxes_enabled: bool,
        /// What paid servers are called (docs/features/dedicated.md).
        dedicated_name: compact_str::CompactString,
        /// Paid servers are on sale: players get the Paid page.
        dedicated_offered: bool,
        /// The monthly price of the smallest paid size (euro cents), for "from €2.00 / month" where
        /// players are led to Paid; `None` when it costs nothing.
        dedicated_from: Option<i32>,
    }

    /// plugged.host: whether the welcome tour runs (docs/features/welcome-tour.md).
    #[derive(ToSchema, Serialize)]
    struct ResponseTour {
        enabled: bool,
    }

    /// plugged.host: where players are asked for a review (docs/features/reviews.md); an empty
    /// `url` turns the prompt and the link off.
    #[derive(ToSchema, Serialize)]
    struct ResponseReviews<'a> {
        url: &'a str,
        site: compact_str::CompactString,
        delay_days: i32,
        interval_days: i32,
    }

    /// plugged.host: which parts of the economy players see (docs/features/economy.md).
    #[derive(ToSchema, Serialize)]
    struct ResponseEconomy<'a> {
        credits_enabled: bool,
        tokens_enabled: bool,
        membership_enabled: bool,
        panel_access_enabled: bool,
        plus_name: &'a str,
        plusplus_name: &'a str,
        /// The profile badges' labels, colours and optional Discord roles.
        badges: Vec<shared::badges::BadgeConfig>,
        /// The sale for the holiday strip on every signed-in page, while its look is Holiday.
        sale: Option<shared::economy::ApiDiscount>,
    }

    /// plugged.host: whether the chat with neo is offered (docs/features/neo.md).
    #[derive(ToSchema, Serialize)]
    struct ResponseNeo {
        enabled: bool,
    }

    /// plugged.host: the Discord rewards page and invite links (docs/features/discord.md).
    #[derive(ToSchema, Serialize)]
    struct ResponseDiscord<'a> {
        enabled: bool,
        /// Empty: no invite links or buttons.
        invite_url: &'a str,
    }

    /// plugged.host: Account › Partners (docs/features/partners.md): shown while the program is
    /// on, the form open while the bot and credits are set up too.
    #[derive(ToSchema, Serialize)]
    struct ResponsePartners {
        enabled: bool,
        open: bool,
    }

    /// plugged.host: the Windows app's admin-only download (docs/features/app.md).
    #[derive(ToSchema, Serialize)]
    struct ResponseAppDownload {
        enabled: bool,
        version: String,
    }

    #[derive(ToSchema, Serialize)]
    struct Response<'a> {
        time: chrono::DateTime<chrono::Utc>,
        oobe_step: Option<&'a str>,
        disabled_extensions: Vec<compact_str::CompactString>,

        #[schema(inline)]
        captcha_provider: shared::settings::PublicCaptchaProvider<'a>,
        #[schema(inline)]
        app: ResponseApp<'a>,
        #[schema(inline)]
        webauthn: ResponseWebauthn,
        #[schema(inline)]
        server: ResponseServer<'a>,
        #[schema(inline)]
        user: ResponseUser<'a>,
        #[schema(inline)]
        noprofit: ResponseNoprofit<'a>,
        #[schema(inline)]
        games: ResponseGames, // plugged.host
        #[schema(inline)]
        tour: ResponseTour, // plugged.host
        #[schema(inline)]
        reviews: ResponseReviews<'a>, // plugged.host
        #[schema(inline)]
        economy: ResponseEconomy<'a>, // plugged.host
        #[schema(inline)]
        discord: ResponseDiscord<'a>, // plugged.host
        #[schema(inline)]
        ads: shared::ads::ApiAdsSettings, // plugged.host
        #[schema(inline)]
        neo: ResponseNeo, // plugged.host
        #[schema(inline)]
        partners: ResponsePartners, // plugged.host
        /// plugged.host: the desktop app is offered on this panel.
        #[schema(inline)]
        app_download: ResponseAppDownload,
    }

    #[utoipa::path(get, path = "/", responses(
        (status = OK, body = inline(Response)),
    ))]
    pub async fn route(state: GetState, headers: axum::http::HeaderMap) -> ApiResponseResult {
        // plugged.host: read the optional edge timezone from request headers.
        // plugged.host: asked before the settings guard is held (docs/features/dedicated.md)
        let dedicated = shared::dedicated::offer(&state).await;
        let settings = state.settings.get().await?;
        // plugged.host: noprofit.space owns sign-in when connected
        let noprofit_connected = settings.noprofit.connected();

        ApiResponse::new_serialized(Response {
            time: chrono::Utc::now(),
            oobe_step: settings.oobe_step.as_deref(),
            disabled_extensions: state.extensions.inactive(),
            captcha_provider: settings.captcha_provider.to_public_provider(),
            app: ResponseApp {
                url: &settings.app.url,
                additional_urls: &settings.app.additional_urls,
                icon: &settings.app.icon,
                icon_light: settings.app.icon_light.as_deref(),
                banner: settings.app.banner.as_deref(),
                banner_light: settings.app.banner_light.as_deref(),
                name: &settings.app.name,
                language: &settings.app.language,
                registration_enabled: settings.app.registration_enabled && !noprofit_connected,
                password_login_enabled: settings.app.password_login_enabled,
                email_two_factor_enabled: settings.app.email_two_factor_enabled,
                email_verification_required: settings.app.email_verification_required,
                two_factor_accepted_methods: &settings.app.two_factor_accepted_methods,
                debug: state.env.is_debug(),
                release: shared::RELEASE,
                ip_timezone: super::ip_timezone(&headers).map(|zone| zone.name()), // plugged.host
                theme_color: &settings.metadata.theme_color,
                seasonal_theme: settings.metadata.seasonal_theme, // plugged.host
            },
            webauthn: ResponseWebauthn {
                // plugged.host: no security keys while noprofit.space owns sign-in
                enabled: settings.webauthn.enabled && !noprofit_connected,
                allow_discoverable: settings.webauthn.allow_discoverable,
            },
            server: ResponseServer {
                max_file_manager_view_size: settings.server.max_file_manager_view_size,
                max_file_manager_content_search_size: settings
                    .server
                    .max_file_manager_content_search_size,
                max_file_manager_search_results: settings.server.max_file_manager_search_results,
                max_subuser_count: settings.server.max_subuser_count,
                max_schedule_step_count: settings.server.max_schedule_step_count,
                max_backup_group_count: settings.server.max_backup_group_count,
                max_firewall_rule_count: settings.server.max_firewall_rule_count,
                max_firewall_rule_source_count: settings.server.max_firewall_rule_source_count,
                max_tunnel_connection_count: settings.server.max_tunnel_connection_count,
                max_tunnel_port_count: settings.server.max_tunnel_port_count,
                max_database_instance_database_count: settings
                    .server
                    .max_database_instance_database_count,
                max_database_instance_user_count: settings.server.max_database_instance_user_count,

                allow_overwriting_custom_docker_image: settings
                    .server
                    .allow_overwriting_custom_docker_image,
                allow_acknowledging_installation_failure: settings
                    .server
                    .allow_acknowledging_installation_failure,
                allow_changing_trash_settings: settings.server.allow_changing_trash_settings,
                container_prelude: &settings.server.container_prelude,
            },
            user: ResponseUser {
                max_server_group_count: settings.user.max_server_group_count,
                max_api_key_count: settings.user.max_api_key_count,
                max_command_snippet_count: settings.user.max_command_snippet_count,
                max_security_key_count: settings.user.max_security_key_count,
                max_ssh_key_count: settings.user.max_ssh_key_count,

                allow_changing_language: settings.user.allow_changing_language,
                allow_changing_avatar: settings.user.allow_changing_avatar,

                route_order: settings.user.route_order.as_deref(),
            },
            noprofit: ResponseNoprofit {
                enabled: noprofit_connected,
                accounts_url: noprofit_connected
                    .then(|| settings.noprofit.accounts_url.trim_end_matches('/')),
                admins_only: noprofit_connected && settings.noprofit.admins_only,
                sftp_passwords: settings
                    .noprofit
                    .config()
                    .is_some_and(|noprofit| noprofit.sync_enabled()),
            },
            // plugged.host
            games: ResponseGames {
                create_enabled: settings.games.create_enabled,
                allow_resizing: settings.games.allow_resizing,
                allow_deleting: settings.games.allow_deleting,
                transfer_enabled: settings.games.transfer_enabled,
                subdomains_enabled: settings.subdomains.active(),
                devboxes_enabled: shared::devboxes::offered(&settings),
                dedicated_name: shared::dedicated::product_name(&settings),
                dedicated_offered: dedicated.offered,
                dedicated_from: dedicated.from,
            },
            tour: ResponseTour {
                enabled: settings.tour.enabled,
            },
            reviews: ResponseReviews {
                url: &settings.reviews.url,
                site: settings.reviews.site_name(),
                delay_days: settings.reviews.delay_days,
                interval_days: settings.reviews.interval_days,
            },
            economy: ResponseEconomy {
                credits_enabled: settings.economy.credits_enabled,
                tokens_enabled: settings.economy.tokens_enabled,
                membership_enabled: settings.economy.membership_enabled,
                panel_access_enabled: settings.economy.panel_access_enabled,
                plus_name: &settings.economy.plus_name,
                plusplus_name: &settings.economy.plusplus_name,
                badges: settings.economy.badges.clone(),
                sale: shared::economy::ApiDiscount::strip_at(&settings.economy, chrono::Utc::now()),
            },
            discord: ResponseDiscord {
                enabled: settings.discord.active(),
                invite_url: &settings.discord.invite_url,
            },
            ads: shared::ads::ApiAdsSettings::new(&settings.ads),
            neo: ResponseNeo {
                enabled: shared::neo::offered(&settings),
            },
            partners: ResponsePartners {
                enabled: settings.partners.enabled,
                open: shared::partners::offered(&settings),
            },
            app_download: ResponseAppDownload {
                // plugged.host: Windows or Linux (docs/features/app.md)
                enabled: shared::desktop_app::offered(),
                version: std::env::var("PLUGGED_APP_VERSION")
                    .ok()
                    .map(|version| version.trim().to_owned())
                    .filter(|version| !version.is_empty())
                    .unwrap_or_else(|| "3.1.0".into()),
            },
        })
        .ok()
    }
}

pub fn router(state: &State) -> OpenApiRouter<State> {
    OpenApiRouter::new()
        .routes(routes!(get::route))
        .with_state(state.clone())
}

// plugged.host: missing or ambiguous location data must not guess a timezone.
#[cfg(test)]
mod timezone_tests {
    use super::ip_timezone;

    #[test]
    fn prefer_specific_location() {
        let mut headers = axum::http::HeaderMap::new();
        headers.insert("cf-ipcountry", "US".parse().unwrap());
        assert_eq!(ip_timezone(&headers), None);
        headers.insert("cf-ipcountry", "JP".parse().unwrap());
        headers.insert("cf-timezone", "invalid".parse().unwrap());
        assert_eq!(ip_timezone(&headers), Some(chrono_tz::Asia::Tokyo));
        headers.insert("cf-timezone", "Europe/London".parse().unwrap());
        assert_eq!(ip_timezone(&headers), Some(chrono_tz::Europe::London));
    }
}
