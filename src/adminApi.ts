import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { verifyInitData } from './auth/initData.js';
import { config } from './config.js';
import { isAdmin, setVerified } from './services/admins.js';
import { flaggedStudents, pendingVerification } from './services/flags.js';
import { members, summary } from './services/adminDashboard.js';

const Query = z.object({
  source: z.enum(['all', 'qr', 'link']).default('all'),
  batch: z.coerce.number().int().min(1900).max(2100).optional(),
  q: z.string().max(60).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
  offset: z.coerce.number().int().min(0).default(0),
});

/**
 * Admin dashboard API. Same Telegram-signed login as the app, but the person only has to be an ADMIN
 * (owner in .env or added in the bot). They do not need to be a student.
 */
export async function registerAdminApi(app: FastifyInstance) {
  await app.register(
    async (api) => {
      api.addHook('preHandler', async (req, reply) => {
        const header = req.headers.authorization ?? '';
        if (!header.startsWith('tma ')) return reply.code(401).send({ error: 'unauthorized' });
        const user = verifyInitData(header.slice(4), config.BOT_TOKEN);
        if (!user) return reply.code(401).send({ error: 'unauthorized' });
        if (!(await isAdmin(user.id))) return reply.code(403).send({ error: 'not_admin' });
      });

      api.get('/summary', async () => summary());

      api.get('/review', async () => ({ flags: await flaggedStudents(), pending: await pendingVerification() }));

      api.post('/verify/:telegramId', async (req, reply) => {
        const id = Number((req.params as { telegramId: string }).telegramId);
        if (!Number.isSafeInteger(id)) return reply.code(400).send({ error: 'bad_request' });
        const r = await setVerified(id, true);
        return r ? { ok: true, ...r } : reply.code(404).send({ error: 'not_found' });
      });

      api.get('/members', async (req, reply) => {
        const p = Query.safeParse(req.query);
        if (!p.success) return reply.code(400).send({ error: 'bad_request' });
        const { source, ...rest } = p.data;
        return members({ ...rest, source: source === 'all' ? undefined : source });
      });
    },
    { prefix: '/api/admin' },
  );
}
