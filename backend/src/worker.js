import process from 'node:process';
import { DurableObject } from 'cloudflare:workers';
import { httpServerHandler } from 'cloudflare:node';

const runtimeVariableNames = [
  'MONGODB_URI',
  'SESSION_SECRET',
  'RESEND_API_KEY',
  'CONTACT_EMAIL_FROM',
  'CONTACT_EMAIL_REPLY_TO',
  'CLIENT_ORIGIN',
  'NODE_ENV',
  'COOKIE_SECURE',
  'COOKIE_SAME_SITE',
  'CSRF_ENABLED',
  'STORAGE_PROVIDER',
  'UPLOAD_MAX_BYTES',
  'RATE_LIMIT_WINDOW_MS',
  'RATE_LIMIT_MAX',
  'LOGIN_RATE_LIMIT_MAX',
  'CONTACT_RATE_LIMIT_MAX',
  'APPLY_RATE_LIMIT_MAX',
];

async function createApiHandler(workerEnv) {
  for (const name of runtimeVariableNames) {
    const value = workerEnv[name];
    if (value !== undefined && value !== null) process.env[name] = String(value);
  }

  process.env.VERALYX_RUNTIME = 'cloudflare-worker';

  const [{ createApp }, { connectDB }, { setCloudflareRateLimitBindings }] = await Promise.all([
    import('./app.js'),
    import('./config/db.js'),
    import('./middleware/rateLimits.js'),
  ]);

  setCloudflareRateLimitBindings(workerEnv);

  const connectDatabase = async (_req, _res, next) => {
    try {
      await connectDB();
      next();
    } catch (error) {
      next(error);
    }
  };

  const app = createApp({ apiMiddleware: [connectDatabase] });
  app.listen(3000);
  return httpServerHandler({ port: 3000 });
}

export class VeralyxApi extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.handlerPromise = createApiHandler(env);
  }

  async fetch(request) {
    const handler = await this.handlerPromise;
    return handler.fetch(request);
  }
}

export default {
  async fetch(request, env) {
    const id = env.API_INSTANCE.idFromName('veralyx-api');
    return env.API_INSTANCE.get(id).fetch(request);
  },
};
