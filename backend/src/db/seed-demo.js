// Command line entry point: "npm run seed:demo" creates the read-only demo user in the
// database named in DATABASE_URL. It is safe to run more than once: if a demo user already
// exists, it does nothing.
// A seed is not a migration: it inserts data, not tables, and it may write to several
// tables because it is not a module (005).
import { createPool } from './connection.js';
import { withTransaction } from './transaction.js';

const DEMO_NAME = 'Demo';
const DEMO_EMAIL = 'demo@ownform.local';

// "!" is not a valid bcrypt hash, so bcrypt.compare never matches it: nobody can log in to the
// demo account with a password. The demo session only starts through POST /api/auth/demo.
const LOCKED_PASSWORD_HASH = '!';

const pool = createPool(process.env.DATABASE_URL);

try {
  const created = await withTransaction(pool, async (client) => {
    const existing = await client.query("SELECT id FROM users WHERE role = 'demo' LIMIT 1");

    if (existing.rows.length > 0) {
      return false;
    }

    const { rows } = await client.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'demo')
       RETURNING id`,
      [DEMO_NAME, DEMO_EMAIL, LOCKED_PASSWORD_HASH],
    );
    const userId = rows[0].id;

    // Same rows that registration creates, so the gym features work for this user too.
    await client.query("INSERT INTO stats (user_id, module) VALUES ($1, 'gym')", [userId]);
    await client.query(
      "INSERT INTO gym_profiles (user_id, training_focus) VALUES ($1, 'strength')",
      [userId],
    );

    return true;
  });

  console.log(created ? 'Demo user created.' : 'Demo user already exists. Nothing to do.');
} finally {
  await pool.end();
}
