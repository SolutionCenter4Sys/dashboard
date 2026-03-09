import { X, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Client, Project } from '../../types';

interface ProjectFormModalProps {
    isOpen: boolean;
    editingProject: Project | null;
    clients: Client[];
    onClose: () => void;
    onSubmit: (data: Omit<Project, 'id'>) => Promise<void>;
}

export function ProjectFormModal({
    isOpen,
    editingProject,
    clients,
    onClose,
    onSubmit,
}: ProjectFormModalProps) {
    const { t } = useTranslation();

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-[var(--card-bg)] border border-[var(--card-border)] rounded-[2.5rem] p-10 w-full max-w-lg shadow-2xl relative overflow-hidden text-[var(--text-primary)]">
                <div className="absolute top-0 left-0 w-full h-1 bg-blue-500/70" />

                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight">
                            {editingProject ? t('projects_page.edit_project') : t('projects_page.new_project')}
                        </h2>
                        <p className="text-sm text-[var(--text-secondary)] font-medium opacity-80">
                            {t('projects_page.project_technical_settings')}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-white/10 rounded-full transition-all text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                        <X size={24} />
                    </button>
                </div>

                <form
                    onSubmit={async (e: React.FormEvent<HTMLFormElement>) => {
                        e.preventDefault();
                        const formData = new FormData(e.currentTarget);
                        await onSubmit({
                            nome_projeto: formData.get('nome') as string,
                            cliente_id: formData.get('cliente_id') as string,
                            fase: formData.get('fase') as string,
                            data_inicio: formData.get('data_inicio') as string,
                            data_fim: formData.get('data_fim') as string,
                            uat_aprovado: formData.get('uat') === 'on',
                            qtd_replanejamento: parseInt(formData.get('replan') as string) || 0,
                        } as Omit<Project, 'id'>);
                    }}
                    className="grid grid-cols-2 gap-6"
                >
                    <div className="col-span-2">
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide mb-2 block">
                            {t('projects_page.project_name')}
                        </label>
                        <input
                            name="nome"
                            defaultValue={editingProject?.nome_projeto}
                            required
                            className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-2xl px-5 py-3.5 text-[var(--text-primary)] outline-none focus:ring-2 focus:ring-orange-500/40 transition-all font-bold placeholder:text-[var(--text-secondary)]/60"
                            placeholder={t('projects_page.project_name_example')}
                        />
                    </div>
                    <div className="col-span-2">
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide mb-2 block">
                            {t('projects_page.associated_client')}
                        </label>
                        <select
                            name="cliente_id"
                            defaultValue={editingProject?.cliente_id}
                            required
                            className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-2xl px-5 py-3.5 text-[var(--text-primary)] outline-none focus:ring-2 focus:ring-orange-500/40 transition-all font-bold appearance-none"
                        >
                            {clients.map((client) => (
                                <option key={client.id} value={client.id} className="bg-[#1a1c24]">
                                    {client.nome}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide mb-2 block">
                            {t('projects_page.start_date')}
                        </label>
                        <input
                            type="date"
                            name="data_inicio"
                            defaultValue={editingProject?.data_inicio}
                            required
                            className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-2xl px-5 py-3.5 text-[var(--text-primary)] outline-none font-bold"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide mb-2 block">
                            {t('projects_page.delivery_date')}
                        </label>
                        <input
                            type="date"
                            name="data_fim"
                            defaultValue={editingProject?.data_fim}
                            required
                            className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-2xl px-5 py-3.5 text-[var(--text-primary)] outline-none font-bold"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide mb-2 block">
                            {t('projects_page.current_phase')}
                        </label>
                        <select
                            name="fase"
                            defaultValue={editingProject?.fase || 'Planejamento'}
                            className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-2xl px-5 py-3.5 text-[var(--text-primary)] outline-none font-bold appearance-none"
                        >
                            <option className="bg-[#1a1c24]">Planejamento</option>
                            <option className="bg-[#1a1c24]">Execução</option>
                            <option className="bg-[#1a1c24]">Concluído</option>
                            <option className="bg-[#1a1c24]">Pausado</option>
                            <option className="bg-[#1a1c24]">Cancelado</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide mb-2 block">
                            {t('projects_page.replans')}
                        </label>
                        <input
                            type="number"
                            name="replan"
                            defaultValue={editingProject?.qtd_replanejamento || 0}
                            className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-2xl px-5 py-3.5 text-[var(--text-primary)] outline-none font-bold"
                        />
                    </div>
                    <div className="col-span-2 py-2 flex items-center gap-3">
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" name="uat" className="sr-only peer" defaultChecked={editingProject?.uat_aprovado} />
                            <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
                            <span className="ml-3 text-sm font-semibold text-[var(--text-secondary)] tracking-wide">
                                {t('projects_page.uat_approved')}
                            </span>
                        </label>
                    </div>
                    <button
                        type="submit"
                        className="col-span-2 ui-btn-primary py-4 font-semibold tracking-wide mt-4 active:scale-95 flex items-center justify-center gap-2"
                    >
                        <Save size={20} /> {t('projects_page.save_project')}
                    </button>
                </form>
            </div>
        </div>
    );
}
