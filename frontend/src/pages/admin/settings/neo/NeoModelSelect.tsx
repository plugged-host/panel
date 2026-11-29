// plugged.host: picks one of the models neo and rux run on (the panel's, or noprofit.space's while it runs neo), 0 for none.
import { useEffect, useState } from 'react';
import getNeoModels from '@/api/admin/system/neo/getNeoModels.ts';
import Select from '@/elements/input/Select.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';

const page = 'pages.admin.settings.tabs.neo.page';

interface Props {
  label: string;
  description: string;
  /** What 0 means here. */
  defaultLabel: string;
  value: number;
  onChange: (slot: number) => void;
}

export default function NeoModelSelect({ label, description, defaultLabel, value, onChange }: Props) {
  const { t } = useTranslations();
  const [models, setModels] = useState<{ slot: number; label: string }[]>([]);

  useEffect(() => {
    getNeoModels()
      .then((answer) => setModels(answer.models))
      .catch(() => setModels([]));
  }, []);

  const data = [
    { value: '0', label: defaultLabel },
    ...models.map((model) => ({
      value: String(model.slot),
      label: model.label.trim()
        ? t(`${page}.form.ticketModelSlot`, { slot: model.slot, label: model.label.trim() })
        : t(`${page}.form.ticketModelSlotPlain`, { slot: model.slot }),
    })),
  ];
  // a slot that is saved but cannot answer now stays visible, so saving keeps it
  if (value > 0 && !models.some((model) => model.slot === value)) {
    data.push({ value: String(value), label: t(`${page}.form.ticketModelSlotPlain`, { slot: value }) });
  }

  return (
    <Select
      label={label}
      description={description}
      data={data}
      value={String(value)}
      onChange={(next) => next && onChange(Number(next))}
      allowDeselect={false}
    />
  );
}
