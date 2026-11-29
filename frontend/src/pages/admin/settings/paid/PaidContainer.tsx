// plugged.host: Admin › Settings › Hosting › Paid Servers: on or off, and the per-unit prices players' own sizes are priced with (docs/features/dedicated.md)
import { useForm } from '@mantine/form';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { z } from 'zod';
import updatePaidSettings from '@/api/admin/settings/updatePaidSettings.ts';
import { formatEuro } from '@/elements/AddFundsLink.tsx';
import AdminSubContentContainer from '@/elements/containers/AdminSubContentContainer.tsx';
import { type FieldDef, FormEngine } from '@/elements/form-engine/index.ts';
import Group from '@/elements/layout/Group.tsx';
import Text from '@/elements/typography/Text.tsx';
import { PaidSize, Pricing, paidPrice } from '@/lib/paidPricing.ts';
import { adminSettingsPaidSchema } from '@/lib/schemas/admin/settings.ts';
import { liveValidation } from '@/plugins/form/liveValidation.ts';
import { useFormDraft } from '@/plugins/form/useFormDraft.ts';
import { useHydrateForm } from '@/plugins/form/useHydrateForm.ts';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { useAdminStore } from '@/stores/admin.tsx';
import SettingsSaveButton from '../SettingsSaveButton.tsx';
import { useSettingsSection } from '../useSettingsSection.ts';

type PaidValues = z.infer<typeof adminSettingsPaidSchema>;
type Resource = 'cpu' | 'memory' | 'disk';

const paidEmptyFormValues: PaidValues = {
  enabled: false,
  cpuPrice: 1,
  cpuMin: 1,
  cpuStep: 1,
  cpuMax: 16,
  cpuExtra: 25,
  cpuFree: 0,
  memoryPrice: 0.25,
  memoryMin: 4,
  memoryStep: 2,
  memoryMax: 64,
  memoryExtra: 10,
  memoryFree: 0,
  diskPrice: 0.01,
  diskMin: 100,
  diskStep: 100,
  diskMax: 1000,
  diskExtra: 0,
  diskFree: 100,
};

/** The form's euros as the panel prices them (ten-thousandths of a euro). */
function pricingOf(values: PaidValues): Pricing {
  const unit = (resource: Resource) => ({
    price: Math.round(Number(values[`${resource}Price`]) * 10_000) || 0,
    min: Number(values[`${resource}Min`]) || 0,
    step: Number(values[`${resource}Step`]) || 0,
    max: Number(values[`${resource}Max`]) || 0,
    extra: Number(values[`${resource}Extra`]) || 0,
    free: Number(values[`${resource}Free`]) || 0,
  });

  return { cpu: unit('cpu'), memory: unit('memory'), disk: unit('disk') };
}

/** The smallest size and the one a step above it on every resource, with their prices. */
function Examples({ values }: { values: PaidValues }) {
  const { t, language } = useTranslations();
  const pricing = pricingOf(values);
  const page = 'pages.admin.settings.tabs.paid.page.form';

  const smallest: PaidSize = { threads: pricing.cpu.min, memory: pricing.memory.min, disk: pricing.disk.min };
  const next: PaidSize = {
    threads: Math.min(pricing.cpu.min + pricing.cpu.step, pricing.cpu.max),
    memory: Math.min(pricing.memory.min + pricing.memory.step, pricing.memory.max),
    disk: Math.min(pricing.disk.min + pricing.disk.step, pricing.disk.max),
  };
  const line = (size: PaidSize) =>
    t(`${page}.example`, {
      threads: String(size.threads),
      memory: String(size.memory),
      disk: String(size.disk),
      price: formatEuro(paidPrice(pricing, size), language),
    });

  return (
    <div className='flex flex-col gap-1'>
      <Text size='sm' fw={600}>
        {t(`${page}.examples`, {})}
      </Text>
      <Text size='sm' c='dimmed'>
        {line(smallest)}
      </Text>
      <Text size='sm' c='dimmed'>
        {line(next)}
      </Text>
    </div>
  );
}

export default function PaidContainer() {
  const { t } = useTranslations();
  const paid = useAdminStore((state) => state.paid);
  const page = 'pages.admin.settings.tabs.paid.page.form';

  const form = useForm<PaidValues>({
    initialValues: paidEmptyFormValues,
    ...liveValidation,
    validate: zod4Resolver(adminSettingsPaidSchema),
  });

  useHydrateForm(form, paid, (values: PaidValues) => values);
  useFormDraft(form, 'paid');

  const { loading, submit } = useSettingsSection({
    form,
    schema: adminSettingsPaidSchema,
    storeKey: 'paid',
    update: updatePaidSettings,
    successMessage: t('pages.admin.settings.tabs.paid.page.toast.updated', {}),
  });

  const resourceFields = (resource: Resource): FieldDef<PaidValues>[] => [
    { type: 'divider', name: `${resource}Divider`, label: t(`${page}.${resource}`, {}) },
    {
      type: 'number',
      name: `${resource}Price`,
      label: t(`${page}.price`, {}),
      description: t(resource === 'cpu' ? `${page}.priceThread` : `${page}.priceGb`, {}),
      required: true,
      props: { min: 0, max: 10000, decimalScale: 4, fixedDecimalScale: true, prefix: '€' },
    },
    {
      type: 'number',
      name: `${resource}Extra`,
      label: t(`${page}.extra`, {}),
      description: t(`${page}.extraDescription`, {}),
      required: true,
      props: { min: 0, max: 1000, allowDecimal: false, suffix: '%' },
    },
    {
      type: 'number',
      name: `${resource}Min`,
      label: t(`${page}.min`, {}),
      required: true,
      props: { min: 1, allowDecimal: false },
    },
    {
      type: 'number',
      name: `${resource}Max`,
      label: t(`${page}.max`, {}),
      required: true,
      props: { min: 1, allowDecimal: false },
    },
    {
      type: 'number',
      name: `${resource}Step`,
      label: t(`${page}.step`, {}),
      required: true,
      props: { min: 1, allowDecimal: false },
    },
    {
      type: 'number',
      name: `${resource}Free`,
      label: t(`${page}.free`, {}),
      description: t(`${page}.freeDescription`, {}),
      required: true,
      props: { min: 0, allowDecimal: false },
    },
  ];

  const fields: FieldDef<PaidValues>[] = [
    {
      type: 'switch',
      name: 'enabled',
      label: t(`${page}.enabled`, {}),
      description: t(`${page}.enabledDescription`, {}),
      colSpan: 'full',
    },
    {
      type: 'custom',
      name: 'help',
      colSpan: 'full',
      render: () => (
        <Text size='sm' c='dimmed'>
          {t(`${page}.help`, {})}
        </Text>
      ),
    },
    ...resourceFields('cpu'),
    ...resourceFields('memory'),
    ...resourceFields('disk'),
    {
      type: 'custom',
      name: 'examples',
      colSpan: 'full',
      render: (f) => <Examples values={f.getValues()} />,
    },
  ];

  return (
    <AdminSubContentContainer title={t('pages.admin.settings.tabs.paid.page.title', {})} titleOrder={2}>
      <form onSubmit={form.onSubmit(submit)}>
        <FormEngine form={form} fields={fields} />

        <Group mt='md'>
          <SettingsSaveButton loading={loading} disabled={!form.isValid()} />
        </Group>
      </form>
    </AdminSubContentContainer>
  );
}
