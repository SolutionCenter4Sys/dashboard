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
    <div className="mx-6 mt-3 rounded-xl border border-[var(--sidebar-border)] bg-[var(--surface)] p-1 flex items-center gap-1 overflow-x-auto">
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            onClick={() => onChange(item.id)}
            className={clsx(
              'px-3 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-all',
              isActive
                ? 'bg-[var(--brand-accent)] text-white border border-[#ff865b]/50 shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[#FFE2A9] hover:bg-[#FF5315]/12'
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
