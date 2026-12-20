import { faComment, faTrash } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useEffect, useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  type AnnouncementHistoryEntry,
  type AnnouncementReply,
  createAnnouncementReply,
  deleteAnnouncementReply,
  dismissAnnouncement,
  getAnnouncementHistory,
  getAnnouncementReplies,
  toggleAnnouncementReaction,
  undismissAnnouncement,
} from '@/api/announcements.ts';
import { httpErrorToHuman } from '@/api/axios.ts';
import ActionIcon from '@/elements/buttons/ActionIcon.tsx';
import Button from '@/elements/buttons/Button.tsx';
import AccountContentContainer from '@/elements/containers/AccountContentContainer.tsx';
import Badge from '@/elements/data-display/Badge.tsx';
import Card from '@/elements/data-display/Card.tsx';
import { longMessageMarkdownComponents } from '@/elements/DismissibleAnnouncementAlert.tsx';
import Alert from '@/elements/feedback/Alert.tsx';
import Spinner from '@/elements/feedback/Spinner.tsx';
import TextArea from '@/elements/input/TextArea.tsx';
import Group from '@/elements/layout/Group.tsx';
import Stack from '@/elements/layout/Stack.tsx';
import FormattedTimestamp from '@/elements/time/FormattedTimestamp.tsx';
import { announcementTypeColorMapping, announcementTypeIconMapping, announcementTypeLabelMapping } from '@/lib/enums.ts';
import { ANNOUNCEMENT_REACTIONS } from '@/lib/schemas/announcements.ts';
import { useAuth } from '@/providers/AuthProvider.tsx';
import { useToast } from '@/providers/ToastProvider.tsx';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { useGlobalStore } from '@/stores/global.ts';

