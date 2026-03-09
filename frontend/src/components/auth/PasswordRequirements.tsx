import { useTranslation } from 'react-i18next';

interface PasswordRequirementsProps {
    password: string;
}

function RequirementItem({ met, label }: { met: boolean; label: string }) {
    return (
        <li className="flex items-center gap-2">
            <div className={`w-1 h-1 rounded-full ${met ? 'bg-emerald-500' : 'bg-gray-600'}`} />
            {label}
        </li>
    );
}

export function PasswordRequirements({ password }: PasswordRequirementsProps) {
    const { t } = useTranslation();

    return (
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
            <p className="text-xs font-semibold text-blue-400 mb-2">
                {t('change_password_page.requirements_title')}
            </p>
            <ul className="space-y-1 text-xs text-gray-400">
                <RequirementItem met={password.length >= 8} label={t('change_password_page.requirement_min_length')} />
                <RequirementItem met={/[A-Z]/.test(password)} label={t('change_password_page.requirement_uppercase')} />
                <RequirementItem met={/[a-z]/.test(password)} label={t('change_password_page.requirement_lowercase')} />
                <RequirementItem met={/[0-9]/.test(password)} label={t('change_password_page.requirement_number')} />
                <RequirementItem met={/[!@#$%^&*(),.?":{}|<>]/.test(password)} label={t('change_password_page.requirement_special_char')} />
            </ul>
        </div>
    );
}
