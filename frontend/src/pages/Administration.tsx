import React, { useState, useEffect } from 'react';
import { supabase } from '../supabase';
import {
    apiCreateUser,
    apiUpdateUser,
} from '../services/api';
import { UserPlus, CheckCircle2, Plus, Pencil, Trash2, ChevronDown } from 'lucide-react';
import { CredentialsModal } from '../components/administration/CredentialsModal';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { clsx } from 'clsx';
import type { Client, Project } from '../types';
import { StandardSearchInput } from '../components/ui/StandardSearchInput';
import { useTranslation } from 'react-i18next';
import { ClientModal } from '../components/administration/ClientModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { toast } from 'sonner';
import { ProjectModal } from '../components/administration/ProjectModal';
import { CreateUserModal } from '../components/administration/CreateUserModal';
import { EditUserModal } from '../components/administration/EditUserModal';
import type { AdminProfile } from '../components/administration/EditUserModal';
import type { UserRole } from '../components/administration/CreateUserModal';

type Profile = AdminProfile;

interface EditUserData {
    email: string;
    role: Profile['role'];
    resetPassword?: boolean;
}

type AdminTab = 'users' | 'clients' | 'projects';

interface AdministrationProps {
    tab?: AdminTab;
}

export default function Administration({ tab = 'users' }: AdministrationProps) {
    const { t } = useTranslation();
    const activeTab = tab;
    const { profile: currentUserProfile } = useAuth();
    const {
        clients, projects,
        addClient, updateClient, deleteClient,
        addProject, updateProject,
    } = useData();

    const [tableOpen, setTableOpen] = useState(true);
    const [profiles, setProfiles] = useState<Profile[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);

    // Modal State
    const [isClientModalOpen, setIsClientModalOpen] = useState(false);
    const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
    const [isUserModalOpen, setIsUserModalOpen] = useState(false);
    const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);
    const [editingEntity, setEditingEntity] = useState<Client | Project | null>(null);
    const [editingUser, setEditingUser] = useState<Profile | null>(null);
    const [confirmDeleteClientId, setConfirmDeleteClientId] = useState<string | null>(null);
    const [credentialsModal, setCredentialsModal] = useState<{ email: string; tempPassword: string; isReset?: boolean } | null>(null);

    const isAdmin = currentUserProfile?.role === 'Admin';
    const isSupervisor = currentUserProfile?.role === 'Supervisor';

    useEffect(() => {
        if (activeTab === 'users') {
            fetchProfiles();
        }
    }, [activeTab]);

    // reset search when tab changes
    useEffect(() => {
        setSearchTerm('');
    }, [activeTab]);

    const fetchProfiles = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .order('email');

            if (error) throw error;
            setProfiles(data as Profile[]);
        } catch (err) {
            console.error('Error fetching profiles:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleEditUser = async (userData: EditUserData) => {
        if (!editingUser) return;

        setIsUpdating(true);
        try {
            const result = await apiUpdateUser(editingUser.id, {
                email: userData.email,
                currentEmail: editingUser.email,
                role: userData.role,
                resetPassword: userData.resetPassword,
            });

            fetchProfiles();
            setIsEditUserModalOpen(false);
            setEditingUser(null);

            if (result.newPassword) {
                // Mostrar modal com as novas credenciais (sem envio de e-mail)
                setCredentialsModal({ email: userData.email, tempPassword: result.newPassword, isReset: true });
            } else {
                toast.success(`Usuário atualizado: ${userData.email}`);
            }

        } catch (err: unknown) {
            console.error('❌ Erro ao editar usuário:', err);
            const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
            toast.error(`Erro ao editar usuário: ${errorMessage}`);
        } finally {
            setIsUpdating(false);
        }
    };


    const handleCreateUser = async (email: string, role: Profile['role']) => {
        setIsUpdating(true);
        try {
            const { tempPassword } = await apiCreateUser(email, role);

            fetchProfiles();
            setIsUserModalOpen(false);

            // Mostrar modal com as credenciais (sem envio de e-mail)
            setCredentialsModal({ email, tempPassword });

        } catch (err: unknown) {
            console.error('❌ Error creating user:', err);
            const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
            toast.error(`Erro ao criar usuário: ${errorMessage}`);
        } finally {
            setIsUpdating(false);
        }
    };

    const getRoleBadge = (role: string) => {
        const styles = {
            Admin: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
            Supervisor: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
            'User QA': 'bg-blue-500/10 text-blue-400 border-blue-500/20'
        };
        return styles[role as keyof typeof styles] || styles['User QA'];
    };

    const filteredProfiles = profiles.filter((p: Profile) => p.email.toLowerCase().includes(searchTerm.toLowerCase()));
    const filteredClients = clients.filter((c: Client) => c.nome.toLowerCase().includes(searchTerm.toLowerCase()));
    const filteredProjects = projects.filter((p: Project) => p.nome_projeto.toLowerCase().includes(searchTerm.toLowerCase()) ||
        clients.find((c: Client) => c.id === p.cliente_id)?.nome.toLowerCase().includes(searchTerm.toLowerCase()));

    return (
        <div className="ui-page ui-flat-shell font-sans">
            <div className="ui-page-header">
                <div>
                    <h1 className="ui-page-title">
                        {t('sidebar.admin')}
                    </h1>
                    <p className="ui-page-subtitle">{t('administration_page.subtitle')}</p>
                </div>
            </div>

            {/* Toolbar */}
            <div className="ui-page-header">
                <div className="flex items-center gap-3 flex-1 max-w-2xl">
                    <StandardSearchInput
                        value={searchTerm}
                        onChange={setSearchTerm}
                        placeholder={activeTab === 'users' ? t('administration_page.search_email_placeholder') : t('administration_page.search_name_placeholder')}
                        className="flex-1"
                    />
                </div>
                {activeTab === 'clients' && (isAdmin || isSupervisor) && (
                    <button
                        onClick={() => { setEditingEntity(null); setIsClientModalOpen(true); }}
                        className="ui-btn-primary px-4 py-2 flex items-center gap-2"
                    >
                        <Plus size={18} /> {t('administration_page.new_client')}
                    </button>
                )}
                {activeTab === 'users' && isAdmin && (
                    <button
                        onClick={() => setIsUserModalOpen(true)}
                        className="ui-btn-primary px-4 py-2 flex items-center gap-2"
                    >
                        <Plus size={18} /> {t('administration_page.new_user')}
                    </button>
                )}
                {activeTab === 'projects' && (isAdmin || isSupervisor) && (
                    <button
                        onClick={() => { setEditingEntity(null); setIsProjectModalOpen(true); }}
                        className="ui-btn-primary px-4 py-2 flex items-center gap-2"
                    >
                        <Plus size={18} /> {t('projects_page.new_project')}
                    </button>
                )}
            </div>

            {/* Main Content - collapsible */}
            <div className="ui-table-shell flex-1 flex flex-col min-h-0 overflow-hidden p-0">
                <button
                    type="button"
                    onClick={() => setTableOpen(o => !o)}
                    className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-white/5 transition-colors shrink-0"
                >
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                        {activeTab === 'users' ? t('sidebar.users') : activeTab === 'clients' ? t('administration_page.clients_tab') : t('sidebar.projects')}
                    </span>
                    <ChevronDown size={16} className={`text-[var(--text-secondary)] transition-transform duration-200 ${tableOpen ? 'rotate-180' : ''}`} />
                </button>
                {tableOpen && (
                <div className="border-t border-[var(--card-border)] overflow-x-auto overflow-y-auto custom-scrollbar flex-1">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-white/5 bg-white/[0.02]">
                                {activeTab === 'users' && (
                                    <>
                                        <th className="px-6 py-4 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">{t('administration_page.user')}</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">{t('administration_page.role')}</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">{t('bugs_page.table_status')}</th>
                                    </>
                                )}
                                {activeTab === 'clients' && (
                                    <>
                                        <th className="px-6 py-4 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">{t('administration_page.client')}</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">CNPJ</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-[var(--text-secondary)] tracking-wide text-right">{t('bugs_page.table_actions')}</th>
                                    </>
                                )}
                                {activeTab === 'projects' && (
                                    <>
                                        <th className="px-6 py-4 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">{t('common.projects')}</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">{t('administration_page.client')}</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-[var(--text-secondary)] tracking-wide">{t('dashboard_page.phase')}</th>
                                    </>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {loading && (
                                <tr>
                                    <td colSpan={10} className="px-6 py-12 text-center text-[var(--text-secondary)] italic">
                                        {t('common.loading')}
                                    </td>
                                </tr>
                            )}
                            {!loading && activeTab === 'users' && filteredProfiles.map((prof: Profile) => (
                                <tr key={prof.id} className="hover:bg-white/[0.03] transition-colors group">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-9 h-9 rounded-full bg-[var(--surface)] flex items-center justify-center text-blue-400 font-bold border border-[var(--card-border)]">
                                                {prof.email[0].toUpperCase()}
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-blue-400 transition-colors tracking-tight">{prof.email.split('@')[0]}</span>
                                                <span className="text-xs text-[var(--text-secondary)] flex items-center gap-1"><Mail size={12} />{prof.email}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={clsx("px-3 py-1 rounded-full text-[10px] font-semibold tracking-tight border font-mono", getRoleBadge(prof.role))}>
                                            {prof.role}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="flex items-center gap-1.5 text-xs text-emerald-500 font-semibold tracking-wide">
                                            <CheckCircle2 size={14} /> {t('administration_page.active')}
                                        </span>
                                    </td>
                                </tr>
                            ))}

                            {/* Client Management Row Rendering */}
                            {!loading && activeTab === 'clients' && filteredClients.map((client: Client) => (
                                <tr key={client.id} className="hover:bg-white/[0.03] transition-colors group">
                                    <td className="px-6 py-4 font-semibold text-[var(--text-primary)]">{client.nome}</td>
                                    <td className="px-6 py-4 text-[var(--text-secondary)] font-mono text-sm">{client.cnpj || '---'}</td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            {(isAdmin || isSupervisor) && (
                                                <button
                                                    onClick={() => { setEditingEntity(client); setIsClientModalOpen(true); }}
                                                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-blue-400 hover:bg-blue-500/10 transition-colors"
                                                    title="Editar cliente"
                                                >
                                                    <Pencil size={15} />
                                                </button>
                                            )}
                                            {isAdmin && (
                                                <button
                                                    onClick={() => setConfirmDeleteClientId(client.id)}
                                                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-red-400 hover:bg-red-500/10 transition-colors"
                                                    title="Excluir cliente"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}

                            {/* Project Management Row Rendering */}
                            {!loading && activeTab === 'projects' && filteredProjects.map((project: Project) => (
                                <tr key={project.id} className="hover:bg-white/[0.03] transition-colors group">
                                    <td className="px-6 py-4 font-semibold text-[var(--text-primary)]">{project.nome_projeto}</td>
                                    <td className="px-6 py-4 text-[var(--text-secondary)]">{clients.find((c: Client) => c.id === project.cliente_id)?.nome}</td>
                                    <td className="px-6 py-4">
                                        <span className="px-2 py-0.5 rounded-lg bg-blue-500/10 text-blue-400 text-[10px] font-semibold tracking-wide">{project.fase}</span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                )}
            </div>

            <ClientModal
                isOpen={isClientModalOpen}
                editingClient={editingEntity && 'nome' in editingEntity ? editingEntity as Client : null}
                onClose={() => setIsClientModalOpen(false)}
                onSubmit={(data) => {
                    if (editingEntity && 'nome' in editingEntity) {
                        updateClient({ ...editingEntity as Client, ...data });
                    } else {
                        addClient(data);
                    }
                    setIsClientModalOpen(false);
                }}
            />

            <ProjectModal
                isOpen={isProjectModalOpen}
                editingProject={editingEntity && 'nome_projeto' in editingEntity ? editingEntity as Project : null}
                clients={clients}
                onClose={() => setIsProjectModalOpen(false)}
                onSubmit={(data) => {
                    if (editingEntity && 'nome_projeto' in editingEntity) {
                        updateProject({ ...editingEntity as Project, ...data });
                    } else {
                        addProject(data as Omit<Project, 'id'>);
                    }
                    setIsProjectModalOpen(false);
                }}
            />

            <CreateUserModal
                isOpen={isUserModalOpen}
                isUpdating={isUpdating}
                onClose={() => setIsUserModalOpen(false)}
                onSubmit={(email, role) => handleCreateUser(email, role as UserRole)}
            />

            <EditUserModal
                isOpen={isEditUserModalOpen}
                editingUser={editingUser}
                isUpdating={isUpdating}
                getRoleBadge={getRoleBadge}
                onClose={() => { setIsEditUserModalOpen(false); setEditingUser(null); }}
                onSubmit={(data) => handleEditUser(data)}
            />

            <ConfirmDialog
                isOpen={!!confirmDeleteClientId}
                title="Excluir cliente"
                message={`Tem certeza que deseja excluir "${clients.find(c => c.id === confirmDeleteClientId)?.nome}"? Todos os projetos associados perderão o vínculo.`}
                confirmLabel="Excluir"
                onConfirm={async () => { await deleteClient(confirmDeleteClientId!); setConfirmDeleteClientId(null); }}
                onCancel={() => setConfirmDeleteClientId(null)}
            />

            {credentialsModal && (
                <CredentialsModal
                    email={credentialsModal.email}
                    tempPassword={credentialsModal.tempPassword}
                    isReset={credentialsModal.isReset}
                    onClose={() => setCredentialsModal(null)}
                />
            )}
        </div>
    );
}
