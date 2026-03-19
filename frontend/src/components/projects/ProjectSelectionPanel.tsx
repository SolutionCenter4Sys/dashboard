import type { RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Search, X } from 'lucide-react';
import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';

interface ProjectSelectionPanelProject {
    id: string;
    nome_projeto: string;
    cliente_id: string;
    fase: string;
}

interface ProjectSelectionPanelClient {
    id: string;
    nome: string;
}

interface ProjectSelectionPanelProps {
    isOpen: boolean;
    isDashboardMode: boolean;
    panelPos: { top: number; left: number };
    panelRef: RefObject<HTMLDivElement | null>;
    searchTerm: string;
    selectedClientId: string;
    selectedFase: string;
    clients: ProjectSelectionPanelClient[];
    categories: string[];
    filteredProjects: ProjectSelectionPanelProject[];
    selectedProjectIds: string[];
    activeProjectId: string | null;
    onClose: () => void;
    onSearchChange: (value: string) => void;
    onClientChange: (value: string) => void;
    onFaseChange: (value: string) => void;
    onSelectAllProjects: () => void;
    onToggleProject: (projectId: string) => void;
    onSelectSingleProject: (projectId: string) => void;
}

export function ProjectSelectionPanel({
    isOpen,
    isDashboardMode,
    panelPos,
    panelRef,
    searchTerm,
    selectedClientId,
    selectedFase,
    clients,
    categories,
    filteredProjects,
    selectedProjectIds,
    activeProjectId,
    onClose,
    onSearchChange,
    onClientChange,
    onFaseChange,
    onSelectAllProjects,
    onToggleProject,
    onSelectSingleProject,
}: ProjectSelectionPanelProps) {
    const { t } = useTranslation();

    if (!isOpen) return null;

    return createPortal(
        <div
            ref={panelRef}
            className="project-filter-panel fixed w-[500px] border border-[var(--card-border)] rounded-2xl shadow-2xl z-[85]"
            style={{ top: panelPos.top, left: panelPos.left }}
        >
            <div className="project-filter-panel__header p-5 border-b border-[var(--card-border)] flex items-center justify-between">
                <h3 className="font-bold text-[var(--text-primary)] text-lg">
                    {isDashboardMode ? t('project_dropdown.comparative_filter') : t('project_dropdown.select_project_title')}
                </h3>
                <button
                    onClick={onClose}
                    className="p-2 rounded-xl hover:bg-[var(--surface)] transition-colors text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                    <X size={18} />
                </button>
            </div>

            <div className="project-filter-panel__body p-4 space-y-3 border-b border-[var(--card-border)]">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" size={16} />
                    <input
                        type="text"
                        placeholder={t('project_dropdown.search_placeholder')}
                        value={searchTerm}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="project-filter-input w-full rounded-xl pl-10 pr-4 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500/40 transition-all placeholder:text-[var(--text-secondary)]"
                        autoFocus
                    />
                </div>

                <div className="grid grid-cols-2 gap-2">
                    <select
                        value={selectedClientId}
                        onChange={(e) => onClientChange(e.target.value)}
                        className="project-filter-input rounded-xl px-3 py-2 text-xs font-medium appearance-none outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500/40 text-[var(--text-primary)] transition-all cursor-pointer"
                    >
                        <option value="all">{t('common.all_clients')}</option>
                        {clients.map((client) => (
                            <option key={client.id} value={client.id}>
                                {client.nome}
                            </option>
                        ))}
                    </select>
                    <select
                        value={selectedFase}
                        onChange={(e) => onFaseChange(e.target.value)}
                        className="project-filter-input rounded-xl px-3 py-2 text-xs font-medium appearance-none outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500/40 text-[var(--text-primary)] transition-all cursor-pointer"
                    >
                        <option value="all">{t('project_dropdown.all_phases')}</option>
                        {categories.map((category) => (
                            <option key={category} value={category}>
                                {category}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="project-filter-panel__list max-h-[400px] overflow-y-auto p-3 custom-scrollbar">
                {filteredProjects.length === 0 ? (
                    <div className="text-center py-12 text-[var(--text-secondary)] text-sm">
                        {t('project_dropdown.no_project_found')}
                    </div>
                ) : (
                    <div className="space-y-2">
                        {isDashboardMode ? (
                            <button
                                onClick={onSelectAllProjects}
                                className={clsx(
                                    'w-full text-left p-3 rounded-xl border transition-all',
                                    selectedProjectIds.length === 0
                                        ? 'bg-gradient-to-r from-orange-500 to-pink-600 border-orange-500/50 text-white'
                                        : 'bg-[var(--input-bg)] border-[var(--input-border)] text-[var(--text-primary)] hover:border-orange-500/40'
                                )}
                            >
                                <div className="flex items-center gap-3">
                                    <span className="font-semibold text-sm">Todos os Projetos</span>
                                </div>
                            </button>
                        ) : null}
                        {filteredProjects.map((project) => {
                            const client = clients.find((c) => c.id === project.cliente_id);
                            const isActive = isDashboardMode
                                ? selectedProjectIds.includes(project.id)
                                : project.id === activeProjectId;

                            return (
                                <button
                                    key={project.id}
                                    onClick={() => (
                                        isDashboardMode
                                            ? onToggleProject(project.id)
                                            : onSelectSingleProject(project.id)
                                    )}
                                    className={clsx(
                                        'w-full text-left p-4 rounded-xl border transition-all group',
                                        isActive
                                            ? 'bg-gradient-to-r from-orange-500 to-pink-600 border-orange-500/50 shadow-lg shadow-orange-500/20'
                                            : 'bg-[var(--input-bg)] border-[var(--input-border)] hover:border-orange-500/40'
                                    )}
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex-1 min-w-0">
                                            <div className={clsx(
                                                'font-bold text-sm truncate',
                                                isActive ? 'text-white' : 'text-[var(--text-primary)]'
                                            )}>
                                                {project.nome_projeto}
                                            </div>
                                            <div className={clsx(
                                                'text-xs truncate mt-0.5',
                                                isActive ? 'text-white/80' : 'text-[var(--text-secondary)]'
                                            )}>
                                                {client?.nome}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            {isDashboardMode ? (
                                                <span className={clsx(
                                                    'w-4 h-4 rounded border-2',
                                                    isActive ? 'border-white bg-white/30' : 'border-white/40'
                                                )} />
                                            ) : (
                                                <span className={clsx(
                                                    'w-4 h-4 rounded-full border-2',
                                                    isActive ? 'border-white bg-white/40' : 'border-white/40'
                                                )} />
                                            )}
                                            <span className={clsx(
                                                'text-[10px] font-bold px-2.5 py-1 rounded-lg border tracking-wide',
                                                isActive
                                                    ? 'bg-white/20 border-white/30 text-white'
                                                    : project.fase === 'Execução'
                                                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
                                                        : project.fase === 'Planejamento'
                                                            ? 'bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-400'
                                                            : 'bg-blue-500/15 border-blue-500/30 text-blue-700 dark:text-blue-400'
                                            )}>
                                                {project.fase}
                                            </span>
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            <div className="project-filter-panel__footer p-4 border-t border-[var(--card-border)]">
                <div className="text-xs text-[var(--text-secondary)] text-center font-medium">
                    {isDashboardMode
                        ? t('project_dropdown.projects_in_view_count', {
                            count: selectedProjectIds.length === 0 ? filteredProjects.length : selectedProjectIds.length,
                        })
                        : t('project_dropdown.projects_available_count', { count: filteredProjects.length })}
                </div>
            </div>
        </div>,
        document.body
    );
}
