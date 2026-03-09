import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { useTranslation } from 'react-i18next';
import { ProjectSelectorFilters } from './selectors/ProjectSelectorFilters';
import { ProjectSelectorList } from './selectors/ProjectSelectorList';

interface ProjectSelectorProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (projectId: string) => void;
}

export function ProjectSelector({ isOpen, onClose, onSelect }: ProjectSelectorProps) {
    const { t } = useTranslation();
    const { clients, projects } = useData();
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedClientId, setSelectedClientId] = useState<string>('all');
    const [selectedFase, setSelectedFase] = useState<string>('all');
    const [selectedId, setSelectedId] = useState<string | null>(null);

    if (!isOpen) return null;

    const filteredProjects = projects.filter(p => {
        const matchesSearch = p.nome_projeto.toLowerCase().includes(searchTerm.toLowerCase()) ||
            clients.find(c => c.id === p.cliente_id)?.nome.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesClient = selectedClientId === 'all' || p.cliente_id === selectedClientId;
        const matchesFase = selectedFase === 'all' || p.fase === selectedFase;

        return matchesSearch && matchesClient && matchesFase;
    });

    const categories = Array.from(new Set(projects.map(p => p.fase))).filter(Boolean);

    const handleConfirm = () => {
        if (selectedId) {
            onSelect(selectedId);
            onClose();
        }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
        if (e.key === 'Enter' && selectedId) handleConfirm();
    };

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-md animate-in fade-in duration-300 p-4"
            onClick={onClose}
        >
            <div
                className="bg-[var(--card-bg)] border border-[var(--card-border)] w-full max-w-3xl max-h-[90vh] overflow-hidden rounded-[2.5rem] shadow-2xl animate-in slide-in-from-bottom-8 duration-500 flex flex-col relative text-[var(--text-primary)]"
                onClick={(e) => e.stopPropagation()}
                onKeyDown={handleKeyDown}
            >
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 to-pink-600" />

                {/* Header */}
                <div className="flex items-center justify-between p-8 border-b border-[var(--card-border)]">
                    <div>
                        <h2 className="text-3xl font-bold text-[var(--text-primary)] tracking-tight">
                            {t('project_selector.title')}
                        </h2>
                        <p className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide mt-2 italic">
                            {t('project_selector.subtitle')}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-3 hover:bg-white/5 rounded-full transition-all text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent hover:border-[var(--card-border)]"
                    >
                        <X size={24} />
                    </button>
                </div>

                <ProjectSelectorFilters
                    searchTerm={searchTerm}
                    selectedClientId={selectedClientId}
                    selectedFase={selectedFase}
                    clients={clients}
                    categories={categories}
                    onSearchTermChange={setSearchTerm}
                    onSelectedClientIdChange={setSelectedClientId}
                    onSelectedFaseChange={setSelectedFase}
                />

                <ProjectSelectorList
                    clients={clients}
                    projects={filteredProjects}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                    onConfirm={handleConfirm}
                />

                {/* Footer */}
                <div className="flex items-center justify-between p-8 bg-[var(--surface)] border-t border-[var(--card-border)]">
                    <div className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide">
                        {t('project_dropdown.projects_available_count', { count: filteredProjects.length })}
                    </div>
                    <div className="flex gap-4">
                        <button
                            onClick={onClose}
                            className="px-6 py-3 rounded-2xl text-xs font-semibold tracking-wide text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5 transition-all"
                        >
                            {t('common.cancel')}
                        </button>
                        <button
                            onClick={handleConfirm}
                            disabled={!selectedId}
                            className="px-10 py-3 rounded-2xl text-xs font-semibold tracking-wide bg-gradient-to-r from-orange-500 to-pink-600 text-white hover:from-orange-600 hover:to-pink-700 disabled:opacity-20 disabled:cursor-not-allowed transition-all shadow-xl shadow-orange-500/30 active:scale-95"
                        >
                            {t('project_selector.confirm_selection')}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
