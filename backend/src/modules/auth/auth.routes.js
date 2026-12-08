import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { registerSchema, loginSchema } from './auth.schema.js';

// Routes: each one checks the request first (validate or authenticate), then hands over to the
// controller. The paths are relative: app.js mounts this router under /api/auth.
export function createAuthRouter({ authController, authenticate }) {
  const router = Router();

  router.post('/register', validate(registerSchema), authController.register);
  router.post('/login', validate(loginSchema), authController.login);
  router.get('/me', authenticate, authController.me);
  router.post('/logout', authController.logout);

  return router;
}
