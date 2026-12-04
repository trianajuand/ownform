import { createAuthRepository } from './auth.repository.js';
import { createAuthService } from './auth.service.js';
import { createAuthController } from './auth.controller.js';
import { createAuthRouter } from './auth.routes.js';
import { createTokenManager } from './auth.tokens.js';

import { withTransaction } from '../../db/transaction.js';

export function createAuthModule({ pool, characterService, gymService, jwtSecret }) {
  const authRepository = createAuthRepository({ pool });
  const tokenManager = createTokenManager({ secret: jwtSecret });

  const runInTransaction = (callback) => withTransaction(pool, callback);
  const authService = createAuthService({
    authRepository,
    characterService,
    gymService,
    runInTransaction,
    tokenManager,
  });
  const authController = createAuthController({ authService });

  return {
    router: createAuthRouter({ authController }),
  };
}
