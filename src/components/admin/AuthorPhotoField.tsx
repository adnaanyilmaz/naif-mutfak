'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { AUTHOR_ENTITY_ID } from '@/validators/admin/upload';
import { UploadButton } from './UploadButton';

/** The upload finalize step stores the key itself; this only refreshes the preview. */
export function AuthorPhotoField({ initialUrl }: { initialUrl: string | null }) {
  const t = useTranslations('Admin');
  const [url, setUrl] = useState(initialUrl);
  return (
    <div className="flex items-center gap-4">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- admin preview
        <img src={url} alt="" className="size-20 rounded-full object-cover" />
      ) : (
        <span aria-hidden className="size-20 rounded-full border border-dashed border-hairline bg-linen" />
      )}
      <UploadButton
        kind="author_photo"
        entityId={AUTHOR_ENTITY_ID}
        accept="image/jpeg,image/png,image/webp"
        label={url ? t('common.replace') : t('common.upload')}
        onUploaded={(_key, publicUrl) => setUrl(publicUrl)}
      />
    </div>
  );
}
