// plugged.host: the server list's way to the create page, while players may create servers or Paid is
// on sale; Paid is picked on the create page (docs/features/dedicated.md)
import { useNavigate } from 'react-router';
import Button from '@/elements/buttons/Button.tsx';
import usePaidOffer from '@/pages/dashboard/dedicated/usePaidOffer.ts';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { useGlobalStore } from '@/stores/global.ts';

export default function CreateServerButton({ centered = false }: { centered?: boolean }) {
  const { t } = useTranslations();
  const navigate = useNavigate();
  const createEnabled = useGlobalStore((state) => state.settings.games?.createEnabled);
  const { offered } = usePaidOffer();

  if (!createEnabled && !offered) {
    return null;
  }

  return (
    <div className={`flex flex-wrap items-center gap-2${centered ? ' justify-center' : ''}`}>
      <Button data-tour='create-server' onClick={() => navigate(createEnabled ? '/create' : '/create?paid=1')}>
        {t('pages.account.createServer.button', {})}
      </Button>
    </div>
  );
}
