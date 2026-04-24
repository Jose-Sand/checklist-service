import express from 'express';
import { IChecklistRepository } from '../../domain/ports/IChecklistRepository';
import { IEventPublisher } from '../../domain/ports/IEventPublisher';
import { buildChecklistRoutes } from './routes/checklistRoutes';

export function createServer(
  repository: IChecklistRepository,
  eventPublisher: IEventPublisher,
): express.Application {
  const app = express();

  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'checklist-service', timestamp: new Date() });
  });

  app.use('/api/checklists', buildChecklistRoutes(repository, eventPublisher));

  return app;
}
