import { useEffect, useState } from 'react';

type PopupInputType = 'text' | 'number' | 'date';

interface PopupInputFieldProps {
  label: string;
  value: string | number | undefined;
  type?: PopupInputType;
  min?: number;
  step?: number;
  placeholder?: string;
  onChange: (value: string) => void;
}

export function PopupInputField({
  label,
  value,
  type = 'text',
  min,
  step,
  placeholder = 'Clique para preencher',
  onChange,
}: PopupInputFieldProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(String(value ?? ''));

  useEffect(() => {
    setDraft(String(value ?? ''));
  }, [value]);

  const displayValue = String(value ?? '').trim();

  return (
    <>
      <label className="text-sm text-[var(--text-secondary)]">{label}</label>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] text-left text-[var(--text-primary)] rounded-lg px-4 py-2 mt-1 hover:border-orange-500/50 transition-colors"
      >
        {displayValue || <span className="text-[var(--text-secondary)]">{placeholder}</span>}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[140] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[var(--surface)] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-sm font-bold text-[var(--text-primary)] mb-3">{label}</h4>
            <input
              autoFocus
              type={type}
              min={min}
              step={step}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--text-primary)] rounded-lg px-4 py-2 focus:border-orange-500/60 focus:outline-none"
            />
            <div className="flex items-center justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-3 py-2 rounded-lg border border-white/10 text-xs text-[var(--text-secondary)] hover:bg-white/10"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange(draft);
                  setOpen(false);
                }}
                className="px-3 py-2 rounded-lg bg-orange-500/80 hover:bg-orange-500 text-white text-xs font-semibold"
              >
                Aplicar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
