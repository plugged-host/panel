import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Text } from '@mantine/core';
import { useState } from 'react';
import Markdown, { type Components } from 'react-markdown';
import { useNavigate } from 'react-router';
import remarkGfm from 'remark-gfm';
import { z } from 'zod';
import { dismissAnnouncement } from '@/api/announcements.ts';
import Button from '@/elements/buttons/Button.tsx';
import CloseButton from '@/elements/buttons/CloseButton.tsx';
import Alert from '@/elements/feedback/Alert.tsx';
import Group from '@/elements/layout/Group.tsx';
import { Modal, ModalFooter } from '@/elements/modals/Modal.tsx';
import { announcementTypeColorMapping, announcementTypeIconMapping } from '@/lib/enums.ts';
import { announcementSchema } from '@/lib/schemas/announcements.ts';
import { useAuth } from '@/providers/AuthProvider.tsx';
import { markdownComponents, useTranslations } from '@/providers/TranslationProvider.tsx';
import { useGlobalStore } from '@/stores/global.ts';

type Announcement = z.infer<typeof announcementSchema>;

export const longMessageMarkdownComponents: Components = {
  ...markdownComponents,
  p: ({ children }) => (
    <Text component='p' inherit>
      {children}
    </Text>
  ),
};

function storageKey(uuid: string) {
  return `announcement_${uuid}`;
}

function isDismissible(announcement: Announcement): boolean {
  return announcement.dismissible || announcement.type === 'message';
}

function checkDismissedLocal(announcement: Announcement): boolean {
  if (!isDismissible(announcement)) return false;

  const stored = localStorage.getItem(storageKey(announcement.uuid));
  if (stored === null) return false;

  if (announcement.dismissibleEnd === null) {
    if (stored === 'null') return true;
    localStorage.removeItem(storageKey(announcement.uuid));
    return false;
  }

  const end = new Date(announcement.dismissibleEnd);
  if (end <= new Date()) {
    localStorage.removeItem(storageKey(announcement.uuid));
    return false;
  }

  if (stored !== announcement.dismissibleEnd) {
    localStorage.removeItem(storageKey(announcement.uuid));
    return false;
  }

  return true;
}

function canShowDismissButton(announcement: Announcement): boolean {
  if (!isDismissible(announcement)) return false;
  if (announcement.dismissibleEnd === null) return true;
  return new Date(announcement.dismissibleEnd) > new Date();
}

