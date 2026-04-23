import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase } from '../supabase';
import { generateUUID } from '../utils/generateUUID';

export type NotificationType = 'BUG' | 'ATRASO' | 'SISTEMA';
export type NotificationSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
export type NotificationSource = 'bugs' | 'execution' | 'dashboard' | 'planning' | 'system';

export interface GlobalNotification {
    id: string;
    dedupeKey: string;
    projectId: string;
    bugId?: string | null;
    type: NotificationType;
    severity: NotificationSeverity;
    title: string;
    message: string;
    sourceTab: NotificationSource;
    metadata: Record<string, unknown>;
    read: boolean;
    dismissed: boolean;
    createdAt: string;
    updatedAt: string;
}

type AddNotificationInput = {
    dedupeKey?: string;
    projectId: string;
    bugId?: string | null;
    type: NotificationType;
    severity?: NotificationSeverity;
    title: string;
    message: string;
    sourceTab: NotificationSource;
    metadata?: Record<string, unknown>;
};

interface NotificationContextType {
    notifications: GlobalNotification[];
    unreadNotifications: GlobalNotification[];
    unreadCount: number;
    isPersistentStoreAvailable: boolean;
    addNotification: (input: AddNotificationInput) => Promise<GlobalNotification | null>;
    markAsRead: (id: string) => Promise<void>;
    dismissNotification: (id: string) => Promise<void>;
    markAllAsRead: () => Promise<void>;
}

const STORAGE_KEY = 'qa_notifications_local_cache_v1';
const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

const toClientNotification = (row: Record<string, unknown>): GlobalNotification => ({
    id: String(row.id),
    dedupeKey: String(row.dedupe_key),
    projectId: String(row.project_id),
    bugId: (row.bug_id as string | null) ?? null,
    type: row.type as NotificationType,
    severity: (row.severity as NotificationSeverity) || 'INFO',
    title: String(row.title || ''),
    message: String(row.message || ''),
    sourceTab: (row.source_tab as NotificationSource) || 'system',
    metadata: (row.metadata as Record<string, unknown>) || {},
    read: Boolean(row.read),
    dismissed: Boolean(row.dismissed),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at || row.created_at),
});

const sortByDateDesc = (items: GlobalNotification[]) =>
    [...items].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

