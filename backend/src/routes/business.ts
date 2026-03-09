import { Router, Response } from 'express';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth';
import { extendConcludedProjects } from '../services/businessService';

const router = Router();

router.use(requireAuth);

/** POST /api/business/projects/extend-concluded — estende projetos concluídos para mais 2 meses */
router.post('/projects/extend-concluded', async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const result = await extendConcludedProjects();
    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido';
    res.status(500).json({ error: message });
  }
});

export default router;
