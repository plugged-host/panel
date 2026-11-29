// plugged.host: the paid servers settings section: on or off and the per-unit prices players' own sizes are priced with (docs/features/dedicated.md).

use super::{
    ExtensionSettings, SettingsDeserializeExt, SettingsDeserializer, SettingsSerializeExt,
    SettingsSerializer,
};
use crate::dedicated::{Pricing, UnitPrice};
use compact_str::ToCompactString;
use garde::Validate;
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;

/// The most a unit may cost: €10,000 (in ten-thousandths of a euro).
const PRICE_MAX: i64 = 100_000_000;
/// The largest minimum, step or maximum of a resource (threads, or GB).
const UNITS_MAX: i32 = 1_000_000;

/// Paid servers: players build their own size on the Paid page and pay a month of it from their
/// Funds. Each resource has a price per unit (a thread, a GB of memory, a GB of disk), a minimum,
/// a step and a maximum, a percentage added to each unit above the minimum, and units of the
/// minimum that are free ([`crate::dedicated::UnitPrice`]). Prices are kept in ten-thousandths of a
/// euro and read as euros by the admin API.
#[derive(Clone, Debug, PartialEq, ToSchema, Serialize, Deserialize)]
pub struct AppSettingsPaid {
    /// Players may order paid servers (and see the Paid page and its teasers).
    pub enabled: bool,

    #[serde(serialize_with = "as_euros", deserialize_with = "from_euros")]
    #[schema(value_type = f64)]
    pub cpu_price: i64,
    pub cpu_min: i32,
    pub cpu_step: i32,
    pub cpu_max: i32,
    pub cpu_extra: i32,
    pub cpu_free: i32,

    #[serde(serialize_with = "as_euros", deserialize_with = "from_euros")]
    #[schema(value_type = f64)]
    pub memory_price: i64,
    pub memory_min: i32,
    pub memory_step: i32,
    pub memory_max: i32,
    pub memory_extra: i32,
    pub memory_free: i32,

    #[serde(serialize_with = "as_euros", deserialize_with = "from_euros")]
    #[schema(value_type = f64)]
    pub disk_price: i64,
    pub disk_min: i32,
    pub disk_step: i32,
    pub disk_max: i32,
    pub disk_extra: i32,
    pub disk_free: i32,
}

fn as_euros<S: serde::Serializer>(value: &i64, serializer: S) -> Result<S::Ok, S::Error> {
    serializer.serialize_f64(*value as f64 / 10_000.0)
}

fn from_euros<'de, D: serde::Deserializer<'de>>(deserializer: D) -> Result<i64, D::Error> {
    Ok(ten_thousandths(f64::deserialize(deserializer)?))
}

/// Euros (up to four decimals) in ten-thousandths of a euro.
fn ten_thousandths(euros: f64) -> i64 {
    (euros * 10_000.0).round() as i64
}

impl Default for AppSettingsPaid {
    fn default() -> Self {
        Self {
            enabled: false,
            // €1.00 a thread, 1 to 16, each thread above the first 25% more
            cpu_price: 10_000,
            cpu_min: 1,
            cpu_step: 1,
            cpu_max: 16,
            cpu_extra: 25,
            cpu_free: 0,
            // €0.25 a GB, 4 to 64 GB in steps of 2, each GB above 4 10% more
            memory_price: 2_500,
            memory_min: 4,
            memory_step: 2,
            memory_max: 64,
            memory_extra: 10,
            memory_free: 0,
            // €0.01 a GB, 100 to 1000 GB in steps of 100, the first 100 GB free
            disk_price: 100,
            disk_min: 100,
            disk_step: 100,
            disk_max: 1000,
            disk_extra: 0,
            disk_free: 100,
        }
    }
}

impl AppSettingsPaid {
    pub fn pricing(&self) -> Pricing {
        Pricing {
            cpu: UnitPrice {
                price: self.cpu_price,
                min: self.cpu_min,
                step: self.cpu_step,
                max: self.cpu_max,
                extra: self.cpu_extra,
                free: self.cpu_free,
            },
            memory: UnitPrice {
                price: self.memory_price,
                min: self.memory_min,
                step: self.memory_step,
                max: self.memory_max,
                extra: self.memory_extra,
                free: self.memory_free,
            },
            disk: UnitPrice {
                price: self.disk_price,
                min: self.disk_min,
                step: self.disk_step,
                max: self.disk_max,
                extra: self.disk_extra,
                free: self.disk_free,
            },
        }
    }
}

