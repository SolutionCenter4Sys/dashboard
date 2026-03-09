import { useState } from 'react';
import { Accessibility, Minus, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
// import { clsx } from 'clsx';

export function AccessibilityWidget() {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [fontSize, setFontSize] = useState(100); // Percentage
    // const [highContrast, setHighContrast] = useState(false); // Future implementation

    const updateFontSize = (delta: number) => {
        const newSize = Math.max(80, Math.min(150, fontSize + delta));
        setFontSize(newSize);
        document.documentElement.style.fontSize = `${newSize}%`; // This affects rem units
    };

    return (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-4">
            {isOpen && (
                <div className="bg-[var(--sidebar-bg)] backdrop-blur-xl border border-[var(--sidebar-border)] p-4 rounded-xl shadow-2xl animate-in slide-in-from-right-10 w-64 flex flex-col gap-4">
                    <h3 className="text-[var(--text-primary)] font-semibold flex items-center gap-2">
                        <Accessibility size={18} />
                        {t('accessibility_widget.title')}
                    </h3>

                    <div className="space-y-2">
                        <label className="text-xs text-[var(--text-secondary)] tracking-wide font-semibold">{t('accessibility_widget.font_size')}</label>
                        <div className="flex items-center justify-between bg-[var(--surface)] rounded-lg p-1">
                            <button
                                onClick={() => updateFontSize(-10)}
                                className="p-2 hover:bg-blue-500/10 rounded text-[var(--text-secondary)] hover:text-blue-500"
                            >
                                <Minus size={16} />
                            </button>
                            <span className="text-[var(--text-primary)] font-mono text-sm">{fontSize}%</span>
                            <button
                                onClick={() => updateFontSize(10)}
                                className="p-2 hover:bg-blue-500/10 rounded text-[var(--text-secondary)] hover:text-blue-500"
                            >
                                <Plus size={16} />
                            </button>
                        </div>
                    </div>

                    <div className="space-y-2 opacity-50 cursor-not-allowed">
                        <label className="text-xs text-[var(--text-secondary)] tracking-wide font-semibold">{t('accessibility_widget.high_contrast_coming_soon')}</label>
                        <div className="flex items-center gap-2">
                            <div className="w-full h-8 bg-[var(--surface)] rounded-lg border border-[var(--sidebar-border)]"></div>
                        </div>
                    </div>
                </div>
            )}

            <button
                onClick={() => setIsOpen(!isOpen)}
                className="bg-gradient-to-r from-orange-500 to-pink-600 hover:from-orange-600 hover:to-pink-700 text-white p-4 rounded-full shadow-lg shadow-orange-500/30 transition-transform hover:scale-110 active:scale-95"
            >
                <Accessibility size={24} />
            </button>
        </div>
    );
}
