import { Briefcase, Calendar, CheckCircle, Search } from 'lucide-react';
import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import type { Client, Project } from '../../types';

interface ProjectSelectorListProps {
    clients: Client[];
    projects: Project[];
    selectedId: string | null;
    onSelect: (projectId: string) => void;
    onConfirm: () => void;
}

export function ProjectSelectorList({
    clients,
    projects,
    selectedId,
    onSelect,
    onConfirm,
}: ProjectSelectorListProps) {
    const { t } = useTranslation();

    return (
        <div className="overflow-y-auto flex-1 p-6 custom-scrollbar bg-[var(--surface)]">
            <div className="grid grid-cols-1 gap-3">
                {projects.map((project) => (
                    <button
                        key={project.id}
                        onClick={() => onSelect(project.id)}
                        onDoubleClick={onConfirm}
                        className={clsx(
                            'w-full text-left p-5 rounded-2xl border transition-all relative group overflow-hidden',
                            selectedId === project.id
                                ? 'bg-gradient-to-r from-orange-500 to-pink-600 border-orange-400 shadow-[0_0_30px_rgba(249,115,22,0.25)]'
                                : 'bg-white/[0.03] border-[var(--card-border)] hover:bg-white/[0.08] hover:border-orange-400/30'
                        )}
                    >
                        <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <div
                                    className={clsx(
                                        'w-12 h-12 rounded-xl flex items-center justify-center transition-all',
                                        selectedId === project.id ? 'bg-white/20 text-white' : 'bg-blue-500/10 text-blue-400'
                                    )}
                                >
                                    <Briefcase size={24} />
                                </div>
                                <div>
                                    <h4
                                        className={clsx(
                                            'font-semibold text-lg tracking-tight',
                                            selectedId === project.id ? 'text-white' : 'text-[var(--text-primary)]'
                                        )}
                                    >
                                        {project.nome_projeto}
                                    </h4>
                                    <div className="flex items-center gap-3 mt-1">
                                        <span
                                            className={clsx(
                                                'text-[10px] font-semibold tracking-wide',
                                                selectedId === project.id ? 'text-white/80' : 'text-[var(--text-secondary)]'
                                            )}
                                        >
                                            {clients.find((client) => client.id === project.cliente_id)?.nome}
                                        </span>
                                        <span className={clsx('w-1 h-1 rounded-full', selectedId === project.id ? 'bg-white/40' : 'bg-[var(--text-secondary)]/40')} />
                                        <span
                                            className={clsx(
                                                'text-[9px] font-semibold px-2 py-0.5 rounded border tracking-wide',
                                                selectedId === project.id ? 'bg-white/20 border-white/20 text-white' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                                            )}
                                        >
                                            {project.fase}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-col items-end gap-2">
                                <div
                                    className={clsx(
                                        'flex items-center gap-2 text-[10px] font-semibold tracking-wide',
                                        selectedId === project.id ? 'text-white/80' : 'text-[var(--text-secondary)]'
                                    )}
                                >
                                    <Calendar size={12} />
                                    <span>{new Date(project.data_inicio).toLocaleDateString('pt-BR')}</span>
                                </div>
                                {selectedId === project.id ? (
                                    <CheckCircle size={24} className="text-white" />
                                ) : (
                                    <div className="w-6 h-6 rounded-full border-2 border-[var(--card-border)]" />
                                )}
                            </div>
                        </div>
                    </button>
                ))}
            </div>

            {projects.length === 0 && (
                <div className="text-center py-20 flex flex-col items-center gap-4 opacity-30">
                    <Search size={64} />
                    <p className="text-xl font-semibold tracking-wide">{t('project_selector.no_project_found')}</p>
                </div>
            )}
        </div>
    );
}
