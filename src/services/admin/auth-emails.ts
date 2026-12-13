// Admin emails. The admin panel is Turkish-only (ADMIN_LOCALE), so the copy lives here.

import type { OutgoingEmail } from '@/lib/cloudflare/email';
export type { OutgoingEmail } from '@/lib/cloudflare/email';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function layout(paragraphs: string[], action?: { href: string; label: string }): string {
  const body = paragraphs.map((p) => `<p style="margin:0 0 16px">${p}</p>`).join('');
  const button = action
    ? `<p style="margin:24px 0"><a href="${esc(action.href)}" style="background:#b45309;color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:600">${esc(action.label)}</a></p>`
    : '';
  return `<!doctype html><html lang="tr"><body style="font-family:Arial,sans-serif;color:#2b2118;line-height:1.5;max-width:520px;margin:0 auto;padding:24px">${body}${button}<p style="color:#7a6a5a;font-size:13px">Naif Mutfak yönetim paneli</p></body></html>`;
}

export function codeEmail(to: string, code: string, minutes: number): OutgoingEmail {
  return {
    to,
    subject: `Naif Mutfak giriş kodunuz: ${code}`,
    text: `Yönetim paneline giriş kodunuz: ${code}\n\nKod ${minutes} dakika geçerlidir. Bu girişi siz istemediyseniz bu e-postayı dikkate almayın.`,
    html: layout([
      'Yönetim paneline giriş kodunuz:',
      `<strong style="font-size:28px;letter-spacing:6px">${esc(code)}</strong>`,
      `Kod ${minutes} dakika geçerlidir. Bu girişi siz istemediyseniz bu e-postayı dikkate almayın.`,
    ]),
  };
}

export function resetEmail(to: string, link: string, minutes: number): OutgoingEmail {
  return {
    to,
    subject: 'Naif Mutfak şifre yenileme',
    text: `Yönetim paneli şifrenizi yenilemek için bu bağlantıyı açın (${minutes} dakika geçerli):\n${link}\n\nBu isteği siz yapmadıysanız bu e-postayı dikkate almayın; şifreniz değişmez.`,
    html: layout(
      [`Yönetim paneli şifrenizi yenilemek için aşağıdaki düğmeye tıklayın. Bağlantı ${minutes} dakika geçerlidir.`, 'Bu isteği siz yapmadıysanız bu e-postayı dikkate almayın; şifreniz değişmez.'],
      { href: link, label: 'Şifremi yenile' },
    ),
  };
}

export function inviteEmail(to: string, link: string): OutgoingEmail {
  return {
    to,
    subject: 'Naif Mutfak yönetim paneline eklendiniz',
    text: `Naif Mutfak yönetim paneline yönetici olarak eklendiniz. Giriş için şifre gerekmez: bu sayfada e-postanızı yazın, size bir kod gönderelim.\n${link}`,
    html: layout(['Naif Mutfak yönetim paneline yönetici olarak eklendiniz.', 'Giriş için şifre gerekmez: e-postanızı yazın, size tek kullanımlık bir kod gönderelim.'], {
      href: link,
      label: 'Giriş yap',
    }),
  };
}
