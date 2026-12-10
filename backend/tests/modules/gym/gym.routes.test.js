import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../../../src/app.js';
import { createTokenManager } from '../../../src/modules/auth/auth.tokens.js';

const jwtSecret = 'test-secret-for-gym-tests';
const tokenManager = createTokenManager({ secret: jwtSecret });

// Cookies with a valid token, one for a normal user and one for the demo account.
const userCookie = `token=${tokenManager.sign({ id: 1, role: 'user' })}`;
const demoCookie = `token=${tokenManager.sign({ id: 2, role: 'demo' })}`;

// Fake pool: every query answers with this list, so these tests need no Docker.
const exercises = [{ id: 1, name: 'Bench Press', muscleGroup: 'chest' }];
const pool = { query: async () => ({ rows: exercises }) };

describe('GET /api/gym/exercises', () => {
  it('answers 401 without the token cookie', async () => {
    const app = createApp({ pool, jwtSecret });

    const response = await request(app).get('/api/gym/exercises');

    assert.equal(response.status, 401);
    assert.equal(response.body.error.code, 'UNAUTHORIZED');
  });

  it('answers 200 with the list of exercises', async () => {
    const app = createApp({ pool, jwtSecret });

    const response = await request(app).get('/api/gym/exercises').set('Cookie', userCookie);

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, { exercises });
  });

  it('answers 200 for the demo account too, because reading is allowed', async () => {
    const app = createApp({ pool, jwtSecret });

    const response = await request(app).get('/api/gym/exercises').set('Cookie', demoCookie);

    assert.equal(response.status, 200);
  });
});
