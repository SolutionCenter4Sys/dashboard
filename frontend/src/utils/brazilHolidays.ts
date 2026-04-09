/**
 * Feriados nacionais brasileiros — cálculo dinâmico por ano.
 * Algoritmo de Páscoa: Meeus/Jones/Butcher.
 */

/** Retorna a data da Páscoa para um dado ano. */
function getEasterDate(year: number): Date {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(year, month - 1, day);
}

function addDays(date: Date, n: number): Date {
    const d = new Date(date);
    d.setDate(d.getDate() + n);
    return d;
}

function toYMD(d: Date): string {
    return d.toISOString().split('T')[0];
}

export interface BrazilHoliday {
    date: string; // 'YYYY-MM-DD'
    name: string;
}

/** Retorna todos os feriados nacionais (fixos + móveis) do ano. */
export function getBrazilHolidays(year: number): BrazilHoliday[] {
    const easter = getEasterDate(year);

    const fixed: BrazilHoliday[] = [
        { date: `${year}-01-01`, name: 'Ano Novo' },
        { date: `${year}-04-21`, name: 'Tiradentes' },
        { date: `${year}-05-01`, name: 'Dia do Trabalho' },
        { date: `${year}-09-07`, name: 'Independência do Brasil' },
        { date: `${year}-10-12`, name: 'Nossa Senhora Aparecida' },
        { date: `${year}-11-02`, name: 'Finados' },
        { date: `${year}-11-15`, name: 'Proclamação da República' },
        { date: `${year}-11-20`, name: 'Consciência Negra' },
        { date: `${year}-12-25`, name: 'Natal' },
    ];

    const movable: BrazilHoliday[] = [
        { date: toYMD(addDays(easter, -48)), name: 'Carnaval (domingo)' },
        { date: toYMD(addDays(easter, -47)), name: 'Carnaval (segunda)' },
        { date: toYMD(addDays(easter, -46)), name: 'Carnaval (terça)' },
        { date: toYMD(addDays(easter, -47)), name: 'Carnaval' },
        { date: toYMD(addDays(easter, -2)),  name: 'Sexta-feira Santa' },
        { date: toYMD(easter),               name: 'Páscoa' },
        { date: toYMD(addDays(easter, 60)),  name: 'Corpus Christi' },
    ];

    // deduplicar por data
    const map = new Map<string, BrazilHoliday>();
    for (const h of [...fixed, ...movable]) map.set(h.date, h);
    return Array.from(map.values());
}

/** Cache por ano para evitar recalcular. */
const _cache = new Map<number, Set<string>>();

export function getHolidaySet(year: number): Set<string> {
    if (!_cache.has(year)) {
        const holidays = getBrazilHolidays(year);
        _cache.set(year, new Set(holidays.map(h => h.date)));
    }
    return _cache.get(year)!;
}

/** Retorna true se a data (YYYY-MM-DD) é feriado nacional. */
export function isBrazilHoliday(dateStr: string): boolean {
    const year = parseInt(dateStr.slice(0, 4), 10);
    if (isNaN(year)) return false;
    return getHolidaySet(year).has(dateStr);
}

/** Retorna o nome do feriado, ou null. */
export function getHolidayName(dateStr: string): string | null {
    const year = parseInt(dateStr.slice(0, 4), 10);
    if (isNaN(year)) return null;
    const holidays = getBrazilHolidays(year);
    return holidays.find(h => h.date === dateStr)?.name ?? null;
}
