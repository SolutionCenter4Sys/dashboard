import { Router, Response } from 'express';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth';
import {
  obterConfiguracao,
  salvarConfiguracao,
  sincronizarAzure,
} from '../services/integrationService';

const router = Router();
router.use(requireAuth);

/**
 * GET /api/integrations/:projectId
 * Retorna a configuração de integração do projeto (sem o token).
 */
router.get('/:projectId', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { projectId } = req.params as { projectId: string };
  try {
    const config = await obterConfiguracao(projectId);
    if (!config) {
      res.json({ project_id: projectId, integration_type: 'manual', api_url: null, last_sync_at: null });
      return;
    }
    // Nunca retorna o token ao frontend
    res.json({
      project_id: config.project_id,
      integration_type: config.integration_type,
      api_url: config.api_url,
      last_sync_at: config.last_sync_at,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido';
    res.status(500).json({ error: message });
  }
});

/**
 * POST /api/integrations/:projectId
 * Salva (ou atualiza) a configuração de integração, incluindo o token.
 */
router.post('/:projectId', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { projectId } = req.params as { projectId: string };
  const { integration_type, api_url, api_token } = req.body as {
    integration_type?: string;
    api_url?: string;
    api_token?: string;
  };

  if (!integration_type || !['manual', 'azure', 'jira'].includes(integration_type)) {
    res.status(400).json({ error: 'integration_type inválido. Use: manual, azure ou jira.' });
    return;
  }

  try {
    await salvarConfiguracao(
      projectId,
      integration_type as 'manual' | 'azure' | 'jira',
      api_url ?? null,
      api_token ?? null
    );
    res.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido';
    res.status(500).json({ error: message });
  }
});

/**
 * POST /api/integrations/:projectId/sync
 * Dispara a sincronização com o Azure DevOps e faz upsert em falhas.
 */
router.post('/:projectId/sync', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { projectId } = req.params as { projectId: string };
  try {
    const result = await sincronizarAzure(projectId);
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido';
    res.status(500).json({ error: message });
  }
});

export default router;
