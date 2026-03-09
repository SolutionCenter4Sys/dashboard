import type { StatusCode, StatusMeta } from './types';

export const SEVERITY_COLORS: Record<string, string> = {
    'Crítico': '#FF4FA3',
    'Alto': '#FF8A2A',
    'Médio': '#60A5FA',
    'Baixo': '#A78BFA',
};

export const EXEC_STATUS_COLORS: Record<string, string> = {
    Passado: '#22C55E',
    Falha: '#FF4FA3',
    Bloqueado: '#FF8A2A',
    'N/A': '#94A3B8',
    Cancelado: '#64748B',
    'Em Exec': '#60A5FA',
    Liberado: '#14B8A6',
    'Não Lib': '#818CF8',
};

export function calculateKpiBase(input: {
    totalCTs: number;
    ctsPlanned: number;
    ctsPassed: number;
    ctsFailed: number;
    ctsBlocked: number;
}) {
    const executedForProgress = input.ctsPassed + input.ctsFailed;
    const healthDenominator = input.ctsPassed + input.ctsFailed + input.ctsBlocked;
    const planPercentRaw = input.totalCTs > 0 ? (input.ctsPlanned / input.totalCTs) * 100 : 0;
    const planPercent = Math.min(100, planPercentRaw);
    const realPercent = input.totalCTs > 0 ? (executedForProgress / input.totalCTs) * 100 : 0;
    const gapPercent = planPercent - realPercent;
    const healthScore = healthDenominator > 0 ? (input.ctsPassed / healthDenominator) * 100 : 100;
    return { executedForProgress, planPercent, realPercent, gapPercent, healthScore };
}

export function resolveStatus(
    input: { realPercent: number; healthScore: number; hasCriticalBugs: boolean },
    statusMap: Record<StatusCode, StatusMeta>
): StatusMeta {
    if (input.hasCriticalBugs) return statusMap.impedido;
    if (input.realPercent >= 100) return statusMap.concluido;
    if (input.healthScore < 70) return statusMap.critico;
    if (input.healthScore < 90) return statusMap.risco;
    return statusMap.prazo;
}

export function groupBugsPie(
    bugs: Array<{ [key: string]: unknown }>,
    keyFn: (b: Record<string, unknown>) => string,
    fallbackLabel: string
) {
    const map = new Map<string, number>();
    bugs.forEach((b) => {
        const k = keyFn(b) || fallbackLabel;
        map.set(k, (map.get(k) || 0) + 1);
    });
    const palette = ['#3B82F6', '#10B981', '#EAB308', '#F97316', '#EF4444', '#8B5CF6', '#06B6D4'];
    return Array.from(map.entries())
        .map(([name, value], i) => ({ name, value, color: palette[i % palette.length] }))
        .filter((d) => d.value > 0);
}
