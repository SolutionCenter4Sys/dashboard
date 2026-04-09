import { format, parseISO } from 'date-fns';
import type { DailyPlan } from '../types';
import { isBrazilHoliday } from './brazilHolidays';

/**
 * Redistribui CTs pelos dias úteis (exclui fins de semana e feriados nacionais brasileiros).
 * Função pura — não tem efeitos colaterais.
 */
export function redistributeCTs(params: {
    dataInicio: string;
    dataFim: string;
    totalCTs: number;
    existingDistribution?: DailyPlan[];
    suiteId?: string;
}): DailyPlan[] {
    const { dataInicio, dataFim, totalCTs, existingDistribution = [], suiteId = 'temp' } = params;

    if (!dataInicio || !dataFim || totalCTs <= 0) return [];

    const start = parseISO(dataInicio);
    const end = parseISO(dataFim);

    // Coleta dias úteis
    const workingDays: Date[] = [];
    const cur = new Date(start);
    while (cur <= end) {
        const dow = cur.getDay();
        const dateStr = format(cur, 'yyyy-MM-dd');
        if (dow !== 0 && dow !== 6 && !isBrazilHoliday(dateStr)) {
            workingDays.push(new Date(cur));
        }
        cur.setDate(cur.getDate() + 1);
    }

    if (workingDays.length === 0) return [];

    const base = Math.floor(totalCTs / workingDays.length);
    const remainder = totalCTs % workingDays.length;

    return workingDays.map((day, idx) => {
        const dateStr = format(day, 'yyyy-MM-dd');
        const planejado = idx < remainder ? base + 1 : base;
        const existing = existingDistribution.find(p => p.data === dateStr);
        if (existing) {
            return { ...existing, planejado };
        }
        return {
            id: `${Math.random()}`,
            suite_id: suiteId,
            data: dateStr,
            planejado,
            executado: 0,
            passado: 0,
            falha: 0,
            bloqueado: 0,
            na: 0,
            cancelado: 0,
            em_execucao: 0,
            liberado: 0,
            nao_liberado: 0,
        };
    });
}
