import { buildApp } from './app.ts';
import { migrate, pool } from './db.ts';
import { resumePlans } from './services/plans.ts';

await migrate();
const app = await buildApp();
await app.listen({ host: '0.0.0.0', port: Number(process.env.PORT ?? 3000) });
await resumePlans();

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close().then(() => pool.end()).then(() => process.exit(0)));
}
