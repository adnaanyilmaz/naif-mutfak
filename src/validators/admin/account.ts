// Admin sign-in, codes, password reset and admin management (no Cloudflare Access).
import { z } from 'zod';
import { PASSWORD_MAX, PASSWORD_MIN } from '@/services/admin/password';

export const ADMIN_ROLES = ['owner', 'admin'] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
/** Only an in-app path: never an absolute or protocol-relative URL (open redirect). */
const nextPath = z
  .string()
  .regex(/^\/admin(?:\/[^\s?#]*)?(?:\?[^\s#]*)?$/)
  .catch('/admin')
  .default('/admin');

export const passwordLoginSchema = z.object({ email, password: z.string().min(1).max(PASSWORD_MAX), next: nextPath });
export const codeRequestSchema = z.object({ email, next: nextPath });
export const codeVerifySchema = z.object({ email, code: z.string().trim().regex(/^\d{6}$/), next: nextPath });
export const resetRequestSchema = z.object({ email });

const newPassword = z.string().min(PASSWORD_MIN).max(PASSWORD_MAX);
export const resetPasswordSchema = z
  .object({ token: z.string().regex(/^[A-Za-z0-9_-]{20,100}$/), password: newPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'mismatch' });
export const changePasswordSchema = z
  .object({ current: z.string().max(PASSWORD_MAX), password: newPassword, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'mismatch' });

export const addAdminSchema = z.object({ email });
export const removeAdminSchema = z.object({ id: z.guid() });
export const nextPathSchema = nextPath;
