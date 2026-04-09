import { useState, useRef, useEffect } from 'react';
import { X, Save, Plus, Check, ChevronDown, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { clsx } from 'clsx';
import { useData } from '../../contexts/DataContext';
import { PHASE_LABELS } from '../../utils/projectPhases';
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
    const { addClient } = useData();

    const initialClientId = editingProject?.cliente_id ?? clients[0]?.id ?? '';
    const initialClientName = clients.find(c => c.id === initialClientId)?.nome ?? '';

    const [clientSearch, setClientSearch] = useState(initialClientName);
    const [selectedClientId, setSelectedClientId] = useState(initialClientId);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [newClientCnpj, setNewClientCnpj] = useState('');
    const [isCreatingClient, setIsCreatingClient] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const dropdownRef = useRef<HTMLDivElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);

    // Reset state when modal opens/closes or editing project changes
    useEffect(() => {
        if (isOpen) {
            const cId = editingProject?.cliente_id ?? clients[0]?.id ?? '';
            const cName = clients.find(c => c.id === cId)?.nome ?? '';
            setSelectedClientId(cId);
            setClientSearch(cName);
            setDropdownOpen(false);
            setShowCreateForm(false);
            setNewClientCnpj('');
        }
    }, [isOpen, editingProject, clients]);

    // Click outside to close dropdown
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setDropdownOpen(false);
                // Revert search to selected client name if no selection confirmed
                const selected = clients.find(c => c.id === selectedClientId);
                if (selected) setClientSearch(selected.nome);
            }
        };
        if (dropdownOpen) document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [dropdownOpen, selectedClientId, clients]);

    if (!isOpen) return null;

    const filteredClients = clients.filter(c =>
        c.nome.toLowerCase().includes(clientSearch.toLowerCase())
    );
    const exactMatch = clients.some(c =>
        c.nome.toLowerCase() === clientSearch.toLowerCase()
    );
    const canCreate = clientSearch.trim().length >= 2 && !exactMatch;

    const handleSelectClient = (client: Client) => {
        setSelectedClientId(client.id);
        setClientSearch(client.nome);
        setDropdownOpen(false);
        setShowCreateForm(false);
    };

    const handleCreateClient = async () => {
        if (!clientSearch.trim()) return;
        setIsCreatingClient(true);
        try {
            const created = await addClient({ nome: clientSearch.trim(), cnpj: newClientCnpj.trim() });
            if (created) {
                setSelectedClientId(created.id);
                setClientSearch(created.nome);
                setShowCreateForm(false);
                setNewClientCnpj('');
                setDropdownOpen(false);
            }
        } finally {
            setIsCreatingClient(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!selectedClientId) return;
        setIsSubmitting(true);
        try {
            const formData = new FormData(e.currentTarget);
            await onSubmit({
                nome_projeto: formData.get('nome') as string,
                cliente_id: selectedClientId,
                fase: formData.get('fase') as string,
                data_inicio: formData.get('data_inicio') as string,
                data_fim: formData.get('data_fim') as string,
                uat_aprovado: formData.get('uat') === 'on',
                qtd_replanejamento: parseInt(formData.get('replan') as string) || 0,
            } as Omit<Project, 'id'>);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-[var(--card-bg)] border border-[var(--card-border)] rounded-[2.5rem] p-10 w-full max-w-lg shadow-2xl relative overflow-hidden text-[var(--text-primary)]">
                <div className="absolute top-0 left-0 w-full h-1 bg-orange-500/70" />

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

                <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-6">
                    {/* Project name */}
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

                    {/* Client — combobox with create */}
                    <div className="col-span-2" ref={dropdownRef}>
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide mb-2 block">
                            {t('projects_page.associated_client')}
                        </label>

                        {/* Search input */}
                        <div className="relative">
                            <input
                                ref={searchRef}
                                type="text"
                                value={clientSearch}
                                onChange={e => {
                                    setClientSearch(e.target.value);
                                    setSelectedClientId('');
                                    setDropdownOpen(true);
                                    setShowCreateForm(false);
                                }}
                                onFocus={() => setDropdownOpen(true)}
                                placeholder="Buscar ou criar cliente..."
                                className={clsx(
                                    "w-full bg-[var(--input-bg)] border rounded-2xl px-5 py-3.5 pr-11 text-[var(--text-primary)] outline-none focus:ring-2 focus:ring-orange-500/40 transition-all font-bold placeholder:font-normal placeholder:text-[var(--text-secondary)]/50",
                                    selectedClientId ? "border-orange-500/50" : "border-[var(--input-border)]"
                                )}
                            />
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-1.5 pointer-events-none">
                                {selectedClientId && <Check size={15} className="text-orange-500" />}
                                <ChevronDown size={15} className={clsx("text-[var(--text-secondary)] transition-transform", dropdownOpen && "rotate-180")} />
                            </div>

                            {/* Dropdown */}
                            {dropdownOpen && (
                                <div className="absolute top-full left-0 right-0 mt-1 bg-[var(--surface)] border border-[var(--card-border)] rounded-2xl shadow-xl z-50 overflow-hidden max-h-52 overflow-y-auto">
                                    {filteredClients.length > 0 ? (
                                        filteredClients.map(client => (
                                            <button
                                                key={client.id}
                                                type="button"
                                                onClick={() => handleSelectClient(client)}
                                                className={clsx(
                                                    "w-full text-left px-4 py-3 text-sm font-semibold flex items-center justify-between gap-2 transition-colors",
                                                    client.id === selectedClientId
                                                        ? "bg-orange-500/10 text-orange-500"
                                                        : "text-[var(--text-primary)] hover:bg-white/5"
                                                )}
                                            >
                                                <span>{client.nome}</span>
                                                {client.id === selectedClientId && <Check size={14} />}
                                            </button>
                                        ))
                                    ) : (
                                        <div className="px-4 py-3 text-sm text-[var(--text-secondary)]">
                                            Nenhum cliente encontrado.
                                        </div>
                                    )}

                                    {/* Create option */}
                                    {canCreate && (
                                        <button
                                            type="button"
                                            onClick={() => { setShowCreateForm(true); setDropdownOpen(false); }}
                                            className="w-full text-left px-4 py-3 text-sm font-bold text-orange-500 hover:bg-orange-500/10 flex items-center gap-2 border-t border-[var(--card-border)] transition-colors"
                                        >
                                            <Plus size={15} />
                                            Criar cliente "{clientSearch.trim()}"
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Inline create form */}
                        {showCreateForm && (
                            <div className="mt-3 p-4 bg-orange-500/5 border border-orange-500/20 rounded-2xl flex flex-col gap-3">
                                <p className="text-xs font-bold text-orange-500 uppercase tracking-wide">Novo cliente: "{clientSearch.trim()}"</p>
                                <input
                                    type="text"
                                    value={newClientCnpj}
                                    onChange={e => setNewClientCnpj(e.target.value)}
                                    placeholder="CNPJ (opcional)"
                                    className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-xl px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:ring-2 focus:ring-orange-500/30 font-mono"
                                />
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={handleCreateClient}
                                        disabled={isCreatingClient}
                                        className="flex-1 bg-orange-500 hover:bg-orange-400 text-white text-sm font-bold py-2 rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                                    >
                                        {isCreatingClient ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                                        Criar e selecionar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => { setShowCreateForm(false); setClientSearch(clients.find(c => c.id === selectedClientId)?.nome ?? ''); }}
                                        className="px-4 py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--card-border)] rounded-xl transition-colors"
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Hidden required input to enforce selection */}
                        <input type="hidden" name="cliente_id" value={selectedClientId} required />
                        {!selectedClientId && clientSearch && (
                            <p className="text-xs text-orange-400 mt-1.5 font-semibold">
                                Selecione um cliente da lista ou crie um novo.
                            </p>
                        )}
                    </div>

                    {/* Dates */}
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

                    {/* Phase & Replans */}
                    <div>
                        <label className="text-xs font-semibold text-[var(--text-secondary)] tracking-wide mb-2 block">
                            {t('projects_page.current_phase')}
                        </label>
                        <select
                            name="fase"
                            defaultValue={editingProject?.fase || 'Planejamento'}
                            className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-2xl px-5 py-3.5 text-[var(--text-primary)] outline-none font-bold appearance-none"
                        >
                            {PHASE_LABELS.map(fase => (
                                <option key={fase} value={fase} className="bg-[var(--surface)]">{fase}</option>
                            ))}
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

                    {/* UAT */}
                    <div className="col-span-2 py-2 flex items-center gap-3">
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" name="uat" className="sr-only peer" defaultChecked={editingProject?.uat_aprovado} />
                            <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-500" />
                            <span className="ml-3 text-sm font-semibold text-[var(--text-secondary)] tracking-wide">
                                {t('projects_page.uat_approved')}
                            </span>
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={!selectedClientId || isSubmitting}
                        className="col-span-2 ui-btn-primary py-4 font-semibold tracking-wide mt-4 active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
                        {t('projects_page.save_project')}
                    </button>
                </form>
            </div>
        </div>
    );
}