function AnnouncementCard({
  entry,
  onUpdate,
}: {
  entry: AnnouncementHistoryEntry;
  onUpdate: (next: AnnouncementHistoryEntry) => void;
}) {
  const { t, language } = useTranslations();
  const { user } = useAuth();
  const { addToast } = useToast();
  const markDismissed = useGlobalStore((state) => state.markAnnouncementDismissed);
  const unmarkDismissed = useGlobalStore((state) => state.unmarkAnnouncementDismissed);

  const [repliesOpen, setRepliesOpen] = useState(
    () => typeof window !== 'undefined' && window.location.hash === `#${entry.uuid}`,
  );
  const [replies, setReplies] = useState<AnnouncementReply[] | null>(null);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const title = entry.titleTranslations[language] ?? entry.title;
  const content = entry.contentTranslations[language] ?? entry.content;

  useEffect(() => {
    if (!repliesOpen || replies !== null) return;
    setLoadingReplies(true);
    getAnnouncementReplies(entry.uuid)
      .then(setReplies)
      .catch((err) => addToast(httpErrorToHuman(err), 'error'))
      .finally(() => setLoadingReplies(false));
  }, [repliesOpen, replies, entry.uuid, addToast]);

  const handleReact = (emoji: string) => {
    toggleAnnouncementReaction(entry.uuid, emoji)
      .then((reactions) => onUpdate({ ...entry, reactions }))
      .catch((err) => addToast(httpErrorToHuman(err), 'error'));
  };

  const handleToggleDismiss = () => {
    if (entry.dismissed) {
      undismissAnnouncement(entry.uuid)
        .then(() => {
          localStorage.removeItem(`announcement_${entry.uuid}`);
          unmarkDismissed(entry.uuid);
          onUpdate({ ...entry, dismissed: false });
        })
        .catch((err) => addToast(httpErrorToHuman(err), 'error'));
    } else {
      dismissAnnouncement(entry.uuid)
        .then(() => {
          localStorage.setItem(`announcement_${entry.uuid}`, entry.dismissibleEnd ?? 'null');
          markDismissed(entry.uuid);
          onUpdate({ ...entry, dismissed: true });
        })
        .catch((err) => addToast(httpErrorToHuman(err), 'error'));
    }
  };

  const handleReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = replyText.trim();
    if (!body || submitting) return;
    setSubmitting(true);
    createAnnouncementReply(entry.uuid, body)
      .then((reply) => {
        setReplies((prev) => [...(prev ?? []), reply]);
        setReplyText('');
        onUpdate({ ...entry, replyCount: entry.replyCount + 1 });
      })
      .catch((err) => addToast(httpErrorToHuman(err), 'error'))
      .finally(() => setSubmitting(false));
  };

  const handleDeleteReply = (replyUuid: string) => {
    deleteAnnouncementReply(entry.uuid, replyUuid)
      .then(() => {
        setReplies((prev) => (prev ?? []).filter((r) => r.uuid !== replyUuid));
        onUpdate({ ...entry, replyCount: Math.max(0, entry.replyCount - 1) });
      })
      .catch((err) => addToast(httpErrorToHuman(err), 'error'));
  };

  return (
    <Card id={entry.uuid} className='flex flex-col gap-4'>
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <div className='min-w-0 flex-1'>
          <Group gap='xs' mb={4}>
            <Badge color={announcementTypeColorMapping[entry.type]} variant='light'>
              <span className='inline-flex items-center gap-1.5'>
                <FontAwesomeIcon icon={announcementTypeIconMapping[entry.type]} />
                {announcementTypeLabelMapping[entry.type]()}
              </span>
            </Badge>
            {!entry.active && (
              <Badge color='gray' variant='light'>
                {t('pages.account.announcements.ended', {})}
              </Badge>
            )}
            <span className='text-xs text-(--mantine-color-dimmed)'>
              <FormattedTimestamp timestamp={entry.created} />
            </span>
          </Group>
          <h2 className='text-lg font-semibold text-(--theme-text) m-0'>{title}</h2>
        </div>

        {entry.active && entry.dismissible && (
          <Button size='xs' variant='default' onClick={handleToggleDismiss}>
            {entry.dismissed
              ? t('pages.account.announcements.showBanner', {})
              : t('elements.container.announcement.dismiss', {})}
          </Button>
        )}
      </div>

      <div className='ph-announcement-md text-sm leading-relaxed text-(--theme-text-nav)'>
        <Markdown remarkPlugins={[remarkGfm]} components={longMessageMarkdownComponents}>
          {content}
        </Markdown>
      </div>

      {entry.images.length > 0 && (
        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'>
          {entry.images.map((image) => (
            <a
              key={image.uuid}
              href={image.url}
              target='_blank'
              rel='noreferrer'
              className='block overflow-hidden rounded-lg border border-(--mantine-color-default-border)'
            >
              <img src={image.url} alt={image.filename} className='w-full h-auto max-h-64 object-cover' />
            </a>
          ))}
        </div>
      )}

      <div className='flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-(--mantine-color-default-border)'>
        <div className='flex flex-wrap items-center gap-1.5'>
          {ANNOUNCEMENT_REACTIONS.map(({ key, emoji }) => {
            const state = entry.reactions.find((r) => r.emoji === key);
            const count = state?.count ?? 0;
            const reacted = state?.reacted ?? false;
            return (
              <Button
                key={key}
                size='xs'
                variant={reacted ? 'light' : 'default'}
                color={reacted ? 'blue' : undefined}
                onClick={() => handleReact(key)}
              >
                <span>{emoji}</span>
                {count > 0 && <span className='ml-1 tabular-nums'>{count}</span>}
              </Button>
            );
          })}
        </div>

        <Button
          size='xs'
          variant='subtle'
          leftSection={<FontAwesomeIcon icon={faComment} />}
          onClick={() => setRepliesOpen((open) => !open)}
        >
          {t('pages.account.announcements.replies', { count: entry.replyCount })}
        </Button>
      </div>

      {repliesOpen && (
        <div className='pt-3 border-t border-(--mantine-color-default-border) flex flex-col gap-3'>
          {loadingReplies ? (
            <Spinner />
          ) : replies && replies.length > 0 ? (
            <Stack gap='xs'>
              {replies.map((reply) => (
                <div
                  key={reply.uuid}
                  className='rounded-lg bg-(--theme-raise-1) p-3 flex items-start justify-between gap-3'
                >
                  <div className='min-w-0 flex-1'>
                    <Group gap='xs' mb={2}>
                      <span className='text-sm font-medium text-(--theme-text)'>{reply.username}</span>
                      {reply.isStaff && (
                        <Badge size='xs' color='blue' variant='light'>
                          {t('pages.account.announcements.staff', {})}
                        </Badge>
                      )}
                      <span className='text-xs text-(--mantine-color-dimmed)'>
                        <FormattedTimestamp timestamp={reply.created} />
                      </span>
                    </Group>
                    <p className='m-0 text-sm text-(--theme-text-nav) whitespace-pre-wrap break-words'>{reply.body}</p>
                  </div>
                  {reply.canDelete && (
                    <ActionIcon
                      color='red'
                      variant='subtle'
                      size='sm'
                      aria-label={t('common.button.delete', {})}
                      onClick={() => handleDeleteReply(reply.uuid)}
                    >
                      <FontAwesomeIcon icon={faTrash} />
                    </ActionIcon>
                  )}
                </div>
              ))}
            </Stack>
          ) : (
            <p className='m-0 text-xs text-(--mantine-color-dimmed)'>{t('pages.account.announcements.noReplies', {})}</p>
          )}

          {!user?.suspended && (
            <form onSubmit={handleReplySubmit} className='flex flex-col gap-2'>
              <TextArea
                placeholder={t('pages.account.announcements.replyPlaceholder', {})}
                value={replyText}
                onChange={(e) => setReplyText(e.currentTarget.value)}
                maxLength={1000}
                rows={2}
              />
              <div className='flex justify-end'>
                <Button type='submit' size='xs' loading={submitting} disabled={!replyText.trim()}>
                  {t('pages.account.announcements.postReply', {})}
                </Button>
              </div>
            </form>
          )}
        </div>
      )}
    </Card>
  );
}

export default function DashboardAnnouncements() {
  const { t } = useTranslations();
  const [entries, setEntries] = useState<AnnouncementHistoryEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAnnouncementHistory()
      .then((list) => {
        setEntries(list);
        if (window.location.hash) {
          const id = window.location.hash.slice(1);
          setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 50);
        }
      })
      .catch((err) => setError(httpErrorToHuman(err)));
  }, []);

  return (
    <AccountContentContainer title={t('pages.account.announcements.title', {})}>
      {error ? (
        <Alert color='red'>{error}</Alert>
      ) : entries === null ? (
        <Spinner.Centered />
      ) : entries.length === 0 ? (
        <Alert color='gray'>{t('pages.account.announcements.empty', {})}</Alert>
      ) : (
        <Stack gap='md'>
          {entries.map((entry) => (
            <AnnouncementCard
              key={entry.uuid}
              entry={entry}
              onUpdate={(next) => setEntries((prev) => (prev ?? []).map((item) => (item.uuid === next.uuid ? next : item)))}
            />
          ))}
        </Stack>
      )}
    </AccountContentContainer>
  );
}
