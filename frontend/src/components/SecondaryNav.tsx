import { clsx } from 'clsx';
import React from 'react';

export type SecondaryTabItem = {
  id: string;
  label: string;
};

interface SecondaryNavProps {
  items: SecondaryTabItem[];
  activeId: string;
  onChange: (id: string) => void;
  rightSlot?: React.ReactNode;
}

export function SecondaryNav({ items, activeId, onChange, rightSlot }: SecondaryNavProps) {
  if (items.length === 0) return null;

  return (
    <div className="mx-6 mt-3 rounded-xl border border-[var(--sidebar-border)] bg-[var(--surface)] px-1 py-1 flex items-center gap-1">
      <div className="flex items-center gap-1 flex-1 overflow-x-auto">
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
      {rightSlot && (
        <div className="shrink-0 ml-2">
          {rightSlot}
        </div>
      )}
    </div>
  );
}
