import { ActiveProjectBadge } from './ActiveProjectBadge';

export function TopBar() {
    return (
        <div className="mx-6 mt-6 flex items-center justify-end min-w-0">
            <ActiveProjectBadge />
        </div>
    );
}
