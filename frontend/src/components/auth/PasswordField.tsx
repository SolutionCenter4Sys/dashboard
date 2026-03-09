import { Lock, Eye, EyeOff } from 'lucide-react';

interface PasswordFieldProps {
    label: string;
    placeholder: string;
    value: string;
    visible: boolean;
    onChange: (value: string) => void;
    onToggleVisibility: () => void;
}

export function PasswordField({
    label,
    placeholder,
    value,
    visible,
    onChange,
    onToggleVisibility,
}: PasswordFieldProps) {
    return (
        <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-400 tracking-wide ml-1">
                {label}
            </label>
            <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-orange-500 transition-colors" size={18} />
                <input
                    type={visible ? 'text' : 'password'}
                    required
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="w-full bg-white/[0.05] border border-white/10 rounded-xl py-3 pl-12 pr-12 text-white placeholder:text-gray-600 focus:outline-none focus:border-orange-500/50 focus:bg-white/[0.08] transition-all"
                    placeholder={placeholder}
                />
                <button
                    type="button"
                    onClick={onToggleVisibility}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                >
                    {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
            </div>
        </div>
    );
}
