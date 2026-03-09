import { Router, Response } from 'express';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth';
import { sendWelcomeEmail, sendTemporaryPasswordEmail } from '../services/emailService';

const router = Router();

router.use(requireAuth);

/** POST /api/email/welcome — envia e-mail de boas-vindas com credenciais */
router.post('/welcome', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { to, userEmail, password, role, createdBy, dashboardUrl } = req.body as {
    to?: string;
    userEmail?: string;
    password?: string;
    role?: string;
    createdBy?: string;
    dashboardUrl?: string;
  };

  if (!to || !userEmail || !password || !role || !dashboardUrl) {
    res.status(400).json({ error: 'Campos obrigatórios: to, userEmail, password, role, dashboardUrl' });
    return;
  }

  const result = await sendWelcomeEmail({
    to,
    userEmail,
    password,
    role,
    createdBy: createdBy ?? req.userEmail ?? 'admin',
    dashboardUrl,
  });

  if (!result.success) {
    res.status(500).json({ error: result.error });
    return;
  }

  res.json({ success: true });
});

/** POST /api/email/temp-password — envia e-mail de senha temporária */
router.post('/temp-password', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { to, userEmail, password, role, dashboardUrl, requestedBy, isAdminCopy } = req.body as {
    to?: string;
    userEmail?: string;
    password?: string;
    role?: string;
    dashboardUrl?: string;
    requestedBy?: string;
    isAdminCopy?: boolean;
  };

  if (!to || !userEmail || !password || !role || !dashboardUrl) {
    res.status(400).json({ error: 'Campos obrigatórios: to, userEmail, password, role, dashboardUrl' });
    return;
  }

  const result = await sendTemporaryPasswordEmail({
    to,
    userEmail,
    password,
    role,
    dashboardUrl,
    requestedBy: requestedBy ?? req.userEmail ?? 'admin',
    isAdminCopy,
  });

  if (!result.success) {
    res.status(500).json({ error: result.error });
    return;
  }

  res.json({ success: true });
});

export default router;
