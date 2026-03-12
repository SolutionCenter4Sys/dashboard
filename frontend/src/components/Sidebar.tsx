import { useMemo, useState } from 'react';
import {
    LayoutDashboard,
    Folder,
    PlayCircle,
    Bug,
    Bell,
    ChevronLeft,
    ChevronRight,
    LogOut,
    Users,
    ClipboardList,
} from 'lucide-react';
import { clsx } from 'clsx';
import { ThemeToggle } from './ui/ThemeToggle';
import { LangSwitcher } from './ui/LangSwitcher';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useData } from '../contexts/DataContext';
import { useNotifications } from '../contexts/NotificationContext';
import { NotificationsPanel } from './sidebar/NotificationsPanel';
import { COMPANY_DARK_LOGO_SRC, COMPANY_LIGHT_LOGO_SRC } from './sidebar/logoConstants';

export type Tab = 'dashboard' | 'projects' | 'planning' | 'execution' | 'bugs' | 'impacts' | 'admin-users';

interface SidebarProps {
    activeTab: Tab;
    onTabChange: (tab: Tab) => void;
}

type AccessRole = 'Admin' | 'Supervisor' | 'User QA';

type MenuItem = {
    id: Tab;
    icon: typeof LayoutDashboard;
    label: string;
    roles?: AccessRole[];
};

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
    const { t } = useTranslation();
    const { profile, signOut } = useAuth();
    const { theme } = useTheme();
    const { projects } = useData();
    const {
        notifications,
        unreadCount,
        markAsRead,
        dismissNotification,
        markAllAsRead,
    } = useNotifications();

    const menuGroups: { group: string; items: MenuItem[] }[] = [
        {
            group: t('sidebar.groups.main'),
            items: [
                { id: 'dashboard', icon: LayoutDashboard, label: t('common.dashboard') },
                { id: 'projects', icon: Folder, label: t('common.projects') },
            ],
        },
        {
            group: t('sidebar.groups.management'),
            items: [
                { id: 'planning', icon: ClipboardList, label: t('common.management') },
                { id: 'execution', icon: PlayCircle, label: t('common.execution') },
                { id: 'bugs', icon: Bug, label: t('common.bugs') },
                { id: 'impacts', icon: Bug, label: 'Gestão de Impactos' },
            ],
        },
        {
            group: t('sidebar.groups.settings'),
            items: [
                { id: 'admin-users', icon: Users, label: t('sidebar.admin'), roles: ['Admin', 'Supervisor'] },
            ],
        },
    ];

    const getRoleStyles = (role?: string): string => {
        switch (role) {
            case 'Admin':
                return 'bg-rose-500/20 text-rose-500 border-rose-500/30';
            case 'Supervisor':
                return 'bg-amber-500/20 text-amber-500 border-amber-500/30';
            default:
                return 'bg-blue-500/20 text-blue-500 border-blue-500/30';
        }
    };

    const visibleNotifications = useMemo(
        () => notifications.filter((item) => !item.dismissed),
        [notifications]
    );

    return (
        <div
            className={clsx(
                'h-screen bg-[var(--sidebar-bg)] backdrop-blur-xl border-r border-[var(--sidebar-border)] flex flex-col transition-all duration-300 relative shrink-0',
                isCollapsed ? 'w-20' : 'w-72'
            )}
        >
            <button
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="absolute -right-3 top-1/2 -translate-y-1/2 bg-[var(--sidebar-bg)] border border-[var(--sidebar-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-1.5 rounded-full shadow-xl z-50 transition-all hover:scale-110 active:scale-95"
                title={isCollapsed ? t('sidebar.expand') : t('sidebar.collapse')}
            >
                {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>

            <div className="p-6 flex flex-col items-center gap-2 overflow-hidden whitespace-nowrap border-b border-[var(--sidebar-border)]">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 shrink-0 flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-blue-500/20">
                    Q
                </div>
                <div className={clsx('transition-opacity duration-300 text-center', isCollapsed ? 'opacity-0 h-0' : 'opacity-100')}>
                    <h1 className="font-bold text-lg text-[var(--text-primary)] tracking-tight">
                        Dashboard <span className="text-blue-500 font-extrabold">QA</span>
                    </h1>
                    {!isCollapsed && (
                        <div
                            className={clsx(
                                'mt-2 w-[170px] h-[34px] mx-auto relative origin-center',
                                theme === 'dark' ? 'scale-[0.82] translate-y-[2px]' : 'scale-[0.92] translate-y-[1px]'
                            )}
                        >
                            {theme === 'dark' ? (
                                <>
                                    <img
                                        src={COMPANY_DARK_LOGO_SRC}
                                        alt="Foursys"
                                        className="absolute inset-0 w-full h-full object-contain [clip-path:inset(0_18%_0_0)]"
                                    />
                                    <img
                                        src={COMPANY_DARK_LOGO_SRC}
                                        alt="Foursys"
                                        className="absolute inset-0 w-full h-full object-contain [clip-path:inset(0_0_0_82%)] scale-50 origin-right"
                                    />
                                </>
                            ) : (
                                <img
                                    src={COMPANY_LIGHT_LOGO_SRC}
                                    alt="Foursys"
                                    className="w-full h-full object-contain"
                                />
                            )}
                        </div>
                    )}
                </div>
            </div>

            <nav className="flex-1 px-3 py-6 flex flex-col gap-6 overflow-y-auto custom-scrollbar">
                {menuGroups.map((group) => {
                    const filteredItems = group.items.filter((item) => {
                        if (!item.roles) return true;
                        return Boolean(profile && item.roles.includes(profile.role));
                    });

                    if (filteredItems.length === 0) return null;

                    return (
                        <div key={group.group} className="flex flex-col gap-1">
                            {!isCollapsed && (
                                <span className="px-4 text-xs font-semibold text-[var(--text-secondary)] mb-2 opacity-70">
                                    {group.group}
                                </span>
                            )}
                            <div className="flex flex-col gap-1">
                                {filteredItems.map((item) => {
                                    const isActive = activeTab === item.id;
                                    const Icon = item.icon;

                                    return (
                                        <button
                                            key={item.id}
                                            onClick={() => onTabChange(item.id)}
                                            className={clsx(
                                                'flex items-center rounded-xl transition-all duration-200 group relative',
                                                isCollapsed ? 'justify-center w-14 h-12 mx-auto px-0 py-0' : 'gap-3 px-3 py-3',
                                                isActive
                                                    ? 'bg-gradient-to-r from-orange-500 to-pink-600 shadow-lg shadow-orange-500/20 text-white'
                                                    : 'text-[var(--text-secondary)] hover:bg-orange-500/10 hover:text-orange-500'
                                            )}
                                            title={isCollapsed ? item.label : undefined}
                                        >
                                            <Icon size={20} className={clsx('shrink-0', isActive && 'animate-pulse-slow')} />
                                            <span
                                                className={clsx(
                                                    'font-medium whitespace-nowrap transition-all duration-300 overflow-hidden',
                                                    isCollapsed ? 'w-0 opacity-0' : 'w-full opacity-100'
                                                )}
                                            >
                                                {item.label}
                                            </span>
                                            {isActive && !isCollapsed && (
                                                <div className="absolute right-3 w-1.5 h-1.5 rounded-full bg-white shadow-glow" />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </nav>

            <div className="p-4 border-t border-[var(--sidebar-border)] flex flex-col gap-4 bg-[var(--background)]/30">
                <div className={clsx('flex items-center gap-2', isCollapsed ? 'flex-col' : 'justify-between')}>
                    <ThemeToggle />
                    <button
                        onClick={() => setIsNotificationsOpen((prev) => !prev)}
                        className="relative p-2 rounded-lg bg-[var(--surface)] hover:bg-amber-500/10 text-[var(--text-secondary)] hover:text-amber-500 transition-colors border border-[var(--sidebar-border)]"
                        title={t('sidebar.notification_center')}
                    >
                        <Bell size={18} />
                        {unreadCount > 0 && (
                            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center">
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        )}
                    </button>
                    <LangSwitcher isCollapsed={isCollapsed} />
                </div>

                <div className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-white/5 transition-colors group relative">
                    <img
                        src={`https://ui-avatars.com/api/?name=${profile?.email || 'User'}&background=0D8ABC&color=fff`}
                        alt="User"
                        className="w-10 h-10 rounded-full border-2 border-[var(--sidebar-border)] shadow-sm"
                    />

                    <div className={clsx('overflow-hidden transition-all duration-300', isCollapsed ? 'w-0 opacity-0' : 'w-full opacity-100')}>
                        <p className="text-sm font-medium text-[var(--text-primary)] truncate max-w-[150px]" title={profile?.email}>
                            {profile?.email?.split('@')[0] || t('sidebar.user_fallback')}
                        </p>
                        <div
                            className={clsx(
                                'text-[10px] px-1.5 py-0.5 rounded border inline-block font-bold mt-1 tracking-tight',
                                getRoleStyles(profile?.role)
                            )}
                        >
                            {profile?.role || t('sidebar.user_role_fallback')}
                        </div>
                    </div>

                    {!isCollapsed && (
                        <button
                            onClick={() => signOut()}
                            className="p-2 hover:bg-rose-500/10 text-[var(--text-secondary)] hover:text-rose-500 rounded-lg transition-colors ml-auto"
                            title={t('sidebar.sign_out')}
                        >
                            <LogOut size={16} />
                        </button>
                    )}
                </div>
            </div>

            <NotificationsPanel
                isOpen={isNotificationsOpen}
                isCollapsed={isCollapsed}
                notifications={visibleNotifications}
                projects={projects}
                onClose={() => setIsNotificationsOpen(false)}
                onMarkAllAsRead={() => void markAllAsRead()}
                onNavigate={(tab, notifId) => {
                    onTabChange(tab);
                    void markAsRead(notifId);
                    setIsNotificationsOpen(false);
                }}
                onDismiss={(id) => void dismissNotification(id)}
            />
        </div>
    );
}
