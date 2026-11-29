// plugged.host: the model slot neo uses in support tickets (shared/src/tickets.rs).
import { UseFormReturnType } from '@mantine/form';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import NeoModelSelect from './NeoModelSelect.tsx';
import type { NeoValues } from './neoFormValues.ts';

const page = 'pages.admin.settings.tabs.neo.page';

export default function TicketModelField({ form }: { form: UseFormReturnType<NeoValues> }) {
  const { t } = useTranslations();

  return (
    <NeoModelSelect
      label={t(`${page}.form.ticketModel`, {})}
      description={t(`${page}.form.ticketModelDescription`, {})}
      defaultLabel={t(`${page}.form.ticketModelDefault`, {})}
      value={form.getValues().ticketModel}
      onChange={(slot) => form.setFieldValue('ticketModel', slot)}
    />
  );
}
