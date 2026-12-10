export function createGymController({ gymService }) {
  return {
    async listExercises(req, res) {
      const exercises = await gymService.listExercises();
      return res.json({ exercises });
    },
  };
}
