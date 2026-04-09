import { useMemo, useState } from 'react';
import type { MouseEvent } from 'react';
import { Folder, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import type { Client, Project } from '../types';
import { StandardSearchInput } from '../components/ui/StandardSearchInput';
import { useNotifications } from '../contexts/NotificationContext';
import { ProjectFormModal } from '../components/projects/ProjectFormModal';
import { ProjectCard } from '../components/projects/ProjectCard';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { toast } from 'sonner';

export default function Projects() {
    const { t } = useTranslation();
    const { profile } = useAuth();
    const {
        projects, clients, loading,
        addProject, updateProject, deleteProject,
        setActiveProjectId,
        selectedClientIds,
        statusFilter,
        dateRange
    } = useData();
    const { notifications, markAsRead, dismissNotification } = useNotifications();

    // CRUD State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProject, setEditingProject] = useState<Project | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [hoveredNotificationsProjectId, setHoveredNotificationsProjectId] = useState<string | null>(null);
    const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState<string | null>(null);
    const MASTER_ADMIN_EMAIL = 'leticia.goncalves@foursys.com.br';

    const canManage = profile?.role === 'Admin' || profile?.role === 'Supervisor';
    const canDeleteProject = profile?.role === 'Admin' && profile?.email === MASTER_ADMIN_EMAIL;

    const filteredProjects = projects.filter((p) => {
        // Na aba Projetos mostramos TODOS os projetos do usuário;
        // selectedProjectIds é um filtro comparativo do Dashboard e não se aplica aqui.
        const matchesClient = selectedClientIds.length === 0 || selectedClientIds.includes(p.cliente_id);

        const statusMap: Record<string, string> = {
            planning: 'Planejamento',
            execution: 'Execução',
            finished: 'Concluído',
        };
        const matchesStatus = statusFilter === 'all' || p.fase === statusMap[statusFilter];

        const matchesDate =
            (!dateRange.start || p.data_fim >= dateRange.start) &&
            (!dateRange.end || p.data_inicio <= dateRange.end);

        const matchesSearch = !searchTerm
            || p.nome_projeto.toLowerCase().includes(searchTerm.toLowerCase())
            || (clients.find((c) => c.id === p.cliente_id)?.nome || '').toLowerCase().includes(searchTerm.toLowerCase());

        return matchesClient && matchesStatus && matchesDate && matchesSearch;
    });

    const unreadByProject = useMemo(() => {
        return notifications
            .filter((n) => !n.read && !n.dismissed)
            .reduce((acc, item) => {
                acc[item.projectId] = (acc[item.projectId] || 0) + 1;
                return acc;
            }, {} as Record<string, number>);
    }, [notifications]);

    const notificationsByProject = useMemo(() => {
        return notifications
            .filter((n) => !n.dismissed)
            .reduce((acc, item) => {
                if (!acc[item.projectId]) acc[item.projectId] = [];
                acc[item.projectId].push(item);
                return acc;
            }, {} as Record<string, typeof notifications>);
    }, [notifications]);

    const handleOpenProject = (id: string) => {
        setActiveProjectId(id);
        // Optional: redirect to dashboard or planning
    };

    const handleEdit = (project: Project, e: MouseEvent) => {
        e.stopPropagation();
        setEditingProject(project);
        setIsModalOpen(true);
    };

    const handleDelete = (id: string, e: MouseEvent) => {
        e.stopPropagation();
        if (!canDeleteProject) {
            toast.error(t('projects_page.delete_master_only'));
            return;
        }
        setConfirmDeleteProjectId(id);
    };

    const doDeleteProject = async () => {
        if (!confirmDeleteProjectId) return;
        await deleteProject(confirmDeleteProjectId);
        setConfirmDeleteProjectId(null);
    };

    const handleNew = () => {
        setEditingProject(null);
        setIsModalOpen(true);
    };

    return (
        <div className="ui-page ui-flat-shell font-sans animate-fade-in">
            {/* Header */}
            <div className="flex flex-row items-center justify-between gap-4 shrink-0">
                <div className="min-w-0">
                    <h1 className="text-3xl font-bold text-[var(--text-primary)] tracking-tight truncate">
                        {t('projects_page.title')}
                    </h1>
                    <p className="text-sm text-[var(--text-secondary)]">{t('projects_page.subtitle')}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                    <StandardSearchInput
                        value={searchTerm}
                        onChange={setSearchTerm}
                        placeholder={t('projects_page.search_placeholder')}
                        className="w-64"
                    />
                    {canManage && (
                        <button
                            onClick={handleNew}
                            className="ui-btn-primary px-6 py-2.5 flex items-center gap-2 font-bold whitespace-nowrap"
                        >
                            <Plus size={20} /> {t('projects_page.new_project')}
                        </button>
                    )}
                </div>
            </div>

            {/* Project Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 overflow-y-auto pb-2 custom-scrollbar">
                {loading ? (
                    <div className="col-span-full py-12 text-center text-[var(--text-secondary)] italic">{t('projects_page.loading_projects')}</div>
                ) : filteredProjects.map((project: Project) => (
                    <ProjectCard
                        key={project.id}
                        project={project}
                        clientName={clients.find((c: Client) => c.id === project.cliente_id)?.nome || t('projects_page.client_not_found')}
                        unreadCount={unreadByProject[project.id] || 0}
                        notifications={notificationsByProject[project.id] || []}
                        isNotificationsOpen={hoveredNotificationsProjectId === project.id}
                        canManage={canManage}
                        canDeleteProject={canDeleteProject}
                        onOpenProject={handleOpenProject}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        onOpenNotifications={setHoveredNotificationsProjectId}
                        onMarkAsRead={(id) => void markAsRead(id)}
                        onDismissNotification={(id) => void dismissNotification(id)}
                    />
                ))}

                {filteredProjects.length === 0 && !loading && (
                    <div className="col-span-full py-20 text-center text-[var(--text-secondary)] italic flex flex-col items-center gap-4 bg-white/5 rounded-3xl border border-dashed border-white/10">
                        <Folder size={48} className="opacity-20" />
                        <span>{t('project_dropdown.no_project_found')}</span>
                    </div>
                )}
            </div>

            <ProjectFormModal
                isOpen={isModalOpen}
                editingProject={editingProject}
                clients={clients}
                onClose={() => setIsModalOpen(false)}
                onSubmit={async (data) => {
                    if (editingProject) {
                        await updateProject({ ...editingProject, ...data });
                    } else {
                        await addProject(data as Omit<Project, 'id'>);
                    }
                    setIsModalOpen(false);
                }}
            />

            <ConfirmDialog
                isOpen={!!confirmDeleteProjectId}
                title="Excluir projeto"
                message={`Tem certeza que deseja excluir "${projects.find(p => p.id === confirmDeleteProjectId)?.nome_projeto}"? Esta ação não pode ser desfeita.`}
                confirmLabel="Excluir"
                onConfirm={doDeleteProject}
                onCancel={() => setConfirmDeleteProjectId(null)}
            />
        </div>
    );
}
