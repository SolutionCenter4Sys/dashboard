import React, { useState, useEffect } from 'react';
import { supabase } from '../supabase';
import {
    apiCreateUser,
    apiUpdateUser,
    apiSendWelcomeEmail,
} from '../services/api';
import { UserPlus, Mail, CheckCircle2, Building2, Folder, Plus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { clsx } from 'clsx';
import type { Client, Project } from '../types';
import { StandardSearchInput } from '../components/ui/StandardSearchInput';
import { useTranslation } from 'react-i18next';
import { ClientModal } from '../components/administration/ClientModal';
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

export default function Administration() {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<AdminTab>('users');
    const { profile: currentUserProfile } = useAuth();
    const {
        clients, projects,
        addClient, updateClient,
        addProject, updateProject,
    } = useData();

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

    const isAdmin = currentUserProfile?.role === 'Admin';
    const isSupervisor = currentUserProfile?.role === 'Supervisor';

    useEffect(() => {
        if (activeTab === 'users') {
            fetchProfiles();
        }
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

            let emailStatus = '';
            if (result.newPassword) {
                const emailResult = await apiSendWelcomeEmail({
                    to: userData.email,
                    userEmail: userData.email,
                    password: result.newPassword,
                    role: userData.role,
                    createdBy: currentUserProfile?.email || 'admin',
                    dashboardUrl: window.location.origin,
                });

                emailStatus = emailResult.success
                    ? '\n\n📧 E-mail enviado com nova senha para: ' + userData.email
                    : `\n\n⚠️ Erro ao enviar e-mail. Envie a nova senha manualmente:\n🔑 ${result.newPassword}`;
            }

            fetchProfiles();
            setIsEditUserModalOpen(false);
            setEditingUser(null);

            const successMessage = result.newPassword
                ? `✅ USUÁRIO ATUALIZADO COM SUCESSO!

📧 Email: ${userData.email}
🔑 Nova senha: ${result.newPassword}
👤 Perfil: ${userData.role}${emailStatus}

⚠️ IMPORTANTE:
1. Anote a nova senha (caso e-mail não chegue)
2. Usuário pode fazer login com: ${userData.email}
3. Recomende trocar a senha no próximo acesso

💡 Alterações aplicadas com sucesso!`
                : `✅ USUÁRIO ATUALIZADO COM SUCESSO!

📧 Email: ${userData.email}
👤 Perfil: ${userData.role}

✓ Alterações aplicadas
✓ Usuário mantém a senha atual
✓ Pode fazer login normalmente

💡 Usuário notificado das mudanças!`;

            alert(successMessage);

        } catch (err: unknown) {
            console.error('❌ Erro ao editar usuário:', err);
            const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
            alert(`❌ ERRO AO EDITAR USUÁRIO\n\n${errorMessage}\n\nVerifique se o backend está rodando em http://localhost:3001`);
        } finally {
            setIsUpdating(false);
        }
    };


    const handleCreateUser = async (email: string, role: Profile['role']) => {
        setIsUpdating(true);
        try {
            const { tempPassword } = await apiCreateUser(email, role);

            // Aguardar trigger handle_new_user() processar o perfil
            await new Promise(resolve => setTimeout(resolve, 500));

            const emailResult = await apiSendWelcomeEmail({
                to: email,
                userEmail: email,
                password: tempPassword,
                role,
                createdBy: currentUserProfile?.email || 'admin',
                dashboardUrl: window.location.origin,
            });

            const emailStatus = emailResult.success
                ? '\n\n📧 E-MAIL ENVIADO COM SUCESSO!\n✅ Usuário receberá as credenciais por e-mail em alguns segundos'
                : `\n\n⚠️ ATENÇÃO: E-mail não foi enviado\nMotivo: ${emailResult.error}\n\n💡 Envie as credenciais manualmente para o usuário`;

            alert(`✅ USUÁRIO CRIADO COM SUCESSO!

📧 Email: ${email}
🔑 Senha temporária: ${tempPassword}
👤 Perfil: ${role}

🔐 SEGURANÇA:
✓ Senha criptografada com bcrypt no banco de dados
✓ Email confirmado automaticamente${emailStatus}

⚠️ IMPORTANTE:
1. ✍️ ANOTE ESTA SENHA (caso o e-mail não chegue)
2. 📧 Usuário receberá e-mail em: ${email}
3. ✅ Pode fazer login imediatamente em: ${window.location.origin}
4. 🔄 Recomende trocar a senha no primeiro acesso

💡 Verifique a caixa de entrada (e spam) do usuário!`);

            fetchProfiles();
            setIsUserModalOpen(false);

        } catch (err: unknown) {
            console.error('❌ Error creating user:', err);
            const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
            alert(`❌ ERRO AO CRIAR USUÁRIO\n\n${errorMessage}\n\nVerifique se o backend está rodando em http://localhost:3001`);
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

    const TabButton = ({ id, label, icon: Icon }: { id: AdminTab, label: string, icon: React.ElementType }) => (
        <button
            onClick={() => { setActiveTab(id); setSearchTerm(''); }}
            className={clsx(
                "flex items-center gap-2 px-6 py-3 rounded-xl transition-all font-bold text-sm",
                activeTab === id
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20"
                    : "text-[var(--text-secondary)] hover:bg-white/5"
            )}
        >
            <Icon size={18} />
            {label}
        </button>
    );

    return (
        <div className="flex flex-col gap-6 h-full px-4 py-6 font-sans">
            <div className="flex flex-col xl:flex-row xl:justify-between xl:items-center gap-4 shrink-0 min-w-0">
                <div>
                    <h1 className="text-3xl font-bold text-[var(--text-primary)] tracking-tight">
                        {t('sidebar.admin')}
                    </h1>
                    <p className="text-sm text-[var(--text-secondary)]">{t('administration_page.subtitle')}</p>
                </div>
            </div>

            {/* Tabs Selector */}
            <div className="glass-panel rounded-2xl p-2 border border-white/10 w-fit flex gap-2">
                <TabButton id="users" label={t('administration_page.users_tab')} icon={UserPlus} />
                <TabButton id="clients" label={t('administration_page.clients_tab')} icon={Building2} />
                <TabButton id="projects" label={t('administration_page.projects_tab')} icon={Folder} />
            </div>

            {/* Toolbar */}
            <div className="flex justify-between items-center gap-4">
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

            {/* Main Content */}
            <div className="glass-panel rounded-2xl overflow-hidden flex-1 flex flex-col min-h-0 shadow-xl border border-white/10">
                <div className="overflow-x-auto overflow-y-auto custom-scrollbar">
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
        </div>
    );
}
