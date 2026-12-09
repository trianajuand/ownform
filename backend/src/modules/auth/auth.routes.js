import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { registerSchema, loginSchema } from './auth.schema.js';

// Routes: each one checks the request first (rate limit, validate or authenticate), then hands
// over to the controller. The paths are relative: app.js mounts this router under /api/auth.
// authLimiter is the stricter rate limit for the routes that start a session.
export function createAuthRouter({ authController, authenticate, authLimiter }) {
  const router = Router();

  router.post('/register', authLimiter, validate(registerSchema), authController.register);
  router.post('/login', authLimiter, validate(loginSchema), authController.login);
  router.post('/demo', authLimiter, authController.demo);
  router.get('/me', authenticate, authController.me);
  router.post('/logout', authController.logout);

  return router;
}
