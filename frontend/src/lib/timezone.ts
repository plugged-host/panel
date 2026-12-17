// plugged.host: prefer the device, including an explicit UTC device setting.
export function resolveTimezone(ipTimezone?: string | null): string {
  try {
    const device = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (device) return device;
  } catch {
    // Some browsers hide the timezone.
  }
  if (ipTimezone) {
    try {
      new Intl.DateTimeFormat(undefined, { timeZone: ipTimezone });
      return ipTimezone;
    } catch {
      // The browser's timezone database may be older than the server's.
    }
  }
  return 'UTC';
}

export let displayTimezone = resolveTimezone();

export function setTimezoneFallback(ipTimezone?: string | null) {
  displayTimezone = resolveTimezone(ipTimezone);
}

export function dateFormatter(locale: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(locale, { timeZone: displayTimezone, ...options });
}
