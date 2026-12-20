import { z } from 'zod';
import { StateCreator } from 'zustand';
import { announcementSchema } from '@/lib/schemas/announcements.ts';
import { GlobalStore } from '@/stores/global.ts';

export interface AnnouncementsSlice {
  announcements: z.infer<typeof announcementSchema>[];
  setAnnouncements: (announcements: z.infer<typeof announcementSchema>[]) => void;
  dismissedAnnouncementUuids: string[];
  setDismissedAnnouncementUuids: (uuids: string[]) => void;
  markAnnouncementDismissed: (uuid: string) => void;
  unmarkAnnouncementDismissed: (uuid: string) => void;
}

export const createAnnouncementsSlice: StateCreator<GlobalStore, [], [], AnnouncementsSlice> = (
  set,
): AnnouncementsSlice => ({
  announcements: [],
  setAnnouncements: (value) => set((state) => ({ ...state, announcements: value })),
  dismissedAnnouncementUuids: [],
  setDismissedAnnouncementUuids: (uuids) => set((state) => ({ ...state, dismissedAnnouncementUuids: uuids })),
  markAnnouncementDismissed: (uuid) =>
    set((state) => ({
      ...state,
      dismissedAnnouncementUuids: state.dismissedAnnouncementUuids.includes(uuid)
        ? state.dismissedAnnouncementUuids
        : [...state.dismissedAnnouncementUuids, uuid],
    })),
  unmarkAnnouncementDismissed: (uuid) =>
    set((state) => ({
      ...state,
      dismissedAnnouncementUuids: state.dismissedAnnouncementUuids.filter((id) => id !== uuid),
    })),
});
