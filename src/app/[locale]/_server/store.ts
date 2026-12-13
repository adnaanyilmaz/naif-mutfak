import { cache } from 'react';
import { contentDeps, storeSettingsDeps } from '@/services/container';
import { isEbookStoreOpen } from '@/services/settings/store.service';

/** Memoized per request: header, footer and pages share one D1 read. */
export const loadEbookStoreOpen = cache(() => isEbookStoreOpen(storeSettingsDeps()));

export const publicContentDeps = cache(() => ({ ...contentDeps(), ebooksEnabled: loadEbookStoreOpen }));
