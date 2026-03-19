import { ActiveProjectBadge } from './ActiveProjectBadge';

interface TopBarProps {
    activeTab?: string;
}

export function TopBar({ activeTab }: TopBarProps) {
    if (activeTab === 'admin-users' || activeTab === 'projects') return null;

    return (
        <div className="mx-6 mt-6 flex items-center justify-end min-w-0">
            <ActiveProjectBadge />
        </div>
    );
}
