import { useTranslation } from 'react-i18next';
import { clsx } from 'clsx';

const LANGUAGES = [
    { code: 'pt', label: 'PT', icon: '/assets/flags/br.svg' },
    { code: 'en', label: 'EN', icon: '/assets/flags/us.svg' },
    { code: 'es', label: 'PT-PT', icon: '/assets/flags/pt.svg' },
];

export function LangSwitcher({ isCollapsed }: { isCollapsed?: boolean }) {
    const { i18n } = useTranslation();

    return (
        <div className={clsx(
            "flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/5",
            isCollapsed ? "flex-col" : "flex-row"
        )}>
            {LANGUAGES.map(lang => (
                <button
                    key={lang.code}
                    onClick={() => i18n.changeLanguage(lang.code)}
                    className={clsx(
                        "flex items-center justify-center p-1 rounded-lg transition-all duration-300 hover:scale-110",
                        i18n.language === lang.code
                            ? "bg-blue-600/20 ring-1 ring-blue-500/30 shadow-glow"
                            : "grayscale opacity-50 hover:grayscale-0 hover:opacity-100"
                    )}
                    title={lang.label}
                >
                    <img
                        src={lang.icon}
                        alt={lang.label}
                        className="w-8 h-8 rounded-full object-cover shadow-sm"
                    />
                </button>
            ))}
        </div>
    );
}
