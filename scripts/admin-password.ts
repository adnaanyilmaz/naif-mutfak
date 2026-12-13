// Creates the site owner or sets their password: `npm run admin:password -- --email you@example.com [--remote --env preview|production]`.
// The password is asked without echo (or read from ADMIN_PASSWORD for automation); only its hash leaves this machine.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { stdin, stdout } from 'node:process';
import { createInterface } from 'node:readline';
import { hashPassword, PASSWORD_MAX, PASSWORD_MIN } from '../src/services/admin/password.ts';

const DB_NAME = 'naif-mutfak-db';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

/** Reads a line without echoing it to the terminal. */
function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: stdin, output: stdout, terminal: true });
    const write = stdout.write.bind(stdout);
    let muted = false;
    stdout.write = ((chunk: string | Uint8Array, ...rest: never[]) => (muted ? true : write(chunk, ...rest))) as typeof stdout.write;
    rl.question(question, (answer) => {
      stdout.write = write;
      write('\n');
      rl.close();
      resolve(answer);
    });
    muted = true;
  });
}

const sql = (s: string) => `'${s.replace(/'/g, "''")}'`;

async function main() {
  const email = arg('email')?.trim().toLowerCase();
  const remote = process.argv.includes('--remote');
  const target = arg('env');
  const validTarget = target === 'preview' || target === 'production';
  if (remote !== validTarget || (!remote && target !== undefined) || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error('Kullanım: npm run admin:password -- --email siz@ornek.com [--remote --env preview|production]');
    process.exit(1);
  }

  let password = process.env.ADMIN_PASSWORD ?? '';
  if (!password) {
    password = await askHidden('Yeni şifre (en az 12 karakter): ');
    if ((await askHidden('Yeni şifre (tekrar): ')) !== password) {
      console.error('Şifreler aynı değil.');
      process.exit(1);
    }
  }
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
    console.error(`Şifre ${PASSWORD_MIN}-${PASSWORD_MAX} karakter olmalı.`);
    process.exit(1);
  }

  const hash = await hashPassword(password);
  const statements = [
    `INSERT INTO admin_users (id, email, role, password_hash) VALUES (${sql(crypto.randomUUID())}, ${sql(email)}, 'owner', ${sql(hash)})
  ON CONFLICT(email) DO UPDATE SET role = 'owner', password_hash = excluded.password_hash, failed_attempts = 0, locked_until = NULL;`,
    // A new password ends every open session of this account.
    `DELETE FROM admin_sessions WHERE user_id = (SELECT id FROM admin_users WHERE email = ${sql(email)});`,
  ];

  const dir = join('.wrangler', 'tmp');
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `admin-password-${Date.now()}.sql`);
  writeFileSync(file, statements.join('\n'));
  try {
    execFileSync('npx', ['wrangler', 'd1', 'execute', ...(remote && target ? ['DB', '--env', target, '--remote'] : [DB_NAME, '--local']), '--file', file], {
      stdio: ['ignore', 'ignore', 'inherit'],
      shell: process.platform === 'win32',
    });
  } finally {
    rmSync(file, { force: true });
  }
  console.log(`${remote ? 'Canlı' : 'Lokal'} veritabanında ${email} site sahibi olarak hazır.`);
}

void main();
