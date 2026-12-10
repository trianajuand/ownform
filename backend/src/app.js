import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

import { createHealthModule } from './modules/health/index.js';
import { createAuthModule } from './modules/auth/index.js';
import { createCharacterModule } from './modules/character/index.js';
import { createGymModule } from './modules/gym/index.js';

import { notFound } from './middlewares/not-found.js';
import { errorHandler } from './middlewares/error-handler.js';
import { createGeneralLimiter, createAuthLimiter } from './middlewares/rate-limit.js';

// Builds the Express application and returns it.
// It does NOT start a server: server.js does that.
export function createApp({ pool, jwtSecret }) {
  const app = express();

  // Adds security headers to every response. It goes first, so even the responses of the
  // middlewares below (for example the 400 of a malformed JSON body) carry them.
  app.use(helmet());

  // Rate limit for the whole API. It goes before the body parsing, so a client that is over
  // its limit is refused without the server reading its body.
  app.use(createGeneralLimiter());

  // Turns a JSON request body into a JavaScript object in req.body.
  app.use(express.json());

  // Reads the Cookie header and fills req.cookies (the authenticate middleware needs it).
  // It goes before the routers, because middlewares run in the order they are registered.
  app.use(cookieParser());

  // Create modules
  const health = createHealthModule({ pool });
  const character = createCharacterModule({ pool });
  const gym = createGymModule({ pool });

  // Auth receives the services it needs from other modules, and the stricter rate limit
  // for the routes that start a session (register, login and demo).
  const auth = createAuthModule({
    pool,
    characterService: character.service,
    gymService: gym.service,
    jwtSecret,
    authLimiter: createAuthLimiter(),
  });

  // Mount routes
  app.use('/api/health', health.router);
  app.use('/api/auth', auth.router);
  app.use('/api/gym', gym.createRouter({ authenticate: auth.authenticate }));

  // Order matters: these two go last, after every route.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
