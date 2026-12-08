import { AppError } from '../core/errors.js';

// Builds the middleware that protects a route, for example router.get('/me', authenticate, ...).
// It receives the function that verifies a token (verifyToken), so this file never imports
// jsonwebtoken or any module internals.
// If the request carries a valid token cookie, it leaves { id, role } in req.user and continues.
// If not, it throws UNAUTHORIZED and the error handler answers 401.
export function createAuthenticate({ verifyToken }) {
  return (req, res, next) => {
    // req.cookies is undefined when cookie-parser did not run, so we use "?.".
    const token = req.cookies?.token;

    if (!token) {
      throw new AppError('UNAUTHORIZED', 'Authentication required');
    }

    // verifyToken throws UNAUTHORIZED by itself when the token is invalid or expired.
    req.user = verifyToken(token);

    next();
  };
}
