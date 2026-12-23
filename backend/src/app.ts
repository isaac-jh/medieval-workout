import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import Fastify from 'fastify';
import { z } from 'zod';
import { HttpError } from './auth.ts';
import { accountRoutes, publicAccountRoutes } from './routes/account.ts';
import { bodyRoutes } from './routes/body.ts';
import { trainingRoutes } from './routes/training.ts';
import { CardioInputError } from './services/cardio.ts';

export async function buildApp() {
  // Only the frontend's nginx can reach this server, and it overwrites X-Forwarded-For.
  const app = Fastify({ trustProxy: true, bodyLimit: 2 * 1024 * 1024, logger: { level: 'warn' } });
  await app.register(cookie);
  await app.register(rateLimit, {
    max: 300, timeWindow: '1 minute',
    errorResponseBuilder: () => new HttpError(429, '요청이 너무 많아요. 잠시 후 다시 시도해주세요.'),
  });

  app.setErrorHandler((err: Error & { statusCode?: number }, req, reply) => {
    if (err instanceof z.ZodError) {
      const message = err.issues[0]?.message ?? '';
      return reply.code(400).send({ error: /[가-힣]/.test(message) ? message : '입력값을 확인해주세요.' });
    }
    if (err instanceof CardioInputError) return reply.code(400).send({ error: err.message });
    if (err instanceof HttpError) return reply.code(err.statusCode).send({ error: err.message });
    if (err.statusCode && err.statusCode < 500) return reply.code(err.statusCode).send({ error: '잘못된 요청이에요.' });
    req.log.error(err);
    return reply.code(500).send({ error: '서버 오류가 발생했어요.' });
  });

  app.get('/api/health', async () => ({ ok: true }));
  for (const routes of [publicAccountRoutes, accountRoutes, trainingRoutes, bodyRoutes]) {
    await app.register(routes, { prefix: '/api' });
  }
  return app;
}
