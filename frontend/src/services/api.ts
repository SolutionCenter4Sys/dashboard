/**
 * Cliente HTTP tipado para comunicação com o backend Node.js.
 * Todas as chamadas que antes usavam supabaseAdmin ou VITE_RESEND_API_KEY
 * agora passam por este módulo, que injeta automaticamente o Bearer token.
 *
 * Quando VITE_USE_MOCK=true, todas as funções delegam para mockApi.ts
 * sem fazer chamadas HTTP reais.
 */

import { supabase } from '../supabase';
import * as mockApi from '../lib/mock/mockApi';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL ?? 'http://localhost:3001';

// ─── Tipos compartilhados ───────────────────────────────────────────────────

export interface AdminUser {
  id: string;
  email: string;
  role: string;
}

export interface CreateUserResult {
  userId: string;
  tempPassword: string;
}

export interface UpdateUserResult {
  newPassword: string | null;
}

export interface ExtendProjectsResult {
  count: number;
  projects: unknown[];
}

// ─── Utilitário interno ─────────────────────────────────────────────────────

async function getAuthToken(): Promise<string> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('Sessão expirada. Faça login novamente.');
  }
  return session.access_token;
}

async function request<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body?: Record<string, unknown>
): Promise<T> {
  const token = await getAuthToken();

  const response = await fetch(`${BACKEND_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data: unknown = await response.json();

  if (!response.ok) {
    const errorData = data as { error?: string };
    throw new Error(errorData?.error ?? `Erro ${response.status}: ${response.statusText}`);
  }

  return data as T;
}

// ─── Admin: Recuperação de senha (público — sem token) ──────────────────────

/**
 * Reseta a senha de um usuário pelo e-mail (fluxo "esqueci a senha").
 * Não requer Bearer token — usado antes do login.
 */
export async function apiForgotPassword(params: {
  email: string;
  dashboardUrl: string;
  masterAdminEmail?: string;
}): Promise<{ success: boolean; error?: string }> {
  if (USE_MOCK) return mockApi.apiForgotPassword(params);
  try {
    const response = await fetch(`${BACKEND_URL}/api/admin/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    const data: unknown = await response.json();

    if (!response.ok) {
      const errorData = data as { error?: string };
      return { success: false, error: errorData?.error ?? `Erro ${response.status}` };
    }

    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

// ─── Admin: Usuários ────────────────────────────────────────────────────────

/**
 * Cria um novo usuário no Supabase Auth via backend.
 * Retorna o userId e a senha temporária gerada.
 */
export async function apiCreateUser(
  email: string,
  role: 'Admin' | 'Supervisor' | 'User QA'
): Promise<CreateUserResult> {
  if (USE_MOCK) return mockApi.apiCreateUser(email, role);
  return request<CreateUserResult>('POST', '/api/admin/users', { email, role });
}

/**
 * Atualiza email, role e/ou reseta senha de um usuário.
 * Retorna a nova senha se resetPassword=true, null caso contrário.
 */
export async function apiUpdateUser(
  userId: string,
  payload: {
    email?: string;
    currentEmail: string;
    role?: 'Admin' | 'Supervisor' | 'User QA';
    resetPassword?: boolean;
  }
): Promise<UpdateUserResult> {
  if (USE_MOCK) return mockApi.apiUpdateUser(userId, payload);
  return request<UpdateUserResult>('PATCH', `/api/admin/users/${userId}`, payload);
}

/**
 * Deleta um usuário permanentemente.
 */
export async function apiDeleteUser(userId: string, userEmail: string): Promise<void> {
  if (USE_MOCK) return mockApi.apiDeleteUser(userId, userEmail);
  await request<{ success: boolean }>('DELETE', `/api/admin/users/${userId}`, { userEmail });
}

/**
 * Lista usuários com acesso a um projeto específico.
 */
export async function apiGetProjectUsers(projectId: string): Promise<AdminUser[]> {
  if (USE_MOCK) return mockApi.apiGetProjectUsers(projectId);
  return request<AdminUser[]>('GET', `/api/admin/projects/${projectId}/users`);
}

// ─── E-mail ─────────────────────────────────────────────────────────────────

/**
 * Envia e-mail de boas-vindas com credenciais de acesso.
 */
export async function apiSendWelcomeEmail(params: {
  to: string;
  userEmail: string;
  password: string;
  role: string;
  createdBy?: string;
  dashboardUrl: string;
}): Promise<{ success: boolean; error?: string }> {
  if (USE_MOCK) return mockApi.apiSendWelcomeEmail(params);
  try {
    await request<{ success: boolean }>('POST', '/api/email/welcome', params);
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

/**
 * Envia e-mail de senha temporária (reset de senha).
 */
export async function apiSendTemporaryPasswordEmail(params: {
  to: string;
  userEmail: string;
  password: string;
  role: string;
  dashboardUrl: string;
  requestedBy?: string;
  isAdminCopy?: boolean;
}): Promise<{ success: boolean; error?: string }> {
  if (USE_MOCK) return mockApi.apiSendTemporaryPasswordEmail({ to: params.to, password: params.password });
  try {
    await request<{ success: boolean }>('POST', '/api/email/temp-password', params);
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

// ─── Regras de negócio ───────────────────────────────────────────────────────

/**
 * Estende projetos concluídos para mais 2 meses com fase 'Execução'.
 */
export async function apiExtendConcludedProjects(): Promise<ExtendProjectsResult> {
  if (USE_MOCK) return mockApi.apiExtendConcludedProjects();
  return request<ExtendProjectsResult>('POST', '/api/business/projects/extend-concluded');
}
