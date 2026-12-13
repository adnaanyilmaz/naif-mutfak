import { workerVars } from './src/validators/deployment';
import openNext from './.open-next/worker.js';
import { maintenanceDeps } from './src/services/maintenance-deps';
import { runDailyMaintenance } from './src/services/maintenance.service';

export * from './.open-next/worker.js';

const worker = {
  fetch(request, env, ctx) {
    if (!workerVars.safeParse(env).success) return new Response('Invalid Worker configuration', { status: 503 });
    return openNext.fetch(request, env, ctx);
  },
  async scheduled(controller, env) {
    if (!workerVars.safeParse(env).success) throw new Error('Invalid Worker configuration');
    const counts = await runDailyMaintenance(maintenanceDeps(env), new Date(controller.scheduledTime));
    console.log(JSON.stringify(counts));
  },
} satisfies ExportedHandler<CloudflareEnv>;

// Workers module entry points require a default handler.
export { worker as default };
