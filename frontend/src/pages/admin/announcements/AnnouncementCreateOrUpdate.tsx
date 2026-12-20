import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import {
  type AnnouncementImage,
  deleteAdminAnnouncementImage,
  getAdminAnnouncementImages,
  uploadAdminAnnouncementImages,
} from '@/api/announcements.ts';
import { httpErrorToHuman } from '@/api/axios.ts';
import createAnnouncement from '@/api/admin/announcements/createAnnouncement.ts';
import deleteAnnouncement from '@/api/admin/announcements/deleteAnnouncement.ts';
import updateAnnouncement from '@/api/admin/announcements/updateAnnouncement.ts';
import getBackupConfigurations from '@/api/admin/backup-configurations/getBackupConfigurations.ts';
import getLocations from '@/api/admin/locations/getLocations.ts';
import getNodes from '@/api/admin/nodes/getNodes.ts';
import Button from '@/elements/buttons/Button.tsx';
import { AdminCan } from '@/elements/Can.tsx';
import AdminContentContainer from '@/elements/containers/AdminContentContainer.tsx';
import { FormEngine, useFormEngine } from '@/elements/form-engine/index.ts';
import Group from '@/elements/layout/Group.tsx';
import ConfirmationModal from '@/elements/modals/ConfirmationModal.tsx';
import { queryKeys } from '@/lib/queryKeys.ts';
import {
  adminAnnouncementCreateSchema,
  adminAnnouncementSchema,
  adminAnnouncementUpdateSchema,
} from '@/lib/schemas/admin/announcements.ts';
import { useHydrateForm } from '@/plugins/form/useHydrateForm.ts';
import { useResourceForm } from '@/plugins/resource/useResourceForm.ts';
import { useSearchableResource } from '@/plugins/resource/useSearchableResource.ts';
import { useGroupedEggOptions } from '@/plugins/useGroupedEggOptions.ts';
import { useAdminCan } from '@/plugins/usePermissions.ts';
import { useTranslations } from '@/providers/TranslationProvider.tsx';
import { useToast } from '@/providers/ToastProvider.tsx';
import { useGlobalStore } from '@/stores/global.ts';
import {
  announcementEmptyFormValues,
  announcementToFormValues,
  useAnnouncementFormFields,
} from './announcementFormValues.tsx';
import AnnouncementDuplicateModal from './modals/AnnouncementDuplicateModal.tsx';

type AnnouncementFormValues = z.infer<typeof adminAnnouncementUpdateSchema>;

