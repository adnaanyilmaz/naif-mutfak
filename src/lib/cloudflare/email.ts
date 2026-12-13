import { getBindings } from './env';

// Cloudflare Email Service via the `send_email` binding. Never throws: callers get false and decide.
export interface OutgoingEmail {
  to: string;
  subject: string;
  text: string;
  html: string;
  headers?: Record<string, string>;
}


export async function sendEmail(mail: OutgoingEmail): Promise<boolean> {
  const env = getBindings();
  if (!env.EMAIL || !env.EMAIL_FROM) return false;
  try {
    await env.EMAIL.send({ ...mail, from: { email: env.EMAIL_FROM, name: 'Naif Mutfak' } });
    return true;
  } catch {
    console.error('email send failed');
    return false;
  }
}
