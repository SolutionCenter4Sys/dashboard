import { Search } from 'lucide-react';

interface StandardSearchInputProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
}

export function StandardSearchInput({
    value,
    onChange,
    placeholder = 'Pesquisar...',
    className = '',
}: StandardSearchInputProps) {
    return (
        <div className={`relative min-w-[260px] ${className}`}>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" size={17} />
            <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--text-primary)] pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:border-blue-500/50 transition-all text-sm"
            />
        </div>
    );
}
