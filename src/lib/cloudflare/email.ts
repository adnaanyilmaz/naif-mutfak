// Cloudflare Email Service via the `send_email` binding. Never throws: callers get false and decide.
import type { OutgoingEmail } from '@/services/admin/auth-emails';
import { getBindings } from './env';

export async function sendEmail(mail: OutgoingEmail): Promise<boolean> {
  const env = getBindings();
  if (!env.EMAIL || !env.EMAIL_FROM) return false;
  try {
    await env.EMAIL.send({ to: mail.to, from: { email: env.EMAIL_FROM, name: 'Naif Mutfak' }, subject: mail.subject, text: mail.text, html: mail.html });
    return true;
  } catch (err) {
    // Error code only: never the recipient address (no PII in logs).
    const code = typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : 'unknown';
    console.error(`email send failed: ${code}`);
    return false;
  }
}
