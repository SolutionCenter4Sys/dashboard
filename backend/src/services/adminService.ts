import { supabaseAdmin } from '../config/supabase';

export interface CreateUserPayload {
  email: string;
  role: 'Admin' | 'Supervisor' | 'User QA';
  createdBy: string;
}

export interface UpdateUserPayload {
  userId: string;
  email?: string;
  currentEmail: string;
  role?: 'Admin' | 'Supervisor' | 'User QA';
  resetPassword?: boolean;
}

export interface AdminUser {
  id: string;
  email: string;
  role: string;
}

const MASTER_EMAIL = 'leticia.goncalves@foursys.com.br';

/** Gera senha temporária forte (7 chars, maiúscula + minúscula + número + especial) */
export function generateTempPassword(): string {
  const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lower = 'abcdefghijklmnopqrstuvwxyz';
  const numbers = '0123456789';
  const special = '!@#$%^&*';
  const all = upper + lower + numbers + special;

  let password =
    upper.charAt(Math.floor(Math.random() * upper.length)) +
    lower.charAt(Math.floor(Math.random() * lower.length)) +
    numbers.charAt(Math.floor(Math.random() * numbers.length)) +
    special.charAt(Math.floor(Math.random() * special.length));

  for (let i = password.length; i < 7; i++) {
    password += all.charAt(Math.floor(Math.random() * all.length));
  }

  // Embaralhar para não ter padrão previsível
  password = password.split('').sort(() => Math.random() - 0.5).join('');

  // Validar criterios minimos
  const valid =
    password.length >= 7 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password);

  return valid ? password : generateTempPassword();
}

/** Cria um usuário no Supabase Auth + retorna a senha temporária gerada */
export async function createUser(payload: CreateUserPayload): Promise<{ userId: string; tempPassword: string }> {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(payload.email)) {
    throw new Error('Formato de email inválido');
  }

  const tempPassword = generateTempPassword();

  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email: payload.email,
    password: tempPassword,
    email_confirm: true,
    user_metadata: {
      role: payload.role,
      created_by: payload.createdBy,
      created_at: new Date().toISOString(),
    },
  });

  if (authError) {
    if (
      authError.message.includes('already registered') ||
      authError.message.includes('User already registered') ||
      authError.message.includes('duplicate key')
    ) {
      throw new Error(`E-mail "${payload.email}" já está registrado no sistema`);
    }
    throw new Error(authError.message);
  }

  if (!authData.user) {
    throw new Error('Erro ao criar usuário no sistema de autenticação');
  }

  // Aguardar o trigger handle_new_user() criar o perfil
  await new Promise(resolve => setTimeout(resolve, 600));

  // Aplicar role correto + marcar primeiro login (trigger cria com 'User QA' por padrão)
  const { error: profileError } = await supabaseAdmin
    .from('profiles')
    .update({ role: payload.role, first_login: true })
    .eq('id', authData.user.id);

  if (profileError) {
    console.error('Aviso: perfil criado mas role/first_login não pôde ser atualizado:', profileError.message);
  }

  return { userId: authData.user.id, tempPassword };
}

/** Atualiza email, role e/ou senha de um usuário existente */
export async function updateUser(payload: UpdateUserPayload): Promise<{ newPassword: string | null }> {
  if (payload.currentEmail === MASTER_EMAIL) {
    throw new Error('Não é possível editar a conta Master Admin');
  }

  let newPassword: string | null = null;

  // 1. Atualizar email (se mudou)
  if (payload.email && payload.email !== payload.currentEmail) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(payload.email)) {
      throw new Error('Formato de email inválido');
    }

    const { error: emailError } = await supabaseAdmin.auth.admin.updateUserById(payload.userId, {
      email: payload.email,
    });

    if (emailError) {
      if (emailError.message.includes('already exists') || emailError.message.includes('duplicate')) {
        throw new Error('Este email já está em uso por outro usuário');
      }
      throw new Error(emailError.message);
    }
  }

  // 2. Atualizar role (via tabela profiles, não admin API)
  if (payload.role) {
    const { error: roleError } = await supabaseAdmin
      .from('profiles')
      .update({ role: payload.role })
      .eq('id', payload.userId);

    if (roleError) throw new Error(roleError.message);
  }

  // 3. Resetar senha (se solicitado) — marca first_login=true para forçar troca
  if (payload.resetPassword) {
    newPassword = generateTempPassword();

    const { error: passwordError } = await supabaseAdmin.auth.admin.updateUserById(payload.userId, {
      password: newPassword,
    });

    if (passwordError) throw new Error(passwordError.message);

    // Forçar troca de senha no próximo login
    const { error: flError } = await supabaseAdmin
      .from('profiles')
      .update({ first_login: true })
      .eq('id', payload.userId);

    if (flError) {
      console.error('Aviso: first_login não pôde ser setado após reset de senha:', flError.message);
    }
  }

  return { newPassword };
}

/** Deleta um usuário do Auth (trigger remove o profile em cascata) */
export async function deleteUser(userId: string, userEmail: string): Promise<void> {
  if (userEmail === MASTER_EMAIL) {
    throw new Error('Não é possível excluir a conta Master Admin');
  }

  const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
  if (error) throw new Error(`Erro ao deletar usuário: ${error.message}`);
}

/**
 * Reseta a senha de um usuário pelo email (fluxo "esqueci a senha" — público).
 * Retorna a nova senha gerada para que o backend envie o e-mail.
 */
export async function resetPasswordByEmail(email: string): Promise<{ userId: string; role: string; newPassword: string }> {
  const normalizedEmail = email.trim().toLowerCase();

  const { data: profileData, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('id, email, role')
    .eq('email', normalizedEmail)
    .maybeSingle();

  if (profileError || !profileData?.id) {
    throw new Error('Usuário não encontrado no sistema');
  }

  const newPassword = generateTempPassword();

  const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(profileData.id, {
    password: newPassword,
  });

  if (updateError) throw new Error(updateError.message);

  return { userId: profileData.id, role: profileData.role || 'User QA', newPassword };
}

/** Lista usuários de um projeto específico (user_project_access + profiles) */
export async function getProjectUsers(projectId: string): Promise<AdminUser[]> {
  const { data: accessRows, error: accessErr } = await supabaseAdmin
    .from('user_project_access')
    .select('user_id')
    .eq('project_id', projectId);

  if (accessErr) throw new Error(accessErr.message);
  if (!accessRows || accessRows.length === 0) return [];

  const userIds = accessRows.map((r: { user_id: string }) => r.user_id);

  const { data: profileRows, error: profileErr } = await supabaseAdmin
    .from('profiles')
    .select('id, email, role')
    .in('id', userIds);

  if (profileErr) throw new Error(profileErr.message);

  return (profileRows ?? []) as AdminUser[];
}
