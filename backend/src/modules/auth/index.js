import { createAuthRepository } from './auth.repository.js';
import { createAuthService } from './auth.service.js';
import { createAuthController } from './auth.controller.js';
import { createAuthRouter } from './auth.routes.js';
import { createTokenManager } from './auth.tokens.js';

import { createAuthenticate } from '../../middlewares/authenticate.js';
import { withTransaction } from '../../db/transaction.js';

export function createAuthModule({ pool, characterService, gymService, jwtSecret, authLimiter }) {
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

  // Other modules receive this function from app.js to protect their own routes.
  const authenticate = createAuthenticate({ verifyToken: tokenManager.verify });

  return {
    router: createAuthRouter({ authController, authenticate, authLimiter }),
    authenticate,
  };
}
