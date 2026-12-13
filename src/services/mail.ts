import { getDirection, type Locale } from '@/i18n/config';
import type { OutgoingEmail } from '@/lib/cloudflare/email';
import ar from '../../messages/ar.json';
import en from '../../messages/en.json';
import tr from '../../messages/tr.json';

export const copy = { tr, en, ar };

export interface MailDeps {
  siteUrl: string;
  sendMail: (mail: OutgoingEmail) => Promise<boolean>;
  defer: (task: Promise<unknown>) => void;
  devLog?: (link: string) => void;
}

interface Link {
  href: string;
  label: string;
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function linkEmail(locale: Locale, to: string, subject: string, lines: string[], links: Link[]) {
  const body = lines.map((line) => `<p dir="auto">${escape(line)}</p>`).join('');
  const actions = links.map(({ href, label }) =>
    `<p><a style="color:#9a450a;font-weight:600" href="${escape(href)}">${escape(label)}</a></p>`).join('');
  const mail: OutgoingEmail = {
    to, subject,
    text: [...lines, ...links.map(({ label, href }) => label + '\n' + href)].join('\n\n'),
    html: `<!doctype html><html lang="${locale}" dir="${getDirection(locale)}"><body style="font-family:Arial,sans-serif;color:#2b2118;line-height:1.5;max-inline-size:520px;margin-inline:auto;padding:24px">${body}${actions}</body></html>`,
  };
  return { mail, links };
}

/** Keep even rendering, lookup and binding failures out of the request path. */
export function queueEmail(deps: MailDeps, build: () => Promise<ReturnType<typeof linkEmail> | null>): void {
  const task = Promise.resolve().then(build).then(async (message) => {
    if (!message) return;
    for (const { href } of message.links) deps.devLog?.(href);
    await deps.sendMail(message.mail);
  }).catch(() => console.error('Transactional email failed'));
  try {
    deps.defer(task);
  } catch {
    console.error('Could not schedule email');
  }
}
