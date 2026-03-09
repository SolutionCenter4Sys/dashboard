import { Request, Response, NextFunction } from 'express';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY!;

export interface AuthenticatedRequest extends Request {
  userId?: string;
  userEmail?: string;
  userRole?: string;
}

/**
 * Valida o Bearer token enviado pelo frontend (token JWT do Supabase Auth).
 * Se válido, injeta userId, userEmail e userRole na request.
 */
export const requireAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Token de autenticação não fornecido' });
    return;
  }

  const token = authHeader.replace('Bearer ', '');

  try {
    // Cria um cliente temporário com o token do usuário para validar a sessão
    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: { user }, error } = await supabaseClient.auth.getUser(token);

    if (error || !user) {
      res.status(401).json({ error: 'Token inválido ou expirado' });
      return;
    }

    req.userId = user.id;
    req.userEmail = user.email;

    next();
  } catch {
    res.status(401).json({ error: 'Erro ao validar autenticação' });
  }
};

/**
 * Valida que o usuário autenticado possui role Admin no sistema.
 * Deve ser usado após requireAuth.
 */
export const requireAdmin = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  if (!req.userId) {
    res.status(401).json({ error: 'Não autenticado' });
    return;
  }

  try {
    const { supabaseAdmin } = await import('../config/supabase');
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', req.userId)
      .single();

    if (error || !data) {
      res.status(403).json({ error: 'Perfil não encontrado' });
      return;
    }

    if (data.role !== 'Admin') {
      res.status(403).json({ error: 'Acesso negado. Apenas administradores.' });
      return;
    }

    req.userRole = data.role;
    next();
  } catch {
    res.status(500).json({ error: 'Erro ao verificar permissões' });
  }
};
