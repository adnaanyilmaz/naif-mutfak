'use server';

import { newsletterLinkDeps } from '@/services/container';
import { applyNewsletterLink } from '@/services/newsletter/links.service';

export async function submitNewsletter(input: unknown) {
  return applyNewsletterLink(newsletterLinkDeps(), input);
}
