import { useState } from 'react';
import { supabase } from '../supabase';
import { LogIn, Lock, Mail, AlertCircle, Loader2 } from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useTheme } from '../contexts/ThemeContext';
import { useTranslation } from 'react-i18next';
import { LangSwitcher } from '../components/ui/LangSwitcher';
import { apiForgotPassword } from '../services/api';
import { COMPANY_DARK_LOGO_SRC, COMPANY_LIGHT_LOGO_SRC } from '../components/sidebar/logoConstants';

// Reuse sidebar logo sources (base64/data URI fallback aware)
const FOURSYS_LOGO_DARK = COMPANY_DARK_LOGO_SRC;
const FOURSYS_LOGO_LIGHT = COMPANY_LIGHT_LOGO_SRC;
const MASTER_ADMIN_EMAIL = 'leticia.goncalves@foursys.com.br';

export default function Login() {
    const { theme } = useTheme();
    const { t } = useTranslation();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [isResettingPassword, setIsResettingPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleForgotPassword = async () => {
        const normalizedEmail = email.trim().toLowerCase();
        if (!normalizedEmail) {
            setError(t('login_page.forgot_password_email_required'));
            return;
        }

        setIsResettingPassword(true);
        setError(null);

        try {
            const result = await apiForgotPassword({
                email: normalizedEmail,
                dashboardUrl: window.location.origin,
                masterAdminEmail: MASTER_ADMIN_EMAIL,
            });

            if (!result.success) {
                throw new Error(result.error ?? t('login_page.recovery_error'));
            }

            alert(t('login_page.temp_password_sent_success'));
        } catch (err) {
            const recoveryError = err as Error;
            setError(recoveryError.message || t('login_page.recovery_error'));
        } finally {
            setIsResettingPassword(false);
        }
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            if (!supabase) {
                throw new Error('Supabase não configurado. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.');
            }
            const { error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error) throw error;
        } catch (err) {
            const error = err as Error;
            setError(error.message || t('login_page.error_fallback'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-[var(--background)] relative overflow-hidden font-sans">
            {/* Background Orbs */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/20 rounded-full blur-[120px] animate-pulse"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-cyan-500/10 rounded-full blur-[120px] animate-pulse-slow"></div>

            <div className="relative z-10 w-full max-w-md px-6">
                {/* Glass Card */}
                <div className="bg-[var(--card-bg)] backdrop-blur-2xl border border-[var(--card-border)] rounded-3xl p-8 shadow-2xl">
                    <div className="flex flex-col items-center mb-10">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-white font-black text-3xl mb-4 shadow-lg shadow-blue-500/20">
                            Q
                        </div>
                        <h1 className="text-3xl font-bold text-[var(--text-primary)] tracking-tight">
                            Dashboard <span className="text-blue-500">QA</span>
                        </h1>
                        <div
                            className={`mt-4 w-[220px] h-[44px] relative origin-center ${
                                theme === 'dark' ? 'scale-[0.82] translate-y-[2px]' : 'scale-[0.95] translate-y-[1px]'
                            }`}
                        >
                            {theme === 'dark' ? (
                                <>
                                    <img
                                        src={FOURSYS_LOGO_DARK}
                                        alt="Foursys"
                                        className="absolute inset-0 w-full h-full object-contain [clip-path:inset(0_18%_0_0)]"
                                    />
                                    <img
                                        src={FOURSYS_LOGO_DARK}
                                        alt="Foursys"
                                        className="absolute inset-0 w-full h-full object-contain [clip-path:inset(0_0_0_82%)] scale-50 origin-right"
                                    />
                                </>
                            ) : (
                                <img
                                    src={FOURSYS_LOGO_LIGHT}
                                    alt="Foursys"
                                    className="w-full h-full object-contain"
                                />
                            )}
                        </div>
                        <p className="text-[var(--text-secondary)] mt-2 text-sm">{t('login_page.welcome_back')}</p>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide ml-1">{t('login_page.email')}</label>
                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] group-focus-within:text-blue-500 transition-colors" size={18} />
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-xl py-3 pl-12 pr-4 text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] placeholder:opacity-50 focus:outline-none focus:border-blue-500/50 focus:bg-[var(--input-bg)] transition-all"
                                    placeholder={t('login_page.email_placeholder')}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide ml-1">{t('login_page.password')}</label>
                            <div className="relative group">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] group-focus-within:text-blue-500 transition-colors" size={18} />
                                <input
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-xl py-3 pl-12 pr-4 text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] placeholder:opacity-50 focus:outline-none focus:border-blue-500/50 focus:bg-[var(--input-bg)] transition-all"
                                    placeholder={t('login_page.password_placeholder')}
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl p-4 flex items-start gap-3 text-sm animate-in fade-in slide-in-from-top-2">
                                <AlertCircle className="shrink-0" size={18} />
                                <span>{error}</span>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-gradient-to-r from-orange-500 to-pink-600 hover:from-orange-600 hover:to-pink-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl shadow-lg shadow-orange-500/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                        >
                            {loading ? (
                                <Loader2 className="animate-spin" size={18} />
                            ) : (
                                <>
                                    <LogIn size={18} />
                                    {t('login_page.sign_in')}
                                </>
                            )}
                        </button>

                        <div className="mt-3 flex items-center justify-center gap-2">
                            <LangSwitcher />
                            <ThemeToggle />
                        </div>

                        <button
                            type="button"
                            onClick={handleForgotPassword}
                            disabled={isResettingPassword}
                            className="w-full mt-2 text-sm font-semibold text-blue-500 hover:text-blue-400 transition-colors disabled:opacity-60"
                        >
                            {isResettingPassword ? t('login_page.sending_temp_password') : t('login_page.forgot_password')}
                        </button>
                    </form>

                    <div className="mt-8 pt-8 border-t border-[var(--card-border)] text-center">
                        <p className="text-xs text-[var(--text-secondary)]">
                            {t('login_page.app_footer')} &middot; Foursys
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

