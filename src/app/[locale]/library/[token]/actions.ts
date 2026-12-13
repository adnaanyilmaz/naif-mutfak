'use server';

import { libraryMailDeps } from '@/services/container';
import { requestLibraryLink } from '@/services/payments/library.service';
import { downloadTokenParamSchema } from '@/validators/api';

export async function recoverLibrary(value: unknown) {
  const token = downloadTokenParamSchema.safeParse(value);
  if (token.success) requestLibraryLink(libraryMailDeps(), token.data);
  return true;
}
