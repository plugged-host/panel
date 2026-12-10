// plugged.host: a sliding sale's curve in one line under its settings (lib/sale.ts, docs/features/economy.md#sales)
import { z } from 'zod';
import Text from '@/elements/typography/Text.tsx';
import { intlLocale } from '@/lib/languages.ts';
import { curveSamples, formatSaleDay, saleCurve } from '@/lib/sale.ts';
import { adminSettingsEconomySchema } from '@/lib/schemas/admin/settings.ts';
import { useTranslations } from '@/providers/TranslationProvider.tsx';

type EconomyValues = z.infer<typeof adminSettingsEconomySchema>;

const page = 'pages.admin.settings.tabs.economy.page.form';

export default function SalePreview({ values }: { values: EconomyValues }) {
  const { t, language } = useTranslations();
  const peak = values.storeDiscountPeak;
  const starts = values.storeDiscountStarts ? new Date(values.storeDiscountStarts) : null;
  const ends = values.storeDiscountEnds ? new Date(values.storeDiscountEnds) : null;

  if (!peak || values.storeDiscount <= 0) return null;
  if (!starts || !ends) {
    return (
      <Text size='sm' c='dimmed'>
        {t(`${page}.storeDiscountPreviewMissing`, {})}
      </Text>
    );
  }

  const days = saleCurve(values.storeDiscount, starts, peak, ends);
  if (days.length === 0) {
    return (
      <Text size='sm' c='red'>
        {t(`${page}.storeDiscountPreviewInvalid`, {})}
      </Text>
    );
  }

  const locale = intlLocale(language);
  const line = curveSamples(days, peak)
    .map((day) => t(`${page}.storeDiscountPreviewDay`, { date: formatSaleDay(day.day, locale), percent: day.percent }))
    .join(' · ');

  return (
    <Text size='sm' c='dimmed'>
      {t(`${page}.storeDiscountPreview`, { days: line })}
    </Text>
  );
}