/// The paid servers tab of Admin › Settings: every field optional, `null` leaves it alone. Prices
/// are euros with up to four decimals.
#[derive(ToSchema, Validate, Deserialize)]
pub struct PayloadPaid {
    #[garde(skip)]
    enabled: Option<bool>,

    #[garde(inner(range(min = 0.0, max = 10_000.0)))]
    cpu_price: Option<f64>,
    #[garde(inner(range(min = 1, max = UNITS_MAX)))]
    cpu_min: Option<i32>,
    #[garde(inner(range(min = 1, max = UNITS_MAX)))]
    cpu_step: Option<i32>,
    #[garde(inner(range(min = 1, max = UNITS_MAX)))]
    cpu_max: Option<i32>,
    #[garde(inner(range(min = 0, max = 1000)))]
    cpu_extra: Option<i32>,
    #[garde(inner(range(min = 0, max = UNITS_MAX)))]
    cpu_free: Option<i32>,

    #[garde(inner(range(min = 0.0, max = 10_000.0)))]
    memory_price: Option<f64>,
    #[garde(inner(range(min = 1, max = UNITS_MAX)))]
    memory_min: Option<i32>,
    #[garde(inner(range(min = 1, max = UNITS_MAX)))]
    memory_step: Option<i32>,
    #[garde(inner(range(min = 1, max = UNITS_MAX)))]
    memory_max: Option<i32>,
    #[garde(inner(range(min = 0, max = 1000)))]
    memory_extra: Option<i32>,
    #[garde(inner(range(min = 0, max = UNITS_MAX)))]
    memory_free: Option<i32>,

    #[garde(inner(range(min = 0.0, max = 10_000.0)))]
    disk_price: Option<f64>,
    #[garde(inner(range(min = 1, max = UNITS_MAX)))]
    disk_min: Option<i32>,
    #[garde(inner(range(min = 1, max = UNITS_MAX)))]
    disk_step: Option<i32>,
    #[garde(inner(range(min = 1, max = UNITS_MAX)))]
    disk_max: Option<i32>,
    #[garde(inner(range(min = 0, max = 1000)))]
    disk_extra: Option<i32>,
    #[garde(inner(range(min = 0, max = UNITS_MAX)))]
    disk_free: Option<i32>,
}

impl PayloadPaid {
    /// Applies the changes, or says what does not fit together (a maximum under the minimum, more
    /// free units than the minimum).
    pub fn apply(self, settings: &mut AppSettingsPaid) -> Result<(), &'static str> {
        let mut next = settings.clone();

        macro_rules! set {
            ($($field:ident),*) => {
                $(if let Some(value) = self.$field {
                    next.$field = value;
                })*
            };
        }
        macro_rules! set_price {
            ($($field:ident),*) => {
                $(if let Some(value) = self.$field {
                    next.$field = ten_thousandths(value).clamp(0, PRICE_MAX);
                })*
            };
        }

        set!(
            enabled,
            cpu_min,
            cpu_step,
            cpu_max,
            cpu_extra,
            cpu_free,
            memory_min,
            memory_step,
            memory_max,
            memory_extra,
            memory_free,
            disk_min,
            disk_step,
            disk_max,
            disk_extra,
            disk_free
        );
        set_price!(cpu_price, memory_price, disk_price);

        let pricing = next.pricing();
        if !pricing.cpu.valid() {
            return Err(
                "cpu threads: the maximum must be at least the minimum, and free at most the minimum",
            );
        }
        if !pricing.memory.valid() {
            return Err(
                "memory: the maximum must be at least the minimum, and free at most the minimum",
            );
        }
        if !pricing.disk.valid() {
            return Err(
                "disk: the maximum must be at least the minimum, and free at most the minimum",
            );
        }

        *settings = next;
        Ok(())
    }
}

