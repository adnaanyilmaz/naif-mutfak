import { getDb } from '@/lib/cloudflare/db';
import { getCleanupBuckets } from '@/lib/cloudflare/r2';
import { createMaintenanceRepo } from '@/repositories/maintenance';
import type { MaintenanceDeps } from './maintenance.service';

// Scheduled events receive bindings directly, outside OpenNext's HTTP request context.
export function maintenanceDeps(env: CloudflareEnv): MaintenanceDeps {
  return { repo: createMaintenanceRepo(getDb(env)), buckets: getCleanupBuckets(env) };
}
