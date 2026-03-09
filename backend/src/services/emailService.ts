import dotenv from 'dotenv';
dotenv.config();

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM_ADDRESS = 'Dashboard QA <onboarding@resend.dev>';

interface ResendResponse {
  id?: string;
  message?: string;
  statusCode?: number;
}

async function sendEmail(to: string, subject: string, html: string): Promise<{ success: boolean; error?: string }> {
  if (!RESEND_API_KEY) {
    return { success: false, error: 'RESEND_API_KEY não configurada no .env do backend' };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: FROM_ADDRESS, to: [to], subject, html }),
    });

    const data = await response.json() as ResendResponse;

    if (!response.ok) {
      return { success: false, error: data.message || `Erro ${response.status}: ${response.statusText}` };
    }

    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: `Falha na conexão: ${message}` };
  }
}

export interface WelcomeEmailPayload {
  to: string;
  userEmail: string;
  password: string;
  role: string;
  createdBy: string;
  dashboardUrl: string;
}

export async function sendWelcomeEmail(payload: WelcomeEmailPayload): Promise<{ success: boolean; error?: string }> {
  const { to, userEmail, password, role, createdBy, dashboardUrl } = payload;

  const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Bem-vindo ao Dashboard QA</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 20px;">
    <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center; color: #ffffff;">
            <h1 style="font-size: 28px; font-weight: 700; margin-bottom: 10px; margin-top: 0;">🔐 Dashboard QA</h1>
            <p style="font-size: 16px; opacity: 0.9; margin: 0;">Suas credenciais de acesso foram criadas!</p>
        </div>
        <div style="padding: 40px 30px; color: #333333;">
            <div style="font-size: 18px; margin-bottom: 30px; line-height: 1.6;">
                <p style="margin-top: 0;">Olá! 👋</p>
                <p>Bem-vindo ao <strong>Dashboard QA</strong>! Sua conta foi criada com sucesso.</p>
            </div>
            <div style="background: #f7fafc; border-left: 4px solid #667eea; padding: 20px; margin: 30px 0; border-radius: 8px;">
                <h3 style="color: #667eea; font-size: 16px; margin-top: 0; margin-bottom: 15px; font-weight: 600;">📧 Suas Credenciais de Acesso</h3>
                <div style="margin: 12px 0; font-size: 15px;">
                    <strong style="color: #667eea;">Email:</strong>
                    <span style="color: #2d3748; font-family: 'Courier New', monospace; background: #e6fffa; padding: 4px 12px; border-radius: 6px; font-weight: 600; margin-left: 10px;">${userEmail}</span>
                </div>
                <div style="margin: 12px 0; font-size: 15px;">
                    <strong style="color: #667eea;">Senha:</strong>
                    <span style="color: #2d3748; font-family: 'Courier New', monospace; background: #e6fffa; padding: 4px 12px; border-radius: 6px; font-weight: 600; margin-left: 10px;">${password}</span>
                </div>
                <div style="margin: 12px 0; font-size: 15px;">
                    <strong style="color: #667eea;">Perfil:</strong>
                    <span style="color: #2d3748; font-family: 'Courier New', monospace; background: #e6fffa; padding: 4px 12px; border-radius: 6px; font-weight: 600; margin-left: 10px;">${role}</span>
                </div>
            </div>
            <center style="margin: 30px 0;">
                <a href="${dashboardUrl}" style="display: inline-block; background: linear-gradient(135deg, #f97316 0%, #ec4899 100%); color: #ffffff; padding: 16px 40px; text-decoration: none; border-radius: 10px; font-weight: 600; font-size: 16px;">
                    🚀 Acessar Dashboard QA
                </a>
            </center>
            <div style="background: #fff5f5; border-left: 4px solid #f56565; padding: 20px; margin: 30px 0; border-radius: 8px;">
                <h3 style="color: #f56565; font-size: 16px; margin-top: 0; margin-bottom: 15px; font-weight: 600;">⚠️ Importante - Segurança da sua Conta</h3>
                <ul style="margin-left: 20px; padding-left: 0;">
                    <li style="margin: 8px 0; color: #2d3748; line-height: 1.6;"><strong>Troque sua senha</strong> no primeiro acesso</li>
                    <li style="margin: 8px 0; color: #2d3748; line-height: 1.6;"><strong>Não compartilhe</strong> suas credenciais</li>
                    <li style="margin: 8px 0; color: #2d3748; line-height: 1.6;">Sua senha está <strong>criptografada</strong> com bcrypt no banco de dados</li>
                </ul>
            </div>
        </div>
        <div style="background: #f7fafc; padding: 30px; text-align: center; color: #718096; font-size: 14px; border-top: 1px solid #e2e8f0;">
            <p style="margin: 5px 0;"><strong>Dashboard QA</strong> - Sistema de Gestão de Qualidade</p>
            <p style="margin: 5px 0;">Criado por: ${createdBy}</p>
            <p style="margin-top: 10px; font-size: 12px; color: #a0aec0;">Este é um e-mail automático, por favor não responda.</p>
        </div>
    </div>
</body>
</html>`;

  return sendEmail(to, '🔐 Bem-vindo ao Dashboard QA - Suas Credenciais', html);
}

export interface TempPasswordEmailPayload {
  to: string;
  userEmail: string;
  password: string;
  role: string;
  dashboardUrl: string;
  requestedBy: string;
  isAdminCopy?: boolean;
}

export async function sendTemporaryPasswordEmail(payload: TempPasswordEmailPayload): Promise<{ success: boolean; error?: string }> {
  const { to, userEmail, password, role, dashboardUrl, requestedBy, isAdminCopy = false } = payload;

  const title = isAdminCopy
    ? 'Cópia para Admin Master - Recuperação de Senha'
    : 'Recuperação de senha - Dashboard QA';

  const intro = isAdminCopy
    ? `Foi gerada uma senha temporária para o usuário ${userEmail}.`
    : 'Sua senha temporária foi gerada com sucesso.';

  const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#f6f8fb;font-family:Segoe UI,Roboto,Arial,sans-serif;">
  <div style="max-width:620px;margin:24px auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">
    <div style="padding:20px 24px;background:linear-gradient(135deg,#f97316,#ec4899);color:#fff;">
      <h1 style="margin:0;font-size:20px;">${title}</h1>
    </div>
    <div style="padding:24px;color:#111827;">
      <p style="margin-top:0;">${intro}</p>
      <p><strong>Usuário:</strong> ${userEmail}</p>
      <p><strong>Perfil:</strong> ${role}</p>
      <p><strong>Senha temporária:</strong> <code style="background:#f3f4f6;padding:2px 8px;border-radius:6px;">${password}</code></p>
      <p><strong>Solicitado por:</strong> ${requestedBy}</p>
      <p style="margin-top:20px;">
        <a href="${dashboardUrl}" style="display:inline-block;background:#2563eb;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:600;">
          Acessar Dashboard
        </a>
      </p>
      <p style="color:#6b7280;font-size:12px;margin-top:20px;">Esta senha é temporária. Recomendado alterar após o login.</p>
    </div>
  </div>
</body>
</html>`;

  const subject = isAdminCopy
    ? `🔐 [ADMIN COPY] Senha temporária de ${userEmail}`
    : '🔐 Recuperação de senha - Dashboard QA';

  return sendEmail(to, subject, html);
}
