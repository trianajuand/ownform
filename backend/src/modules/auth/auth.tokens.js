import jwt from 'jsonwebtoken';
import { AppError } from '../../core/errors.js';

// The only algorithm we sign and accept. It is passed explicitly to sign and verify, so a
// token that claims another algorithm (or none) is rejected.
const ALGORITHM = 'HS256';

// Creates and checks the login tokens. It is the only file that imports "jsonwebtoken":
// the service and the authenticate middleware receive this object and never see the library.
// "secret" is JWT_SECRET. "expiresIn" is how long a token is valid (for example '7d').
// Throws a TypeError if the secret is not a non-empty string.
export function createTokenManager({ secret, expiresIn = '7d' }) {
  if (typeof secret !== 'string' || secret.length === 0) {
    throw new TypeError('JWT secret must be a non-empty string');
  }

  return {
    // Returns a signed token that carries only the id and the role of the user.
    // The payload can be read by anyone who has the token, so nothing sensitive goes in it.
    sign({ id, role }) {
      return jwt.sign({ id, role }, secret, { algorithm: ALGORITHM, expiresIn });
    },

    // Returns { id, role } if the token is valid. Throws UNAUTHORIZED, always with the same
    // message, if it is expired, malformed, empty, signed with another secret or algorithm,
    // or if it does not carry an id and a role.
    verify(token) {
      let payload;

      try {
        payload = jwt.verify(token, secret, { algorithms: [ALGORITHM] });
      } catch {
        throw new AppError('UNAUTHORIZED', 'Invalid or expired token');
      }

      if (!Number.isInteger(payload.id) || typeof payload.role !== 'string') {
        throw new AppError('UNAUTHORIZED', 'Invalid or expired token');
      }

      // payload also has iat and exp, added by the library. Only these two leave this file.
      return { id: payload.id, role: payload.role };
    },
  };
}
