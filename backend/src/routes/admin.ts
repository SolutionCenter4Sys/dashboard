import { Router, Response } from 'express';
import { requireAuth, requireAdmin, AuthenticatedRequest } from '../middleware/auth';
import {
  createUser,
  updateUser,
  deleteUser,
  getProjectUsers,
  resetPasswordByEmail,
} from '../services/adminService';

const router = Router();

/**
 * POST /api/admin/forgot-password — público (sem Bearer token).
 * Usado pelo Login.tsx antes do usuário estar autenticado.
 */
router.post('/forgot-password', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { email, dashboardUrl, masterAdminEmail } = req.body as {
    email?: string;
    dashboardUrl?: string;
    masterAdminEmail?: string;
  };

  if (!email || !dashboardUrl) {
    res.status(400).json({ error: 'email e dashboardUrl são obrigatórios' });
    return;
  }

  try {
    const { role, newPassword } = await resetPasswordByEmail(email);
    const { sendTemporaryPasswordEmail } = await import('../services/emailService');

    await sendTemporaryPasswordEmail({
      to: email,
      userEmail: email,
      password: newPassword,
      role,
      dashboardUrl,
      requestedBy: 'Fluxo de login (Esqueci a senha)',
    });

    if (masterAdminEmail) {
      await sendTemporaryPasswordEmail({
        to: masterAdminEmail,
        userEmail: email,
        password: newPassword,
        role,
        dashboardUrl,
        requestedBy: 'Fluxo de login (Esqueci a senha)',
        isAdminCopy: true,
      });
    }

    res.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido';
    res.status(400).json({ error: message });
  }
});

// Todos os endpoints abaixo exigem autenticação + role Admin
router.use(requireAuth);
router.use(requireAdmin);

/** POST /api/admin/users — cria um novo usuário */
router.post('/users', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { email, role } = req.body as { email?: string; role?: string };

  if (!email || !role) {
    res.status(400).json({ error: 'email e role são obrigatórios' });
    return;
  }

  try {
    const result = await createUser({
      email,
      role: role as 'Admin' | 'Supervisor' | 'User QA',
      createdBy: req.userEmail ?? 'admin',
    });

    res.status(201).json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido';
    res.status(400).json({ error: message });
  }
});

/** PATCH /api/admin/users/:id — atualiza email, role e/ou senha */
router.patch('/users/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const id = req.params['id'] as string;
  const { email, currentEmail, role, resetPassword } = req.body as {
    email?: string;
    currentEmail: string;
    role?: string;
    resetPassword?: boolean;
  };

  if (!currentEmail) {
    res.status(400).json({ error: 'currentEmail é obrigatório' });
    return;
  }

  try {
    const result = await updateUser({
      userId: id,
      email,
      currentEmail,
      role: role as 'Admin' | 'Supervisor' | 'User QA' | undefined,
      resetPassword,
    });

    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido';
    res.status(400).json({ error: message });
  }
});

/** DELETE /api/admin/users/:id — deleta usuário permanentemente */
router.delete('/users/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const id = req.params['id'] as string;
  const { userEmail } = req.body as { userEmail: string };

  if (!userEmail) {
    res.status(400).json({ error: 'userEmail é obrigatório para confirmar exclusão' });
    return;
  }

  try {
    await deleteUser(id, userEmail);
    res.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido';
    res.status(400).json({ error: message });
  }
});

/** GET /api/admin/projects/:projectId/users — lista usuários com acesso ao projeto */
router.get('/projects/:projectId/users', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const projectId = req.params['projectId'] as string;

  try {
    const users = await getProjectUsers(projectId);
    res.json(users);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido';
    res.status(500).json({ error: message });
  }
});

export default router;
