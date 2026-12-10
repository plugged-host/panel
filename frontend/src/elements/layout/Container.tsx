import { faUserCheck } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ReactNode } from 'react';
import { makeComponentHookable } from 'shared';
import Copyright from '@/elements/Copyright.tsx';
import DismissibleAnnouncementAlert from '@/elements/DismissibleAnnouncementAlert.tsx';
import { HolidaySaleStrip } from '@/elements/economy/HolidaySale.tsx'; // plugged.host
import Alert from '@/elements/feedback/Alert.tsx';
import { useAuth } from '@/providers/AuthProvider.tsx';
import { useCurrentWindow } from '@/providers/CurrentWindowProvider.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { useGlobalStore } from '@/stores/global.ts';

interface LayoutProps {
  children: ReactNode;
  isNormal: boolean;
}

function Container({ children, isNormal }: LayoutProps) {
  const { t } = useTranslations();
  const { impersonating } = useAuth();
  const { id } = useCurrentWindow();
  const announcements = useGlobalStore((state) => state.announcements);
  const serverName = useGlobalStore((state) => state.serverName);

  return (
    <div
      className={
        isNormal
          ? 'flex flex-col justify-between min-w-full h-full'
          : 'flex flex-col justify-between h-full overflow-auto'
      }
    >
      <div>
        {impersonating && (
          <div className='theme-main theme-main-banner'>
            <Alert icon={<FontAwesomeIcon icon={faUserCheck} />} color='yellow'>
              {t('elements.container.alert.impersonating', {})}
            </Alert>
          </div>
        )}
        {!id &&
          announcements.map((announcement) => (
            <DismissibleAnnouncementAlert key={announcement.uuid} announcement={announcement} />
          ))}
        {/* plugged.host: the Holiday sale's strip (docs/features/economy.md#sales) */}
        <HolidaySaleStrip />

        {children}
      </div>
      {/* plugged.host: the footer at the end of the page column, not the window */}
      <div className='w-full px-4 md:px-6 lg:px-8 pb-4 flex flex-col items-end'>
        {serverName && (
          <span className='text-xs text-(--mantine-color-dimmed)'>
            {t('elements.container.connectedTo', { name: serverName })}
          </span>
        )}
        <Copyright className='justify-end' />
      </div>
    </div>
  );
}

export default makeComponentHookable(Container);
