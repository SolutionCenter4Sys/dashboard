import { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { AlertTriangle, Info, OctagonAlert } from 'lucide-react';
import type { PontoImportante } from './dashboardUtils';
import { filtrarPontosImportantes } from './dashboardUtils';

type Props = {
    pontos: PontoImportante[];
    frentes: string[];
    projectName?: string;
};

const nivelUi = {
    critico: {
        label: 'Crítico',
        icon: OctagonAlert,
        className: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
        badge: 'bg-rose-500/20 text-rose-300',
    },
    atencao: {
        label: 'Atenção',
        icon: AlertTriangle,
        className: 'border-amber-400/40 bg-amber-400/10 text-amber-200',
        badge: 'bg-amber-400/20 text-amber-200',
    },
    informativo: {
        label: 'Info',
        icon: Info,
        className: 'border-sky-400/30 bg-sky-400/10 text-sky-200',
        badge: 'bg-sky-400/20 text-sky-200',
    },
} as const;

const origemLabel: Record<PontoImportante['origem'], string> = {
    farol: 'Farol',
    atraso: 'Atraso',
    bugs: 'Bugs',
    capacidade: 'Capacidade',
    replanejamento: 'Replanejamento',
};

export function ImportantPointsPanel({ pontos, frentes, projectName }: Props) {
    const [filtroFrente, setFiltroFrente] = useState<string>('todas');
    const visiveis = useMemo(
        () => filtrarPontosImportantes(pontos, filtroFrente),
        [pontos, filtroFrente]
    );

    return (
        <div className="h-full flex flex-col min-h-[180px]">
            <div className="flex items-center justify-between gap-2 mb-2">
                <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">Pontos importantes</h3>
                    <p className="text-[10px] text-[var(--text-secondary)]">
                        Gerados automaticamente · {projectName || 'Projeto'}
                    </p>
                </div>
                <label className="text-[10px] text-[var(--text-secondary)] flex items-center gap-1.5">
                    Frente
                    <select
                        value={filtroFrente}
                        onChange={(e) => setFiltroFrente(e.target.value)}
                        className="ui-input text-[11px] py-1 px-2 max-w-[140px]"
                    >
                        <option value="todas">Todas</option>
                        {frentes.map((f) => (
                            <option key={f} value={f}>{f}</option>
                        ))}
                    </select>
                </label>
            </div>

            {visiveis.length === 0 ? (
                <div className="flex-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-300">
                    Nenhum ponto de atenção neste momento.
                </div>
            ) : (
                <ul className="flex-1 space-y-2 overflow-auto custom-scrollbar pr-1">
                    {visiveis.map((p) => {
                        const ui = nivelUi[p.nivel];
                        const Icon = ui.icon;
                        return (
                            <li
                                key={p.id}
                                className={clsx('rounded-xl border px-3 py-2.5 text-xs', ui.className)}
                            >
                                <div className="flex items-start gap-2">
                                    <Icon size={14} className="shrink-0 mt-0.5" aria-hidden />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                            <span className={clsx('text-[10px] font-bold px-1.5 py-0.5 rounded', ui.badge)}>
                                                {ui.label}
                                            </span>
                                            <span className="text-[10px] opacity-80">{origemLabel[p.origem]}</span>
                                            {p.frente ? (
                                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-300 border border-orange-500/25">
                                                    {p.frente}
                                                </span>
                                            ) : null}
                                        </div>
                                        <p className="text-[var(--text-primary)] leading-snug">{p.mensagem}</p>
                                    </div>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