function previewText(markdown: string): string {
  const firstLine = markdown
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0);
  if (!firstLine) return '';

  return firstLine
    .replace(/^#{1,6}\s+/, '')
    .replace(/^[-*+]\s+/, '')
    .replace(/^\d+\.\s+/, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`~>]/g, '')
    .trim();
}

export default function DismissibleAnnouncementAlert({ announcement }: { announcement: Announcement }) {
  const { t, language } = useTranslations();
  const { user } = useAuth();
  const navigate = useNavigate();
  const dismissedRemote = useGlobalStore((state) => state.dismissedAnnouncementUuids.includes(announcement.uuid));
  const markAnnouncementDismissed = useGlobalStore((state) => state.markAnnouncementDismissed);
  const [dismissedLocal, setDismissedLocal] = useState(() => checkDismissedLocal(announcement));
  const [opened, setOpened] = useState(false);

  if (dismissedLocal || (isDismissible(announcement) && dismissedRemote)) return null;

  const title = announcement.titleTranslations[language] ?? announcement.title;
  const content = announcement.contentTranslations[language] ?? announcement.content;
  const canDismiss = canShowDismissButton(announcement);

  const handleDismiss = () => {
    const value = announcement.dismissibleEnd === null ? 'null' : announcement.dismissibleEnd;
    localStorage.setItem(storageKey(announcement.uuid), value);
    markAnnouncementDismissed(announcement.uuid);
    if (user) {
      dismissAnnouncement(announcement.uuid).catch(() => {});
    }
    setOpened(false);
    setDismissedLocal(true);
  };

  if (announcement.type === 'message') {
    const preview = previewText(content);

    return (
      <div className='theme-main theme-main-banner'>
        <Alert
          icon={<FontAwesomeIcon icon={announcementTypeIconMapping.message} />}
          color={announcementTypeColorMapping.message}
          py='sm'
        >
          <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4'>
            <button
              type='button'
              onClick={() => setOpened(true)}
              className='flex-1 min-w-0 text-left cursor-pointer bg-transparent border-0 p-0 text-inherit'
            >
              <div className='text-sm font-semibold text-(--theme-text) truncate'>{title}</div>
              {preview && <div className='text-xs text-(--theme-text-nav) truncate mt-0.5'>{preview}</div>}
            </button>
            <div className='flex items-center gap-2 shrink-0'>
              <Button size='xs' variant='light' onClick={() => setOpened(true)}>
                {t('elements.container.announcement.readMore', {})}
              </Button>
              {canDismiss && (
                <CloseButton
                  size='sm'
                  aria-label={t('elements.container.announcement.dismiss', {})}
                  onClick={handleDismiss}
                />
              )}
            </div>
          </div>
        </Alert>

        <Modal
          opened={opened}
          onClose={() => setOpened(false)}
          size='lg'
          title={
            <Group gap='xs' wrap='nowrap'>
              <FontAwesomeIcon icon={announcementTypeIconMapping.message} className='text-(--mantine-color-blue-4)' />
              <span>{title}</span>
            </Group>
          }
        >
          <div className='max-h-[65vh] overflow-y-auto pr-1 flex flex-col gap-4'>
            <div className='ph-announcement-md text-sm leading-relaxed text-(--theme-text-nav)'>
              <Markdown remarkPlugins={[remarkGfm]} components={longMessageMarkdownComponents}>
                {content}
              </Markdown>
            </div>
            {announcement.images.length > 0 && (
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                {announcement.images.map((image) => (
                  <a
                    key={image.uuid}
                    href={image.url}
                    target='_blank'
                    rel='noreferrer'
                    className='block overflow-hidden rounded-lg border border-(--mantine-color-default-border)'
                  >
                    <img src={image.url} alt={image.filename} className='w-full h-auto max-h-72 object-cover' />
                  </a>
                ))}
              </div>
            )}
          </div>

          <ModalFooter>
            <Button
              variant='subtle'
              mr='auto'
              onClick={() => {
                setOpened(false);
                navigate(`/account/announcements#${announcement.uuid}`);
              }}
            >
              {t('elements.container.announcement.viewThread', {})}
            </Button>
            <Button variant='default' onClick={() => setOpened(false)}>
              {t('common.button.close', {})}
            </Button>
            {canDismiss && <Button onClick={handleDismiss}>{t('elements.container.announcement.dismiss', {})}</Button>}
          </ModalFooter>
        </Modal>
      </div>
    );
  }

  // plugged.host: in the page column, over the page's header
  return (
    <div className='theme-main theme-main-banner'>
      <Alert
        icon={<FontAwesomeIcon icon={announcementTypeIconMapping[announcement.type]} />}
        title={title}
        color={announcementTypeColorMapping[announcement.type]}
        withCloseButton={canDismiss}
        onClose={handleDismiss}
      >
        <div className='flex flex-col gap-2'>
          <div>{content.md()}</div>
          {announcement.images.length > 0 && (
            <div className='flex flex-wrap gap-2 mt-1'>
              {announcement.images.map((image) => (
                <a
                  key={image.uuid}
                  href={image.url}
                  target='_blank'
                  rel='noreferrer'
                  className='block overflow-hidden rounded-md border border-(--mantine-color-default-border)'
                >
                  <img src={image.url} alt={image.filename} className='max-h-36 w-auto object-cover' />
                </a>
              ))}
            </div>
          )}
        </div>
      </Alert>
    </div>
  );
}
