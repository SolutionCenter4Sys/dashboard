import { clsx } from 'clsx';

export type SecondaryTabItem = {
  id: string;
  label: string;
};

interface SecondaryNavProps {
  items: SecondaryTabItem[];
  activeId: string;
  onChange: (id: string) => void;
}

export function SecondaryNav({ items, activeId, onChange }: SecondaryNavProps) {
  if (items.length === 0) return null;

  return (
    <div className="mx-6 mt-3 rounded-xl border border-[var(--sidebar-border)] bg-[var(--surface)]/70 backdrop-blur-sm p-1 flex items-center gap-1 overflow-x-auto">
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            onClick={() => onChange(item.id)}
            className={clsx(
              'px-3 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-all',
              isActive
                ? 'bg-gradient-to-r from-orange-500 to-pink-600 text-white shadow-lg shadow-orange-500/20'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10'
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
