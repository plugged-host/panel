import { z } from 'zod';
import { axiosInstance } from '@/api/axios.ts';
import {
  announcementHistorySchema,
  announcementImageSchema,
  announcementReactionSchema,
  announcementReplySchema,
} from '@/lib/schemas/announcements.ts';
import { parseFromApi } from '@/lib/serialization/api-transform.ts';

export type AnnouncementImage = z.infer<typeof announcementImageSchema>;
export type AnnouncementReaction = z.infer<typeof announcementReactionSchema>;
export type AnnouncementReply = z.infer<typeof announcementReplySchema>;
export type AnnouncementHistoryEntry = z.infer<typeof announcementHistorySchema>;

export async function getAnnouncementHistory(): Promise<AnnouncementHistoryEntry[]> {
  const { data } = await axiosInstance.get('/api/client/account/announcements');
  return data.announcements.map((item: unknown) => parseFromApi(announcementHistorySchema, item));
}

export async function getDismissedAnnouncements(): Promise<string[]> {
  const { data } = await axiosInstance.get('/api/client/account/announcements/dismissed');
  return Array.isArray(data.uuids) ? data.uuids : [];
}

export async function dismissAnnouncement(uuid: string): Promise<void> {
  await axiosInstance.post(`/api/client/account/announcements/${uuid}/dismiss`);
}

export async function undismissAnnouncement(uuid: string): Promise<void> {
  await axiosInstance.delete(`/api/client/account/announcements/${uuid}/dismiss`);
}

export async function toggleAnnouncementReaction(uuid: string, emoji: string): Promise<AnnouncementReaction[]> {
  const { data } = await axiosInstance.post(`/api/client/account/announcements/${uuid}/reactions`, { emoji });
  return data.reactions.map((item: unknown) => parseFromApi(announcementReactionSchema, item));
}

export async function getAnnouncementReplies(uuid: string): Promise<AnnouncementReply[]> {
  const { data } = await axiosInstance.get(`/api/client/account/announcements/${uuid}/replies`);
  return data.replies.map((item: unknown) => parseFromApi(announcementReplySchema, item));
}

export async function createAnnouncementReply(uuid: string, body: string): Promise<AnnouncementReply> {
  const { data } = await axiosInstance.post(`/api/client/account/announcements/${uuid}/replies`, { body });
  return parseFromApi(announcementReplySchema, data.reply);
}

export async function deleteAnnouncementReply(uuid: string, replyUuid: string): Promise<void> {
  await axiosInstance.delete(`/api/client/account/announcements/${uuid}/replies/${replyUuid}`);
}

export async function getAdminAnnouncementImages(uuid: string): Promise<AnnouncementImage[]> {
  const { data } = await axiosInstance.get(`/api/admin/announcements/${uuid}/images`);
  return data.images.map((item: unknown) => parseFromApi(announcementImageSchema, item));
}

export async function uploadAdminAnnouncementImages(uuid: string, files: File[]): Promise<AnnouncementImage[]> {
  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }
  const { data } = await axiosInstance.post(`/api/admin/announcements/${uuid}/images`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.images.map((item: unknown) => parseFromApi(announcementImageSchema, item));
}

export async function deleteAdminAnnouncementImage(uuid: string, imageUuid: string): Promise<void> {
  await axiosInstance.delete(`/api/admin/announcements/${uuid}/images/${imageUuid}`);
}
