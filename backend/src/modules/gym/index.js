import { createGymRepository } from './gym.repository.js';
import { createGymService } from './gym.service.js';
import { createGymController } from './gym.controller.js';
import { createGymRouter } from './gym.routes.js';

export function createGymModule({ pool }) {
  const gymRepository = createGymRepository({ pool });
  const gymService = createGymService({ gymRepository });
  const gymController = createGymController({ gymService });

  return {
    service: gymService,
    createRouter: ({ authenticate }) => createGymRouter({ gymController, authenticate }),
  };
}
