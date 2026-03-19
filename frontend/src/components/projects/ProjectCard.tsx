import type { MouseEvent } from 'react';
import { useRef, useState, useEffect } from 'react';
import { Bell, Building2, Calendar, Edit2, Folder, Trash2 } from 'lucide-react';
import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import type { Project } from '../../types';

interface ProjectNotificationItem {
    id: string;
    title: string;
    message: string;
    read: boolean;
}

interface ProjectCardProps {
    project: Project;
    clientName: string;
    unreadCount: number;
    notifications: ProjectNotificationItem[];
    isNotificationsOpen: boolean;
    canManage: boolean;
    canDeleteProject: boolean;
    onOpenProject: (id: string) => void;
    onEdit: (project: Project, e: MouseEvent) => void;
    onDelete: (id: string, e: MouseEvent) => void;
    onOpenNotifications: (projectId: string | null) => void;
    onMarkAsRead: (id: string) => void;
    onDismissNotification: (id: string) => void;
}

export function ProjectCard({
    project,
    clientName,
    unreadCount,
    notifications,
    isNotificationsOpen,
    canManage,
    canDeleteProject,
    onOpenProject,
    onEdit,
    onDelete,
    onOpenNotifications,
    onMarkAsRead,
    onDismissNotification,
}: ProjectCardProps) {
    const { t } = useTranslation();
    const bellRef = useRef<HTMLButtonElement>(null);
    const [popupStyle, setPopupStyle] = useState<{ top: number; right: number }>({ top: 0, right: 0 });

    useEffect(() => {
        if (isNotificationsOpen && bellRef.current) {
            const rect = bellRef.current.getBoundingClientRect();
            setPopupStyle({
                top: rect.bottom + 6,
                right: window.innerWidth - rect.right,
            });
        }
    }, [isNotificationsOpen]);

    return (
        <div
            onClick={() => onOpenProject(project.id)}
            className="glass-panel p-3 rounded-xl group hover:border-blue-500/40 transition-all cursor-pointer relative border border-white/10 shadow-md hover:shadow-blue-500/10 flex flex-col gap-2.5 min-w-0"
        >
            <div className="flex justify-between items-start">
                <div className="p-2 bg-blue-500/10 rounded-xl border border-blue-500/20 group-hover:bg-blue-600 group-hover:text-white transition-all">
                    <Folder className="w-5 h-5 text-blue-400 group-hover:text-white" />
                </div>
                <div className="flex flex-col items-end gap-1.5">
                    <span
                        className={clsx(
                            'px-2.5 py-0.5 rounded-full text-[10px] font-bold border tracking-wide',
                            project.fase === 'Execução'
                                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
                                : project.fase === 'Planejamento'
                                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-400'
                                    : 'bg-blue-500/15 border-blue-500/30 text-blue-700 dark:text-blue-400'
                        )}
                    >
                        {project.fase}
                    </span>
                    {project.uat_aprovado && (
                        <span className="text-[10px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-lg font-bold border border-emerald-500/30 tracking-wide">
                            UAT ok
                        </span>
                    )}
                    <div
                        className="relative"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            ref={bellRef}
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onOpenNotifications(isNotificationsOpen ? null : project.id);
                            }}
                            className={clsx(
                                'relative p-1.5 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all',
                                // sempre visível se há notificações não lidas ou popup aberto; senão, só no hover
                                (unreadCount > 0 || isNotificationsOpen)
                                    ? 'opacity-100 pointer-events-auto'
                                    : 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto'
                            )}
                            title={t('projects_page.project_notifications')}
                        >
                            <Bell size={13} />
                            {unreadCount > 0 && (
                                <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                                    {unreadCount}
                                </span>
                            )}
                        </button>
                        {isNotificationsOpen ? (
                            <div
                                className="fixed z-[9999] w-80 rounded-xl border border-[var(--input-border)] bg-[var(--sidebar-bg)] shadow-2xl p-3"
                                style={{ top: popupStyle.top, right: popupStyle.right }}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-xs font-bold text-[var(--text-primary)]">
                                        {t('projects_page.project_notifications')}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => onOpenNotifications(null)}
                                        className="text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                                    >
                                        {t('projects_page.close')}
                                    </button>
                                </div>
                                <div className="max-h-60 overflow-y-auto custom-scrollbar space-y-2">
                                    {notifications.length === 0 ? (
                                        <div className="text-xs text-[var(--text-secondary)] py-4 text-center">
                                            {t('projects_page.no_notifications_for_project')}
                                        </div>
                                    ) : (
                                        notifications.map((item) => (
                                            <div key={item.id} className="rounded-lg border border-[var(--input-border)] bg-[var(--surface)] p-2.5">
                                                <p className="text-xs font-semibold text-[var(--text-primary)]">
                                                    {!item.read ? '🔔 ' : ''}
                                                    {item.title}
                                                </p>
                                                <p className="text-[11px] text-[var(--text-secondary)] mt-1">{item.message}</p>
                                                <div className="mt-2 flex items-center gap-2">
                                                    {!item.read ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => onMarkAsRead(item.id)}
                                                            className="text-[10px] px-2 py-1 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--text-primary)]"
                                                        >
                                                            {t('projects_page.mark_as_read')}
                                                        </button>
                                                    ) : null}
                                                    <button
                                                        type="button"
                                                        onClick={() => onDismissNotification(item.id)}
                                                        className="text-[10px] px-2 py-1 rounded border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--text-secondary)]"
                                                    >
                                                        {t('projects_page.dismiss')}
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>

            <div className="min-w-0">
                <h3
                    className="text-base font-semibold mb-0.5 group-hover:text-blue-500 transition-colors text-[var(--text-primary)] tracking-tight leading-tight min-w-0 break-words line-clamp-2"
                    title={project.nome_projeto}
                >
                    {project.nome_projeto}
                </h3>
                <div className="flex items-center gap-1.5 text-[var(--text-secondary)] text-xs font-medium min-w-0">
                    <Building2 size={12} className="opacity-50 shrink-0" />
                    <span className="truncate" title={clientName}>
                        {clientName}
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[10px] font-semibold tracking-wide text-[var(--text-secondary)] opacity-70 border-t border-white/5 pt-2">
                <div className="flex flex-col gap-1">
                    <span className="text-[10px] opacity-60">{t('projects_page.start')}</span>
                    <div className="flex items-center gap-1.5">
                        <Calendar size={11} />
                        <span>{new Date(project.data_inicio).toLocaleDateString('pt-BR')}</span>
                    </div>
                </div>
                <div className="flex flex-col gap-1">
                    <span className="text-[10px] opacity-60">{t('projects_page.delivery')}</span>
                    <div className="flex items-center gap-1.5">
                        <Calendar size={11} />
                        <span>{new Date(project.data_fim).toLocaleDateString('pt-BR')}</span>
                    </div>
                </div>
            </div>

            {(canManage || canDeleteProject) && (
                <div className="flex items-center mt-1 pt-2 border-t border-dashed border-white/10">
                    <div className="flex gap-1.5">
                        {canManage && (
                            <button
                                onClick={(e) => onEdit(project, e)}
                                className="p-1.5 bg-blue-500/10 hover:bg-blue-500 transition-colors text-blue-400 hover:text-white rounded-lg border border-blue-500/20"
                                title={t('common.edit')}
                            >
                                <Edit2 size={13} />
                            </button>
                        )}
                        {canDeleteProject && (
                            <button
                                onClick={(e) => onDelete(project.id, e)}
                                className="p-1.5 bg-rose-500/10 hover:bg-rose-500 transition-colors text-rose-400 hover:text-white rounded-lg border border-rose-500/20"
                                title={t('projects_page.delete')}
                            >
                                <Trash2 size={13} />
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