#[async_trait::async_trait]
impl SettingsSerializeExt for AppSettingsPaid {
    async fn serialize(
        &self,
        serializer: SettingsSerializer,
    ) -> Result<SettingsSerializer, anyhow::Error> {
        Ok(serializer
            .write_raw_setting("enabled", self.enabled.to_compact_string())
            .write_raw_setting("cpu_price", self.cpu_price.to_compact_string())
            .write_raw_setting("cpu_min", self.cpu_min.to_compact_string())
            .write_raw_setting("cpu_step", self.cpu_step.to_compact_string())
            .write_raw_setting("cpu_max", self.cpu_max.to_compact_string())
            .write_raw_setting("cpu_extra", self.cpu_extra.to_compact_string())
            .write_raw_setting("cpu_free", self.cpu_free.to_compact_string())
            .write_raw_setting("memory_price", self.memory_price.to_compact_string())
            .write_raw_setting("memory_min", self.memory_min.to_compact_string())
            .write_raw_setting("memory_step", self.memory_step.to_compact_string())
            .write_raw_setting("memory_max", self.memory_max.to_compact_string())
            .write_raw_setting("memory_extra", self.memory_extra.to_compact_string())
            .write_raw_setting("memory_free", self.memory_free.to_compact_string())
            .write_raw_setting("disk_price", self.disk_price.to_compact_string())
            .write_raw_setting("disk_min", self.disk_min.to_compact_string())
            .write_raw_setting("disk_step", self.disk_step.to_compact_string())
            .write_raw_setting("disk_max", self.disk_max.to_compact_string())
            .write_raw_setting("disk_extra", self.disk_extra.to_compact_string())
            .write_raw_setting("disk_free", self.disk_free.to_compact_string()))
    }
}

pub struct AppSettingsPaidDeserializer;

#[async_trait::async_trait]
impl SettingsDeserializeExt for AppSettingsPaidDeserializer {
    async fn deserialize_boxed(
        &self,
        mut deserializer: SettingsDeserializer<'_>,
    ) -> Result<ExtensionSettings, anyhow::Error> {
        let defaults = AppSettingsPaid::default();

        macro_rules! read {
            ($field:ident) => {
                deserializer
                    .take_raw_setting(stringify!($field))
                    .and_then(|s| s.parse().ok())
                    .unwrap_or(defaults.$field)
            };
        }

        Ok(Box::new(AppSettingsPaid {
            enabled: read!(enabled),
            cpu_price: read!(cpu_price),
            cpu_min: read!(cpu_min),
            cpu_step: read!(cpu_step),
            cpu_max: read!(cpu_max),
            cpu_extra: read!(cpu_extra),
            cpu_free: read!(cpu_free),
            memory_price: read!(memory_price),
            memory_min: read!(memory_min),
            memory_step: read!(memory_step),
            memory_max: read!(memory_max),
            memory_extra: read!(memory_extra),
            memory_free: read!(memory_free),
            disk_price: read!(disk_price),
            disk_min: read!(disk_min),
            disk_step: read!(disk_step),
            disk_max: read!(disk_max),
            disk_extra: read!(disk_extra),
            disk_free: read!(disk_free),
        }))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn prices_are_euros_with_four_decimals() {
        assert_eq!(ten_thousandths(1.0), 10_000);
        assert_eq!(ten_thousandths(0.25), 2_500);
        assert_eq!(ten_thousandths(0.01), 100);
        assert_eq!(ten_thousandths(0.0001), 1);
        // float noise does not change a cent
        assert_eq!(ten_thousandths(0.1 + 0.2), 3_000);
    }

    #[test]
    fn settings_that_do_not_fit_together_are_refused() {
        let mut settings = AppSettingsPaid::default();
        let payload: PayloadPaid =
            serde_json::from_value(serde_json::json!({ "disk_free": 200 })).unwrap();
        assert!(payload.apply(&mut settings).is_err());
        assert_eq!(settings, AppSettingsPaid::default());

        let payload: PayloadPaid =
            serde_json::from_value(serde_json::json!({ "cpu_price": 1.5, "enabled": true }))
                .unwrap();
        assert!(payload.apply(&mut settings).is_ok());
        assert_eq!(settings.cpu_price, 15_000);
        assert!(settings.enabled);
    }
}
