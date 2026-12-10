// Command line entry point: "npm run seed:exercises" loads the exercise catalog into the
// database named in DATABASE_URL. It is safe to run more than once: an exercise that already
// exists (same name, ignoring upper and lower case) is skipped.
// A seed is not a migration: it inserts data, not tables.
import { createPool } from './connection.js';
import { withTransaction } from './transaction.js';

// Each pair is [name, muscle group]. Bodyweight exercises (Push-up, Pull-up, Dip...) are
// logged later with weight 0.
const EXERCISES = [
  ['Bench Press', 'chest'],
  ['Incline Bench Press', 'chest'],
  ['Dumbbell Bench Press', 'chest'],
  ['Chest Fly', 'chest'],
  ['Push-up', 'chest'],
  ['Deadlift', 'back'],
  ['Barbell Row', 'back'],
  ['Pull-up', 'back'],
  ['Chin-up', 'back'],
  ['Lat Pulldown', 'back'],
  ['Seated Cable Row', 'back'],
  ['Back Squat', 'legs'],
  ['Front Squat', 'legs'],
  ['Leg Press', 'legs'],
  ['Romanian Deadlift', 'legs'],
  ['Lunge', 'legs'],
  ['Leg Curl', 'legs'],
  ['Leg Extension', 'legs'],
  ['Calf Raise', 'legs'],
  ['Overhead Press', 'shoulders'],
  ['Lateral Raise', 'shoulders'],
  ['Face Pull', 'shoulders'],
  ['Rear Delt Fly', 'shoulders'],
  ['Barbell Curl', 'biceps'],
  ['Dumbbell Curl', 'biceps'],
  ['Hammer Curl', 'biceps'],
  ['Triceps Pushdown', 'triceps'],
  ['Dip', 'triceps'],
  ['Skull Crusher', 'triceps'],
  ['Ab Wheel Rollout', 'core'],
  ['Hanging Leg Raise', 'core'],
  ['Cable Crunch', 'core'],
];

const pool = createPool(process.env.DATABASE_URL);

try {
  const inserted = await withTransaction(pool, async (client) => {
    let insertedCount = 0;

    for (const [name, muscleGroup] of EXERCISES) {
      // The unique index of the table is on lower(name), so the conflict target is the same.
      const result = await client.query(
        `INSERT INTO exercises (name, muscle_group)
         VALUES ($1, $2)
         ON CONFLICT (lower(name)) DO NOTHING`,
        [name, muscleGroup],
      );

      // rowCount is 1 when the exercise was inserted and 0 when it already existed.
      insertedCount += result.rowCount;
    }

    return insertedCount;
  });

  console.log(
    `Inserted ${inserted} new exercises (${EXERCISES.length - inserted} already existed).`,
  );
} finally {
  await pool.end();
}