export default function AnnouncementCreateOrUpdate({
  contextAnnouncement,
}: {
  contextAnnouncement?: z.infer<typeof adminAnnouncementSchema>;
}) {
  const languages = useGlobalStore((state) => state.languages);
  const { t, tReact } = useTranslations();
  const { addToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<AnnouncementImage[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);

  useEffect(() => {
    if (!contextAnnouncement) return;
    getAdminAnnouncementImages(contextAnnouncement.uuid)
      .then(setImages)
      .catch((err) => addToast(httpErrorToHuman(err), 'error'));
  }, [contextAnnouncement?.uuid, addToast]);

  const handleUploadImages = (files: FileList | null) => {
    if (!contextAnnouncement || !files || files.length === 0) return;
    setUploadingImages(true);
    uploadAdminAnnouncementImages(contextAnnouncement.uuid, Array.from(files))
      .then((uploaded) => setImages((prev) => [...prev, ...uploaded]))
      .catch((err) => addToast(httpErrorToHuman(err), 'error'))
      .finally(() => {
        setUploadingImages(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      });
  };

  const handleDeleteImage = (imageUuid: string) => {
    if (!contextAnnouncement) return;
    deleteAdminAnnouncementImage(contextAnnouncement.uuid, imageUuid)
      .then(() => setImages((prev) => prev.filter((img) => img.uuid !== imageUuid)))
      .catch((err) => addToast(httpErrorToHuman(err), 'error'));
  };

  const canReadLocations = useAdminCan('locations.read');
  const canReadNodes = useAdminCan('nodes.read');
  const canReadBackupConfigurations = useAdminCan('backup-configurations.read');

  const [openModal, setOpenModal] = useState<'delete' | 'duplicate' | null>(null);

  const form = useFormEngine<AnnouncementFormValues>('admin.announcements.createOrUpdate', {
    schema: contextAnnouncement ? adminAnnouncementUpdateSchema : adminAnnouncementCreateSchema,
    initialValues: announcementEmptyFormValues,
  });

  const { loading, doCreateOrUpdate, doDelete } = useResourceForm<
    AnnouncementFormValues,
    z.infer<typeof adminAnnouncementSchema>
  >({
    form,
    createFn: () => createAnnouncement(form.getTransformedValues()),
    updateFn: contextAnnouncement
      ? () => updateAnnouncement(contextAnnouncement.uuid, form.getTransformedValues())
      : undefined,
    deleteFn: contextAnnouncement ? () => deleteAnnouncement(contextAnnouncement.uuid) : undefined,
    doUpdate: !!contextAnnouncement,
    basePath: '/admin/announcements',
    resourceName: t('pages.admin.announcements.resourceName', {}),
  });

  useHydrateForm(form, contextAnnouncement, announcementToFormValues, {
    key: (announcement) => announcement.uuid,
  });

  const { eggOptions, loading: eggsLoading } = useGroupedEggOptions();

  const locations = useSearchableResource({
    queryKey: queryKeys.admin.locations.all(),
    fetcher: (search) => getLocations(1, search),
    canRequest: canReadLocations,
  });

  const nodes = useSearchableResource({
    queryKey: queryKeys.admin.nodes.all(),
    fetcher: (search) => getNodes(1, search),
    canRequest: canReadNodes,
  });

  const backupConfigurations = useSearchableResource({
    queryKey: queryKeys.admin.backupConfigurations.all(),
    fetcher: (search) => getBackupConfigurations(1, search),
    canRequest: canReadBackupConfigurations,
  });

  const fields = useAnnouncementFormFields({
    languages,
    canReadLocations,
    canReadNodes,
    canReadBackupConfigurations,
    locations,
    nodes,
    backupConfigurations,
    eggOptions,
    eggsLoading,
  });

  return (
    <AdminContentContainer
      title={t(
        contextAnnouncement
          ? 'pages.admin.announcements.tabs.general.page.titleUpdate'
          : 'pages.admin.announcements.tabs.general.page.titleCreate',
        {},
      )}
      fullscreen={!!contextAnnouncement}
      titleOrder={2}
    >
      <ConfirmationModal
        opened={openModal === 'delete'}
        onClose={() => setOpenModal(null)}
        title={t('pages.admin.announcements.tabs.general.page.modal.delete.title', {})}
        confirm={t('common.button.delete', {})}
        onConfirmed={doDelete}
      >
        {tReact('pages.admin.announcements.tabs.general.page.modal.delete.content', { title: form.getValues().title })}
      </ConfirmationModal>

      {contextAnnouncement && (
        <AnnouncementDuplicateModal
          announcement={contextAnnouncement}
          opened={openModal === 'duplicate'}
          onClose={() => setOpenModal(null)}
        />
      )}

      <form onSubmit={form.onSubmit(() => doCreateOrUpdate(false, queryKeys.admin.announcements.all()))}>
        <FormEngine form={form} fields={fields} />

        <Group mt='md'>
          <AdminCan action={contextAnnouncement ? 'announcements.update' : 'announcements.create'} cantSave>
            <Button type='submit' disabled={!form.isValid()} loading={loading}>
              {t('common.button.save', {})}
            </Button>
            {!contextAnnouncement && (
              <Button onClick={() => doCreateOrUpdate(true)} disabled={!form.isValid()} loading={loading}>
                {t('common.button.saveAndStay', {})}
              </Button>
            )}
          </AdminCan>
          {contextAnnouncement && (
            <AdminCan action='announcements.create'>
              <Button variant='default' onClick={() => setOpenModal('duplicate')} loading={loading}>
                {t('common.button.duplicate', {})}
              </Button>
            </AdminCan>
          )}
          {contextAnnouncement && (
            <AdminCan action='announcements.delete' cantDelete>
              <Button color='red' onClick={() => setOpenModal('delete')} loading={loading}>
                {t('common.button.delete', {})}
              </Button>
            </AdminCan>
          )}
        </Group>
      </form>

      {contextAnnouncement && (
        <div className='mt-8 pt-6 border-t border-(--mantine-color-default-border) flex flex-col gap-3'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div>
              <h3 className='text-base font-semibold text-(--theme-text) m-0'>Images</h3>
              <p className='text-xs text-(--mantine-color-dimmed) m-0'>
                Up to 6 PNG, JPEG, GIF, or WebP images (max 8 MB each).
              </p>
            </div>
            <AdminCan action='announcements.update'>
              <input
                ref={fileInputRef}
                type='file'
                accept='image/png,image/jpeg,image/gif,image/webp'
                multiple
                hidden
                onChange={(e) => handleUploadImages(e.currentTarget.files)}
              />
              <Button
                variant='default'
                size='xs'
                loading={uploadingImages}
                disabled={images.length >= 6}
                onClick={() => fileInputRef.current?.click()}
              >
                Upload image
              </Button>
            </AdminCan>
          </div>
          {images.length > 0 && (
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'>
              {images.map((img) => (
                <div
                  key={img.uuid}
                  className='rounded-lg border border-(--mantine-color-default-border) overflow-hidden bg-(--theme-raise-1) flex flex-col'
                >
                  <a href={img.url} target='_blank' rel='noreferrer'>
                    <img src={img.url} alt={img.filename} className='w-full h-36 object-cover' />
                  </a>
                  <div className='px-2.5 py-2 flex items-center justify-between gap-2'>
                    <span className='text-xs truncate text-(--theme-text-nav)'>{img.filename}</span>
                    <AdminCan action='announcements.update'>
                      <Button size='xs' color='red' variant='subtle' onClick={() => handleDeleteImage(img.uuid)}>
                        {t('common.button.delete', {})}
                      </Button>
                    </AdminCan>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AdminContentContainer>
  );
}
