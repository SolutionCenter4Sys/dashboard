import { ChevronLeft, ChevronRight } from 'lucide-react';
import { clsx } from 'clsx';

interface PaginationBarProps {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    pageSize: number;
    pageSizeOptions?: number[];
    onPageChange: (page: number) => void;
    onPageSizeChange?: (size: number) => void;
    itemLabel?: string;
    className?: string;
}

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50];

export function PaginationBar({
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
    onPageChange,
    onPageSizeChange,
    itemLabel = 'item',
    className,
}: PaginationBarProps) {
    const from = Math.min((currentPage - 1) * pageSize + 1, totalItems);
    const to = Math.min(currentPage * pageSize, totalItems);

    const itemLabelPlural = totalItems === 1 ? itemLabel : `${itemLabel}s`;

    return (
        <div className={clsx(
            'flex items-center justify-between gap-3 px-5 py-3 border-t border-[var(--card-border)] flex-wrap',
            className
        )}>
            {/* Contador de itens */}
            <span className="text-xs text-[var(--text-secondary)] shrink-0">
                {totalItems === 0
                    ? `Nenhum ${itemLabel}`
                    : `${from}–${to} de ${totalItems} ${itemLabelPlural}`}
            </span>

            {/* Navegação + Por página (agrupados à direita) */}
            <div className="flex items-center gap-1 ml-auto">
                {/* Anterior */}
                <button
                    type="button"
                    onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    title="Página anterior"
                >
                    <ChevronLeft size={14} />
                    <span className="hidden sm:inline">Anterior</span>
                </button>

                {/* Indicador de página */}
                <span className="px-3 py-1.5 text-xs text-[var(--text-secondary)] select-none whitespace-nowrap">
                    {currentPage} / {totalPages}
                </span>

                {/* Próxima */}
                <button
                    type="button"
                    onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    title="Próxima página"
                >
                    <span className="hidden sm:inline">Próxima</span>
                    <ChevronRight size={14} />
                </button>

                {/* Separador */}
                {onPageSizeChange && (
                    <span className="w-px h-4 bg-[var(--card-border)] mx-1 shrink-0" />
                )}

                {/* Por página — dropdown */}
                {onPageSizeChange && (
                    <div className="flex items-center gap-1.5">
                        <label className="text-[11px] text-[var(--text-secondary)] whitespace-nowrap shrink-0">
                            Por página:
                        </label>
                        <select
                            value={pageSize}
                            onChange={e => {
                                onPageSizeChange(Number(e.target.value));
                                onPageChange(1);
                            }}
                            className="bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--text-primary)] text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:border-[var(--brand-accent)]/60 cursor-pointer transition-colors"
                        >
                            {pageSizeOptions.map(opt => (
                                <option key={opt} value={opt}>{opt}</option>
                            ))}
                        </select>
                    </div>
                )}
            </div>
        </div>
    );
}
