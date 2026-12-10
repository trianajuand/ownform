import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createGymRepository } from '../../../src/modules/gym/gym.repository.js';
import { createTestDatabase } from '../../helpers/database.js';

describe('gym repository: listExercises', () => {
  let db;
  let gymRepository;

  before(async () => {
    db = await createTestDatabase();
    gymRepository = createGymRepository({ pool: db.pool });

    // Inserted out of order on purpose, to check the ORDER BY.
    await db.pool.query(
      `INSERT INTO exercises (name, muscle_group)
       VALUES ('Squat', 'legs'), ('Row', 'back'), ('Deadlift', 'back')`,
    );
  });

  after(async () => {
    await db.close();
  });

  it('returns the exercises ordered by muscle group and then by name', async () => {
    const exercises = await gymRepository.listExercises();

    assert.deepEqual(
      exercises.map((exercise) => exercise.name),
      ['Deadlift', 'Row', 'Squat'],
    );
  });

  it('returns each exercise with the keys id, name and muscleGroup', async () => {
    const [first] = await gymRepository.listExercises();

    assert.deepEqual(Object.keys(first), ['id', 'name', 'muscleGroup']);
    assert.equal(typeof first.id, 'number');
    assert.equal(first.name, 'Deadlift');
    assert.equal(first.muscleGroup, 'back');
  });
});
