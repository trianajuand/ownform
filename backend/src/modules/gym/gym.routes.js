import { Router } from 'express';

export function createGymRouter({ gymController, authenticate }) {
  const router = Router();
  router.get('/exercises', authenticate, gymController.listExercises);
  return router;
}
