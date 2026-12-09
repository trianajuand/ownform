import rateLimit from 'express-rate-limit';
import { AppError } from '../core/errors.js';

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

// Runs when a client goes over its limit. Instead of answering by itself, it passes an
// AppError to the central error handler, so the answer has the usual JSON error shape (429).
function tooManyRequests(req, res, next) {
  next(new AppError('TOO_MANY_REQUESTS', 'Too many requests, please try again later'));
}

// Limit for the whole API: at most 300 requests per IP address every 15 minutes.
// The counters live in the memory of the process, so they restart with the server.
export function createGeneralLimiter() {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES_MS,
    limit: 300,
    standardHeaders: true, // sends RateLimit-* headers with the remaining requests
    legacyHeaders: false, // no X-RateLimit-* headers
    handler: tooManyRequests,
  });
}

// Stricter limit for the endpoints that create a session (register, login, demo):
// at most 10 requests per IP address every 15 minutes, shared by those three endpoints.
// It makes guessing passwords much slower.
export function createAuthLimiter() {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES_MS,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler: tooManyRequests,
  });
}
