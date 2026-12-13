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
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
    if (typeof code === 'number' || (typeof code === 'string' && /^[\w.-]{1,80}$/.test(code))) {
      console.error('email send failed', code);
    } else {
      console.error('email send failed');
    }
    return false;
  }
}
