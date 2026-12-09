import { AppError } from '../core/errors.js';

// Blocks the demo account (role "demo") from routes that change data.
// It must run AFTER authenticate, because it reads req.user.role. A write route looks like:
//   router.post('/', authenticate, requireNotDemo, validate(schema), controller.create)
export function requireNotDemo(req, res, next) {
  // If authenticate did not run, there is no user. We refuse instead of letting the
  // request through, so a wrong order can never open a write route to the demo account.
  if (!req.user) {
    throw new AppError('UNAUTHORIZED', 'Authentication required');
  }

  if (req.user.role === 'demo') {
    throw new AppError('FORBIDDEN', 'The demo account is read-only');
  }

  next();
}
