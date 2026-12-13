import { afterEach, expect, it, vi } from 'vitest';
import { sendEmail } from './email';

const send = vi.hoisted(() => vi.fn());
vi.mock('./env', () => ({
  getBindings: () => ({ EMAIL_FROM: 'sender@example.org', EMAIL: { send } }),
}));

afterEach(() => { vi.restoreAllMocks(); });

it('logs the provider code without the recipient, error message or payload', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const mail = { to: 'reader@example.org', subject: 'Private', text: 'token', html: '<p>token</p>' };
  for (const code of ['EMAIL_SEND_FAILED', 400]) {
    send.mockRejectedValueOnce({ code, message: mail.to, mail });
    expect(await sendEmail(mail)).toBe(false);
    expect(log).toHaveBeenLastCalledWith('email send failed', code);
  }
  for (const code of [mail.to, mail, undefined]) {
    send.mockRejectedValueOnce({ code, message: mail.text });
    expect(await sendEmail(mail)).toBe(false);
    expect(log).toHaveBeenLastCalledWith('email send failed');
  }
  expect(log).toHaveBeenCalledTimes(5);
});
