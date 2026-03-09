import { createPortal } from 'react-dom';
import { Bell, X } from 'lucide-react';
import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import type { NotificationSeverity } from '../../contexts/NotificationContext';
import type { Tab } from '../Sidebar';
import type { Project } from '../../types';

interface Notification {
    id: string;
    read: boolean;
    dismissed: boolean;
    title: string;
    message: string;
    severity: NotificationSeverity;
    sourceTab: string;
    projectId: string;
}

interface NotificationsPanelProps {
    isOpen: boolean;
    isCollapsed: boolean;
    notifications: Notification[];
    projects: Project[];
    onClose: () => void;
    onMarkAllAsRead: () => void;
    onNavigate: (tab: Tab, notifId: string) => void;
    onDismiss: (id: string) => void;
}

const TAB_BY_SOURCE: Record<string, Tab> = {
    bugs: 'bugs',
    execution: 'execution',
    dashboard: 'dashboard',
    planning: 'planning',
    system: 'dashboard',
};

const TONE_BY_SEVERITY: Record<NotificationSeverity, string> = {
    CRITICAL: 'text-rose-300 border-rose-500/40 bg-rose-500/10',
    HIGH: 'text-orange-300 border-orange-500/40 bg-orange-500/10',
    MEDIUM: 'text-amber-300 border-amber-500/40 bg-amber-500/10',
    LOW: 'text-blue-300 border-blue-500/40 bg-blue-500/10',
    INFO: 'text-cyan-300 border-cyan-500/40 bg-cyan-500/10',
};

export function NotificationsPanel({
    isOpen, isCollapsed, notifications, projects, onClose, onMarkAllAsRead, onNavigate, onDismiss,
}: NotificationsPanelProps) {
    const { t } = useTranslation();

    const severityLabel: Record<NotificationSeverity, string> = {
        CRITICAL: t('sidebar.severity_critical'),
        HIGH: t('sidebar.severity_high'),
        MEDIUM: t('sidebar.severity_medium'),
        LOW: t('sidebar.severity_low'),
        INFO: t('sidebar.severity_info'),
    };

    if (!isOpen) return null;

    return createPortal(
        <>
            <button
                type="button"
                aria-label={t('sidebar.close_notifications')}
                className="fixed inset-0 z-[2147483646] bg-transparent cursor-default"
                onClick={onClose}
            />
            <div className={clsx(
                "fixed z-[2147483647] bottom-24 w-[min(92vw,32rem)] rounded-2xl border border-[var(--card-border)] bg-[var(--background)] shadow-2xl",
                isCollapsed ? "left-24" : "left-[19rem]"
            )}>
                <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--card-border)]">
                    <div className="flex items-center gap-2">
                        <Bell size={18} className="text-amber-400" />
                        <h3 className="font-bold text-[var(--text-primary)]">{t('sidebar.notification_center')}</h3>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={onMarkAllAsRead}
                            className="text-[11px] px-2.5 py-1 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                            {t('sidebar.mark_all_read')}
                        </button>
                        <button
                            onClick={onClose}
                            className="p-1.5 rounded-lg hover:bg-white/10 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </div>

                <div className="p-4 max-h-[60vh] overflow-y-auto custom-scrollbar space-y-3">
                    {notifications.length === 0 ? (
                        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                            {t('sidebar.no_notifications')}
                        </div>
                    ) : (
                        notifications.map((item) => (
                            <div key={item.id} className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="font-semibold text-[var(--text-primary)] text-sm flex items-center gap-2">
                                            {!item.read && <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-400" />}
                                            {item.severity === 'CRITICAL' ? '🛑' : '🔔'} {item.title}
                                        </p>
                                        <p className="text-xs text-[var(--text-secondary)] mt-1">{item.message}</p>
                                        <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                                            {t('sidebar.project_prefix')}: {projects.find((p) => p.id === item.projectId)?.nome_projeto || item.projectId}
                                        </p>
                                    </div>
                                    <span className={clsx("shrink-0 text-xs font-bold px-2 py-1 rounded-md border", TONE_BY_SEVERITY[item.severity])}>
                                        {severityLabel[item.severity]}
                                    </span>
                                </div>
                                <div className="mt-3">
                                    <button
                                        onClick={() => onNavigate(TAB_BY_SOURCE[item.sourceTab] || 'dashboard', item.id)}
                                        className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[var(--input-bg)] hover:opacity-90 text-[var(--text-primary)] border border-[var(--input-border)] transition-colors"
                                    >
                                        {t('sidebar.open')} {TAB_BY_SOURCE[item.sourceTab] === 'planning' ? t('common.management') : TAB_BY_SOURCE[item.sourceTab] === 'execution' ? t('common.execution') : TAB_BY_SOURCE[item.sourceTab] === 'bugs' ? t('common.bugs') : t('common.dashboard')}
                                    </button>
                                    <button
                                        onClick={() => onDismiss(item.id)}
                                        className="ml-2 text-xs font-semibold px-3 py-1.5 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] hover:opacity-90 text-[var(--text-secondary)] transition-colors"
                                    >
                                        {t('sidebar.dismiss')}
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </>,
        document.body
    );
}
