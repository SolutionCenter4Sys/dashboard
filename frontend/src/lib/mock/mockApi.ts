/**
 * Stubs de backend para desenvolvimento mock.
 * Substitui as chamadas HTTP ao Node.js backend quando VITE_USE_MOCK=true.
 */

import { store } from './mockData';
import type { MockProfile } from './mockData';
import type { CreateUserResult, UpdateUserResult, ExtendProjectsResult, AdminUser } from '../../services/api';

function generateTempPassword(): string {
    return `Mock@${Math.random().toString(36).slice(2, 8).toUpperCase()}1`;
}

export async function apiCreateUser(
    email: string,
    role: 'Admin' | 'Supervisor' | 'User QA'
): Promise<CreateUserResult> {
    const tempPassword = generateTempPassword();
    const newProfile: MockProfile = {
        id: `mock-user-${Date.now()}`,
        email,
        role,
        first_login: true,
        temp_password: tempPassword,
        _password: tempPassword,
    };
    store.profiles.push(newProfile);
    console.log(`[Mock] Usuário criado: ${email} | Senha temp: ${tempPassword}`);
    return { userId: newProfile.id, tempPassword };
}

export async function apiUpdateUser(
    userId: string,
    payload: {
        email?: string;
        currentEmail: string;
        role?: 'Admin' | 'Supervisor' | 'User QA';
        resetPassword?: boolean;
    }
): Promise<UpdateUserResult> {
    const profile = store.profiles.find((p: MockProfile) => p.id === userId) as MockProfile | undefined;
    if (!profile) throw new Error('Usuário não encontrado no mock');

    if (payload.email) profile.email = payload.email;
    if (payload.role) profile.role = payload.role;

    let newPassword: string | null = null;
    if (payload.resetPassword) {
        newPassword = generateTempPassword();
        profile._password = newPassword;
        profile.temp_password = newPassword;
        profile.first_login = true;
        console.log(`[Mock] Senha resetada para ${profile.email}: ${newPassword}`);
    }

    return { newPassword };
}

export async function apiDeleteUser(userId: string, _userEmail: string): Promise<void> {
    const idx = store.profiles.findIndex((p: MockProfile) => p.id === userId);
    if (idx !== -1) {
        store.profiles.splice(idx, 1);
        console.log(`[Mock] Usuário deletado: ${userId}`);
    }
}

export async function apiGetProjectUsers(_projectId: string): Promise<AdminUser[]> {
    return store.profiles.map((p: MockProfile) => ({
        id: p.id,
        email: p.email,
        role: p.role,
    }));
}

export async function apiSendWelcomeEmail(params: {
    to: string;
    userEmail: string;
    password: string;
    role: string;
    createdBy?: string;
    dashboardUrl: string;
}): Promise<{ success: boolean; error?: string }> {
    console.log('[Mock] E-mail de boas-vindas:', params);
    return { success: true };
}

export async function apiSendTemporaryPasswordEmail(params: {
    to: string;
    password: string;
}): Promise<{ success: boolean; error?: string }> {
    console.log('[Mock] E-mail de senha temporária:', params);
    return { success: true };
}

export async function apiForgotPassword(params: {
    email: string;
    dashboardUrl: string;
    masterAdminEmail?: string;
}): Promise<{ success: boolean; error?: string }> {
    const profile = store.profiles.find((p: MockProfile) => p.email === params.email) as MockProfile | undefined;
    if (!profile) return { success: false, error: 'Usuário não encontrado no mock' };

    const tempPassword = generateTempPassword();
    profile._password = tempPassword;
    profile.temp_password = tempPassword;
    profile.first_login = true;

    console.log(`[Mock] Recuperação de senha para ${params.email}: ${tempPassword}`);
    alert(`[MOCK] Nova senha temporária para ${params.email}:\n\n${tempPassword}\n\n(No ambiente real, isso seria enviado por e-mail)`);
    return { success: true };
}

export async function apiExtendConcludedProjects(): Promise<ExtendProjectsResult> {
    console.log('[Mock] Extensão de projetos concluídos (no-op)');
    return { count: 0, projects: [] };
}
