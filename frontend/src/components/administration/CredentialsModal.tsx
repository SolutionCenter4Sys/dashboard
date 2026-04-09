import { useState } from 'react';
import { KeyRound, Copy, CheckCheck, X, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface CredentialsModalProps {
  email: string;
  tempPassword: string;
  isReset?: boolean;
  onClose: () => void;
}

export function CredentialsModal({ email, tempPassword, isReset = false, onClose }: CredentialsModalProps) {
  const { t } = useTranslation();
  const [copiedField, setCopiedField] = useState<'email' | 'password' | null>(null);

  const copyToClipboard = async (value: string, field: 'email' | 'password') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // fallback para navegadores que bloqueiam clipboard
      const el = document.createElement('textarea');
      el.value = value;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="relative w-full max-w-md mx-4 bg-[#0f1117] border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600/20 to-teal-600/10 border-b border-white/10 px-6 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
            <KeyRound size={20} className="text-emerald-400" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              {isReset ? t('credentials_modal.title_reset') : t('credentials_modal.title_created')}
            </h2>
            <p className="text-xs text-gray-400">
              {isReset ? t('credentials_modal.subtitle_reset') : t('credentials_modal.subtitle_created')}
            </p>
          </div>
          <button
            onClick={onClose}
            className="ml-auto p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          {/* Aviso */}
          <div className="flex items-start gap-3 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
            <AlertTriangle size={16} className="text-amber-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-300 leading-relaxed">
              {t('credentials_modal.warning')}
            </p>
          </div>

          {/* Credencial: Email */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wide">{t('credentials_modal.email_label')}</label>
            <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5">
              <span className="flex-1 text-sm text-white font-mono">{email}</span>
              <button
                onClick={() => copyToClipboard(email, 'email')}
                className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors flex-shrink-0"
                title={t('credentials_modal.copy_email')}
              >
                {copiedField === 'email' ? (
                  <CheckCheck size={16} className="text-emerald-400" />
                ) : (
                  <Copy size={16} />
                )}
              </button>
            </div>
          </div>

          {/* Credencial: Senha temporária */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wide">{t('credentials_modal.temp_password_label')}</label>
            <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5">
              <span className="flex-1 text-base text-emerald-300 font-mono font-bold tracking-widest">{tempPassword}</span>
              <button
                onClick={() => copyToClipboard(tempPassword, 'password')}
                className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors flex-shrink-0"
                title={t('credentials_modal.copy_password')}
              >
                {copiedField === 'password' ? (
                  <CheckCheck size={16} className="text-emerald-400" />
                ) : (
                  <Copy size={16} />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 pb-5">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors"
          >
            {t('credentials_modal.understood')}
          </button>
        </div>
      </div>
    </div>
  );
}
