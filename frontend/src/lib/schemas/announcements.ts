import { z } from 'zod';

export const announcementType = z.enum(['info', 'success', 'warning', 'error', 'message']);

export const ANNOUNCEMENT_REACTIONS = [
  { key: 'thumbs_up', emoji: '👍' },
  { key: 'heart', emoji: '❤️' },
  { key: 'party', emoji: '🎉' },
  { key: 'rocket', emoji: '🚀' },
  { key: 'eyes', emoji: '👀' },
  { key: 'sad', emoji: '😕' },
] as const;

export const announcementImageSchema = z.looseObject({
  uuid: z.string(),
  url: z.string(),
  filename: z.string(),
  contentType: z.string(),
  size: z.number(),
});

export const announcementReactionSchema = z.looseObject({
  emoji: z.string(),
  count: z.number(),
  reacted: z.boolean(),
});

export const announcementReplySchema = z.looseObject({
  uuid: z.string(),
  username: z.string(),
  isStaff: z.boolean(),
  body: z.string(),
  created: z.string(),
  canDelete: z.boolean(),
});

export const announcementSchema = z.looseObject({
  uuid: z.string(),
  type: announcementType,
  dismissible: z.boolean(),
  dismissibleEnd: z.string().nullable(),
  title: z.string(),
  titleTranslations: z.record(z.string(), z.string()),
  content: z.string(),
  contentTranslations: z.record(z.string(), z.string()),
  images: z.array(announcementImageSchema).default([]),
});

export const announcementHistorySchema = announcementSchema.extend({
  active: z.boolean(),
  dismissed: z.boolean(),
  created: z.string(),
  reactions: z.array(announcementReactionSchema),
  replyCount: z.number(),
});
