import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { StatusBadge } from './StatusBadge';
import type { StatusMeta } from './types';
import type { ResumoFrente } from './dashboardUtils';
import { ordenarResumoFrentes } from './dashboardUtils';

type Props = {
    resumos: ResumoFrente[];
    statusByCode: Record<string, StatusMeta>;
};

export function FrontStatusSection({ resumos, statusByCode }: Props) {
    const [ordem, setOrdem] = useState<'atencao' | 'alfabetica'>('atencao');
    const ordenados = useMemo(() => ordenarResumoFrentes(resumos, ordem), [resumos, ordem]);

    if (resumos.length === 0) {
        return (
            <div className="glass-panel rounded-2xl border border-white/10 p-5 text-sm text-[var(--text-secondary)]">
                Nenhuma frente de negócio configurada para este projeto.
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h2 className="text-base font-bold text-[var(--text-primary)]">Status por frente</h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                        Mesmas regras da Home (farol 15%/60%, FINALIZADO e totais elegíveis).
                    </p>
                </div>
                <div className="flex gap-1 rounded-xl border border-white/10 p-1">
                    {([
                        { id: 'atencao' as const, label: 'Atenção' },
                        { id: 'alfabetica' as const, label: 'A–Z' },
                    ]).map((opt) => (
                        <button
                            key={opt.id}
                            type="button"
                            onClick={() => setOrdem(opt.id)}
                            className={clsx(
                                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
                                ordem === opt.id
                                    ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                                    : 'text-[var(--text-secondary)] hover:bg-white/5'
                            )}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {ordenados.map((r) => {
                    const farolMeta = statusByCode[r.farol];
                    return (
                        <article
                            key={r.frente}
                            className="glass-panel rounded-2xl border border-white/10 p-4 flex flex-col gap-3 border-l-4 border-l-[#FF5315]"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <h3 className="text-sm font-bold text-[var(--text-primary)]">{r.frente}</h3>
                                    <p className="text-[10px] text-[var(--text-secondary)]">
                                        {r.qtdSuites} suíte(s) · TTL {r.totalCTs}
                                    </p>
                                </div>
                                {farolMeta ? <StatusBadge status={farolMeta} /> : null}
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                                <KpiMini label="PLAN" value={`${r.planPercent.toFixed(1)}%`} />
                                <KpiMini label="REAL" value={`${r.realPercent.toFixed(1)}%`} />
                                <KpiMini label="GAP" value={`${r.gapPercent.toFixed(1)}%`} warn={r.gapPercent > 15} />
                                <KpiMini label="% BUGS DEV" value={`${r.percentBugsDev.toFixed(1)}%`} warn={r.percentBugsDev >= 15} />
                            </div>
                        </article>
                    );
                })}
            </div>
        </div>
    );
}

function KpiMini({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
    return (
        <div className="rounded-xl bg-white/5 border border-white/10 px-2.5 py-2">
            <p className="text-[10px] uppercase tracking-wide text-[var(--text-secondary)]">{label}</p>
            <p className={clsx('text-sm font-bold', warn ? 'text-amber-400' : 'text-[var(--text-primary)]')}>{value}</p>
        </div>
    );
}
