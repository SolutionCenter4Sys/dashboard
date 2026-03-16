import type { StatusCode, StatusMeta } from './types';

export const SEVERITY_COLORS: Record<string, string> = {
    'Crítico': '#FF5315',
    'Alto': '#FF8A2A',
    'Médio': '#89BAB1',
    'Baixo': '#FFE2A9',
};

export const EXEC_STATUS_COLORS: Record<string, string> = {
    Passado: '#89BAB1',
    Falha: '#FF5315',
    Bloqueado: '#FF8A2A',
    'N/A': '#A9B2C3',
    Cancelado: '#7A8398',
    'Em Exec': '#FFE2A9',
    Liberado: '#89BAB1',
    'Não Lib': '#3B4764',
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
    const palette = ['#FF5315', '#89BAB1', '#FFE2A9', '#3B4764', '#FF8A2A', '#A9B2C3', '#222239'];
    return Array.from(map.entries())
        .map(([name, value], i) => ({ name, value, color: palette[i % palette.length] }))
        .filter((d) => d.value > 0);
}
