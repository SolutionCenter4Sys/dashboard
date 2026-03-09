/**
 * Funções utilitárias de senha — sem I/O, sem secrets.
 * Extraído de supabaseAdmin.ts para desacoplar do cliente admin.
 */

export const validatePasswordStrength = (password: string): { valid: boolean; message: string } => {
  if (password.length < 7) {
    return { valid: false, message: 'Senha deve ter no mínimo 7 caracteres' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Senha deve conter pelo menos uma letra maiúscula' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Senha deve conter pelo menos uma letra minúscula' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Senha deve conter pelo menos um número' };
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return { valid: false, message: 'Senha deve conter pelo menos um caractere especial' };
  }
  return { valid: true, message: 'Senha forte' };
};
