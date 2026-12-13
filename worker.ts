import openNext from './.open-next/worker.js';
import { maintenanceDeps } from './src/services/maintenance-deps';
import { runDailyMaintenance } from './src/services/maintenance.service';

export * from './.open-next/worker.js';

const worker = {
  fetch: openNext.fetch,
  async scheduled(controller, env) {
    const counts = await runDailyMaintenance(maintenanceDeps(env), new Date(controller.scheduledTime));
    console.log(JSON.stringify(counts));
  },
} satisfies ExportedHandler<CloudflareEnv>;

// Workers module entry points require a default handler.
export { worker as default };
