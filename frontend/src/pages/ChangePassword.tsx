import { useState } from 'react';
import type { FormEvent } from 'react';
import { supabase } from '../supabase';
import { Lock, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PasswordField } from '../components/auth/PasswordField';
import { PasswordRequirements } from '../components/auth/PasswordRequirements';

interface ChangePasswordProps {
    onPasswordChanged: () => void;
    userEmail: string;
}

export default function ChangePassword({ onPasswordChanged, userEmail }: ChangePasswordProps) {
    const { t } = useTranslation();
    const [tempPassword, setTempPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showTempPassword, setShowTempPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const validatePassword = (password: string): string | null => {
        if (password.length < 8) {
            return t('change_password_page.validation_min_length');
        }
        if (!/[A-Z]/.test(password)) {
            return t('change_password_page.validation_uppercase');
        }
        if (!/[a-z]/.test(password)) {
            return t('change_password_page.validation_lowercase');
        }
        if (!/[0-9]/.test(password)) {
            return t('change_password_page.validation_number');
        }
        if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
            return t('change_password_page.validation_special_char');
        }
        return null;
    };

    const handleChangePassword = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);

        // Validações
        if (newPassword !== confirmPassword) {
            setError(t('change_password_page.error_password_mismatch'));
            return;
        }

        const passwordError = validatePassword(newPassword);
        if (passwordError) {
            setError(passwordError);
            return;
        }

        if (newPassword === tempPassword) {
            setError(t('change_password_page.error_same_as_temp'));
            return;
        }

        setLoading(true);

        try {
            // 1. Fazer login com senha temporária
            const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
                email: userEmail,
                password: tempPassword,
            });

            if (loginError) {
                throw new Error(t('change_password_page.error_temp_password_invalid'));
            }

            // 2. Atualizar senha
            const { error: updateError } = await supabase.auth.updateUser({
                password: newPassword
            });

            if (updateError) throw updateError;

            // 3. Atualizar perfil (marcar que não é mais primeiro login)
            const { error: profileError } = await supabase
                .from('profiles')
                .update({
                    first_login: false,
                    temp_password: null
                })
                .eq('id', loginData.user.id);

            if (profileError) throw profileError;

            // Sucesso!
            onPasswordChanged();
        } catch (err) {
            const error = err as Error;
            setError(error.message || t('change_password_page.error_change_password'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-[#0a0c10] relative overflow-hidden font-sans">
            {/* Background Orbs */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-orange-600/20 rounded-full blur-[120px] animate-pulse"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-pink-500/10 rounded-full blur-[120px] animate-pulse-slow"></div>

            <div className="relative z-10 w-full max-w-md px-6">
                {/* Glass Card */}
                <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-3xl p-8 shadow-2xl">
                    <div className="flex flex-col items-center mb-8">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-pink-600 flex items-center justify-center text-white mb-4 shadow-lg shadow-orange-500/20">
                            <Lock size={32} />
                        </div>
                        <h1 className="text-3xl font-bold text-white tracking-tight mb-2">
                            {t('change_password_page.title')}
                        </h1>
                        <p className="text-gray-400 text-sm text-center">
                            {t('change_password_page.subtitle')}
                        </p>
                        <p className="text-gray-500 text-xs mt-2 text-center">
                            {t('change_password_page.logged_as')} <span className="text-gray-300">{userEmail}</span>
                        </p>
                    </div>

                    <form onSubmit={handleChangePassword} className="space-y-6">
                        <PasswordField
                            label={t('change_password_page.temp_password_label')}
                            placeholder={t('change_password_page.temp_password_placeholder')}
                            value={tempPassword}
                            visible={showTempPassword}
                            onChange={setTempPassword}
                            onToggleVisibility={() => setShowTempPassword(!showTempPassword)}
                        />

                        <PasswordField
                            label={t('change_password_page.new_password_label')}
                            placeholder={t('change_password_page.new_password_placeholder')}
                            value={newPassword}
                            visible={showNewPassword}
                            onChange={setNewPassword}
                            onToggleVisibility={() => setShowNewPassword(!showNewPassword)}
                        />

                        <PasswordField
                            label={t('change_password_page.confirm_password_label')}
                            placeholder={t('change_password_page.confirm_password_placeholder')}
                            value={confirmPassword}
                            visible={showConfirmPassword}
                            onChange={setConfirmPassword}
                            onToggleVisibility={() => setShowConfirmPassword(!showConfirmPassword)}
                        />

                        <PasswordRequirements password={newPassword} />

                        {/* Error Message */}
                        {error && (
                            <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 flex items-start gap-3">
                                <AlertCircle className="text-rose-500 flex-shrink-0 mt-0.5" size={18} />
                                <p className="text-sm text-rose-400">{error}</p>
                            </div>
                        )}

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-gradient-to-r from-orange-500 to-pink-600 hover:from-orange-600 hover:to-pink-700 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-orange-500/20 hover:shadow-orange-500/40 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <>
                                    <Loader2 size={18} className="animate-spin" />
                                    {t('change_password_page.changing_password')}
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 size={18} />
                                    {t('change_password_page.confirm_new_password')}
                                </>
                            )}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
