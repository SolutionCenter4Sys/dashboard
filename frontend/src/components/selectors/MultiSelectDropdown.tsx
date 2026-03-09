import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

interface MultiSelectDropdownOption {
    id: string;
    label: string;
    description?: string;
}

interface MultiSelectDropdownProps {
    icon: ReactNode;
    label: string;
    accentClassName: string;
    panelWidthClassName: string;
    options: MultiSelectDropdownOption[];
    selectedIds: string[];
    onToggle: (id: string) => void;
}

export function MultiSelectDropdown({
    icon,
    label,
    accentClassName,
    panelWidthClassName,
    options,
    selectedIds,
    onToggle,
}: MultiSelectDropdownProps) {
    return (
        <div className="relative group">
            <div className={`flex items-center gap-2 bg-[var(--input-bg)]/30 border border-[var(--input-border)] rounded-xl px-3 py-1.5 cursor-pointer transition-all ${accentClassName}`}>
                {icon}
                <span className="text-sm font-medium text-[var(--text-primary)] min-w-[100px]">
                    {label}
                </span>
                <ChevronDown size={14} className="text-[var(--text-secondary)]" />
            </div>

            <div className={`ui-dropdown-panel absolute top-full left-0 mt-2 ${panelWidthClassName} p-2 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50`}>
                <div className="max-h-60 overflow-y-auto">
                    {options.map((option) => (
                        <label
                            key={option.id}
                            className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[var(--surface)] cursor-pointer transition-colors"
                        >
                            <input
                                type="checkbox"
                                checked={selectedIds.includes(option.id)}
                                onChange={() => onToggle(option.id)}
                                className="w-4 h-4 rounded border-[var(--input-border)]"
                            />
                            <div className="flex-1">
                                <div className="text-sm text-[var(--text-primary)] font-medium">
                                    {option.label}
                                </div>
                                {option.description && (
                                    <div className="text-xs text-[var(--text-secondary)]">
                                        {option.description}
                                    </div>
                                )}
                            </div>
                        </label>
                    ))}
                </div>
            </div>
        </div>
    );
}
