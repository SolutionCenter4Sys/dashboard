import { Search, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Client } from '../../types';

interface ProjectSelectorFiltersProps {
    searchTerm: string;
    selectedClientId: string;
    selectedFase: string;
    clients: Client[];
    categories: string[];
    onSearchTermChange: (value: string) => void;
    onSelectedClientIdChange: (value: string) => void;
    onSelectedFaseChange: (value: string) => void;
}

export function ProjectSelectorFilters({
    searchTerm,
    selectedClientId,
    selectedFase,
    clients,
    categories,
    onSearchTermChange,
    onSelectedClientIdChange,
    onSelectedFaseChange,
}: ProjectSelectorFiltersProps) {
    const { t } = useTranslation();

    return (
        <div className="p-6 bg-[var(--surface)] border-b border-[var(--card-border)] flex flex-col gap-4">
            <div className="relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] group-focus-within:text-orange-500 transition-colors" size={20} />
                <input
                    type="text"
                    placeholder={t('project_selector.search_placeholder')}
                    value={searchTerm}
                    onChange={(e) => onSearchTermChange(e.target.value)}
                    className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-2xl pl-12 pr-4 py-3.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-orange-500/50 transition-all font-bold placeholder:text-[var(--text-secondary)]"
                    autoFocus
                />
            </div>

            <div className="flex gap-3">
                <div className="flex-1 relative">
                    <select
                        value={selectedClientId}
                        onChange={(e) => onSelectedClientIdChange(e.target.value)}
                        className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-xl px-4 py-2.5 text-xs font-semibold appearance-none outline-none focus:border-orange-500/50 text-[var(--text-primary)]"
                    >
                        <option value="all">{t('common.all_clients')}</option>
                        {clients.map((client) => (
                            <option key={client.id} value={client.id} className="bg-[#1a1c24]">
                                {client.nome}
                            </option>
                        ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none" size={14} />
                </div>

                <div className="flex-1 relative">
                    <select
                        value={selectedFase}
                        onChange={(e) => onSelectedFaseChange(e.target.value)}
                        className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-xl px-4 py-2.5 text-xs font-semibold appearance-none outline-none focus:border-orange-500/50 text-[var(--text-primary)]"
                    >
                        <option value="all">{t('project_dropdown.all_phases')}</option>
                        {categories.map((category) => (
                            <option key={category} value={category} className="bg-[#1a1c24]">
                                {category}
                            </option>
                        ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none" size={14} />
                </div>
            </div>
        </div>
    );
}