export function NotificationProvider({ children }: { children: ReactNode }) {
    const [notifications, setNotifications] = useState<GlobalNotification[]>([]);
    const [isPersistentStoreAvailable, setIsPersistentStoreAvailable] = useState(true);

    const saveLocalCache = useCallback((items: GlobalNotification[]) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }, []);

    const loadFromLocalCache = useCallback(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return [] as GlobalNotification[];
            const parsed = JSON.parse(raw) as GlobalNotification[];
            return Array.isArray(parsed) ? sortByDateDesc(parsed) : [];
        } catch {
            return [] as GlobalNotification[];
        }
    }, []);

    const loadFromPersistentStore = useCallback(async () => {
        if (!supabase) {
            setIsPersistentStoreAvailable(false);
            const localItems = loadFromLocalCache();
            setNotifications(localItems);
            return;
        }

        const { data, error } = await supabase
            .from('notifications')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(400);

        if (error || !data) {
            setIsPersistentStoreAvailable(false);
            const localItems = loadFromLocalCache();
            setNotifications(localItems);
            return;
        }

        setIsPersistentStoreAvailable(true);
        const mapped = sortByDateDesc((data as Record<string, unknown>[]).map(toClientNotification));
        setNotifications(mapped);
        saveLocalCache(mapped);
    }, [loadFromLocalCache, saveLocalCache]);

    useEffect(() => {
        void loadFromPersistentStore();
    }, [loadFromPersistentStore]);

    useEffect(() => {
        if (!supabase || !isPersistentStoreAvailable) return;

        const channel = supabase
            .channel('public:notifications')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, () => {
                void loadFromPersistentStore();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [isPersistentStoreAvailable, loadFromPersistentStore]);

    const addNotification = useCallback(async (input: AddNotificationInput): Promise<GlobalNotification | null> => {
        const dedupeKey = input.dedupeKey || `${input.type}:${input.projectId}:${generateUUID()}`;
        const now = new Date().toISOString();
        const nextNotification: GlobalNotification = {
            id: generateUUID(),
            dedupeKey,
            projectId: input.projectId,
            bugId: input.bugId ?? null,
            type: input.type,
            severity: input.severity || 'INFO',
            title: input.title,
            message: input.message,
            sourceTab: input.sourceTab,
            metadata: input.metadata || {},
            read: false,
            dismissed: false,
            createdAt: now,
            updatedAt: now,
        };

        if (supabase && isPersistentStoreAvailable) {
            const { data, error } = await supabase
                .from('notifications')
                .upsert(
                    {
                        dedupe_key: dedupeKey,
                        project_id: input.projectId,
                        bug_id: input.bugId ?? null,
                        type: input.type,
                        severity: input.severity || 'INFO',
                        title: input.title,
                        message: input.message,
                        source_tab: input.sourceTab,
                        metadata: input.metadata || {},
                        read: false,
                        dismissed: false,
                    },
                    { onConflict: 'dedupe_key' }
                )
                .select()
                .single();

            if (!error && data) {
                const created = toClientNotification(data as Record<string, unknown>);
                setNotifications((prev) => {
                    const filtered = prev.filter((item) => item.dedupeKey !== created.dedupeKey);
                    const next = sortByDateDesc([created, ...filtered]);
                    saveLocalCache(next);
                    return next;
                });
                return created;
            }
        }

        setNotifications((prev) => {
            const filtered = prev.filter((item) => item.dedupeKey !== nextNotification.dedupeKey);
            const next = sortByDateDesc([nextNotification, ...filtered]);
            saveLocalCache(next);
            return next;
        });
        return nextNotification;
    }, [isPersistentStoreAvailable, saveLocalCache]);

    const markAsRead = useCallback(async (id: string) => {
        setNotifications((prev) => {
            const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
            saveLocalCache(next);
            return next;
        });

        if (supabase && isPersistentStoreAvailable) {
            await supabase.from('notifications').update({ read: true }).eq('id', id);
        }
    }, [isPersistentStoreAvailable, saveLocalCache]);

    const dismissNotification = useCallback(async (id: string) => {
        setNotifications((prev) => {
            const next = prev.map((n) => (n.id === id ? { ...n, dismissed: true, read: true } : n));
            saveLocalCache(next);
            return next;
        });

        if (supabase && isPersistentStoreAvailable) {
            await supabase.from('notifications').update({ dismissed: true, read: true }).eq('id', id);
        }
    }, [isPersistentStoreAvailable, saveLocalCache]);

    const markAllAsRead = useCallback(async () => {
        const unreadIds = notifications.filter((n) => !n.read && !n.dismissed).map((n) => n.id);
        if (unreadIds.length === 0) return;

        setNotifications((prev) => {
            const next = prev.map((n) => (n.dismissed ? n : { ...n, read: true }));
            saveLocalCache(next);
            return next;
        });

        if (supabase && isPersistentStoreAvailable) {
            await supabase.from('notifications').update({ read: true }).in('id', unreadIds);
        }
    }, [isPersistentStoreAvailable, notifications, saveLocalCache]);

    const unreadNotifications = useMemo(
        () => notifications.filter((n) => !n.read && !n.dismissed),
        [notifications]
    );
    const unreadCount = unreadNotifications.filter((n) => !n.read).length;

    return (
        <NotificationContext.Provider
            value={{
                notifications,
                unreadNotifications,
                unreadCount,
                isPersistentStoreAvailable,
                addNotification,
                markAsRead,
                dismissNotification,
                markAllAsRead,
            }}
        >
            {children}
        </NotificationContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useNotifications() {
    const ctx = useContext(NotificationContext);
    if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
    return ctx;
}
