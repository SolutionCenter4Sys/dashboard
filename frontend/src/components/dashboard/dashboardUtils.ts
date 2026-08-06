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

/** Limiares oficiais do Status Report (Excel / RN-STS). */
export const FAROL_LIMIAR_PRAZO = 15;
export const FAROL_LIMIAR_RISCO = 60;

/**
 * FINALIZADO oficial (RN-EXE-04): Passado + N/A (+ Ressalva quando existir no modelo).
 * Cancelado fica fora do FINALIZADO.
 */
export function calculateOfficialKpis(input: {
    totalCTs: number;
    ctsPlanned: number;
    ctsPassed: number;
    ctsNa: number;
}) {
    const finalizado = input.ctsPassed + input.ctsNa;
    const planPercent = input.totalCTs > 0 ? (input.ctsPlanned / input.totalCTs) * 100 : 0;
    const realPercent = input.totalCTs > 0 ? (finalizado / input.totalCTs) * 100 : 0;
    const gapPercent = planPercent - realPercent;
    const gapCount = Math.max(input.ctsPlanned - finalizado, 0);
    return { finalizado, planPercent, realPercent, gapPercent, gapCount };
}

/**
 * @deprecated Prefer calculateOfficialKpis. Mantido para callers legados (healthScore).
 * REAL do farol deve usar FINALIZADO (passado+na), não passado+falha.
 */
export function calculateKpiBase(input: {
    totalCTs: number;
    ctsPlanned: number;
    ctsPassed: number;
    ctsFailed: number;
    ctsBlocked: number;
    ctsNa?: number;
}) {
    const official = calculateOfficialKpis({
        totalCTs: input.totalCTs,
        ctsPlanned: input.ctsPlanned,
        ctsPassed: input.ctsPassed,
        ctsNa: input.ctsNa ?? 0,
    });
    const healthDenominator = input.ctsPassed + input.ctsFailed + input.ctsBlocked;
    const healthScore = healthDenominator > 0 ? (input.ctsPassed / healthDenominator) * 100 : 100;
    return {
        executedForProgress: official.finalizado,
        planPercent: official.planPercent,
        realPercent: official.realPercent,
        gapPercent: official.gapPercent,
        healthScore,
        finalizado: official.finalizado,
        gapCount: official.gapCount,
    };
}

/**
 * Motor de farol oficial RN-STS-01..06:
 * - Não Iniciado: plano e real zerados
 * - Finalizado: real >= 100%
 * - Dentro do Prazo: gap% <= 15 e ambos < 100%
 * - Prazo em Risco: gap% <= 60 e plano < 100%
 * - Prazo Comprometido: gap% > 60 OU plano = 100% com CTs não finalizados
 * - Cancelado / N/A: suíte ou escopo cancelado
 */
export function resolveFarolOficial(input: {
    planPercent: number;
    realPercent: number;
    isCanceled?: boolean;
}): StatusCode {
    if (input.isCanceled) return 'cancelado';

    const plan = input.planPercent;
    const real = input.realPercent;

    if (plan <= 0 && real <= 0) return 'nao_iniciado';
    if (real >= 100) return 'concluido';
    if (plan >= 100 && real < 100) return 'critico';

    const gap = plan - real;
    if (gap <= FAROL_LIMIAR_PRAZO) return 'prazo';
    if (gap <= FAROL_LIMIAR_RISCO) return 'risco';
    return 'critico';
}

/** Alias compatível: farol oficial (bugs críticos não alteram o farol de prazo). */
export function resolveStatus(
    input: {
        planPercent: number;
        realPercent: number;
        healthScore?: number;
        hasCriticalBugs?: boolean;
        isCanceled?: boolean;
    },
    statusMap: Record<StatusCode, StatusMeta>
): StatusMeta {
    const code = resolveFarolOficial({
        planPercent: input.planPercent,
        realPercent: input.realPercent,
        isCanceled: input.isCanceled,
    });
    return statusMap[code];
}

export function suiteEntraNosTotais(suite: { entra_nos_totais?: boolean | null }): boolean {
    return suite.entra_nos_totais !== false;
}

/** Limiares auxiliares Status Geral / bugs (RN-HOME-07/08). */
export const BUGS_DEV_ATENCAO = 15;
export const IMPACTOS_CRITICO = 25;

export type StatusGeralCor = 'Verde' | 'Amarelo' | 'Vermelho';

export type StatusGeralResultado = {
    status: StatusGeralCor;
    pontuacao: number;
    pesoPrazo: number;
    pesoDefeitos: number;
    pesoReplan: number;
    legenda: string;
};

/**
 * RN-STS-07 — Status Geral ponderado:
 * Prazo (1 / 2 / 9) + Taxa de defeitos (1 / 2 / 3) + Replanejamento.
 */
export function resolveStatusGeral(input: {
    farol: StatusCode;
    taxaDefeitosPercent: number;
    qtdReplanejamentos: number;
}): StatusGeralResultado {
    const pesoPrazoByFarol: Record<StatusCode, number> = {
        nao_iniciado: 0,
        prazo: 1,
        risco: 2,
        critico: 9,
        concluido: 0,
        cancelado: 0,
        impedido: 9,
    };
    const pesoPrazo = pesoPrazoByFarol[input.farol];

    const taxa = Math.max(0, input.taxaDefeitosPercent);
    const pesoDefeitos = taxa < BUGS_DEV_ATENCAO ? 1 : taxa < IMPACTOS_CRITICO ? 2 : 3;

    const replan = Math.max(0, input.qtdReplanejamentos);
    const pesoReplan = replan <= 0 ? 0 : replan === 1 ? 1 : 2;

    const pontuacao = pesoPrazo + pesoDefeitos + pesoReplan;
    const status: StatusGeralCor =
        pontuacao <= 3 ? 'Verde' : pontuacao <= 7 ? 'Amarelo' : 'Vermelho';

    const legenda =
        status === 'Verde'
            ? 'Prazo, defeitos e replanejamento sob controle.'
            : status === 'Amarelo'
                ? 'Atenção: combinação de atraso, defeitos ou replanejamento.'
                : 'Crítico: prazo comprometido e/ou defeitos/replanejamentos elevados.';

    return { status, pontuacao, pesoPrazo, pesoDefeitos, pesoReplan, legenda };
}

export type ResumoFrente = {
    frente: string;
    totalCTs: number;
    planPercent: number;
    realPercent: number;
    gapPercent: number;
    gapCount: number;
    finalizado: number;
    planned: number;
    percentBugsDev: number;
    qtdSuites: number;
    farol: StatusCode;
};

const FAROL_GRAVIDADE: Record<StatusCode, number> = {
    critico: 0,
    impedido: 0,
    risco: 1,
    prazo: 2,
    nao_iniciado: 3,
    concluido: 4,
    cancelado: 5,
};

export function ordenarResumoFrentes(
    resumos: ResumoFrente[],
    ordem: 'atencao' | 'alfabetica'
): ResumoFrente[] {
    if (ordem === 'alfabetica') {
        return [...resumos].sort((a, b) => a.frente.localeCompare(b.frente, 'pt-BR'));
    }
    return [...resumos].sort((a, b) => {
        const g = FAROL_GRAVIDADE[a.farol] - FAROL_GRAVIDADE[b.farol];
        return g !== 0 ? g : a.frente.localeCompare(b.frente, 'pt-BR');
    });
}

export type OrigemPonto = 'farol' | 'atraso' | 'bugs' | 'capacidade' | 'replanejamento';
export type NivelAtencao = 'informativo' | 'atencao' | 'critico';

export type PontoImportante = {
    id: string;
    frente: string | null;
    origem: OrigemPonto;
    nivel: NivelAtencao;
    mensagem: string;
    gerado_em: string;
};

const NIVEL_ORDEM: Record<NivelAtencao, number> = {
    critico: 0,
    atencao: 1,
    informativo: 2,
};

export function ordenarPontosImportantes(pontos: PontoImportante[]): PontoImportante[] {
    return [...pontos].sort((a, b) => NIVEL_ORDEM[a.nivel] - NIVEL_ORDEM[b.nivel]);
}

export function filtrarPontosImportantes(
    pontos: PontoImportante[],
    frente: string | 'todas'
): PontoImportante[] {
    const base = frente === 'todas' ? pontos : pontos.filter((p) => p.frente === frente);
    return ordenarPontosImportantes(base);
}

/** RN-HOME-10 — gera pontos a partir de farol, atraso, bugs, capacidade e replanejamento. */
export function generateImportantPoints(input: {
    farolGlobal: StatusCode;
    gapPercent: number;
    gapCount: number;
    bugsDevPercent: number;
    impactPercent: number;
    replan: number;
    resumosFrente: ResumoFrente[];
    capacity?: { overloadedDays: number; capacidadeDia: number; peak: number } | null;
    nowIso?: string;
}): PontoImportante[] {
    const now = input.nowIso || new Date().toISOString();
    const pontos: PontoImportante[] = [];
    let seq = 0;
    const push = (
        origem: OrigemPonto,
        nivel: NivelAtencao,
        mensagem: string,
        frente: string | null = null
    ) => {
        seq += 1;
        pontos.push({
            id: `auto-${origem}-${seq}`,
            frente,
            origem,
            nivel,
            mensagem,
            gerado_em: now,
        });
    };

    if (input.farolGlobal === 'critico' || input.farolGlobal === 'impedido') {
        push('farol', 'critico', 'Farol do projeto em Prazo Comprometido / Impedido. Recuperação urgente do plano.');
    } else if (input.farolGlobal === 'risco') {
        push('farol', 'atencao', 'Farol do projeto em Prazo em Risco. Diferença plano × real entre 15% e 60%.');
    }

    input.resumosFrente.forEach((r) => {
        if (r.farol === 'critico' || r.farol === 'impedido') {
            push('farol', 'critico', `Frente ${r.frente}: farol comprometido (GAP ${r.gapPercent.toFixed(1)}%).`, r.frente);
        } else if (r.farol === 'risco') {
            push('farol', 'atencao', `Frente ${r.frente}: prazo em risco (GAP ${r.gapPercent.toFixed(1)}%).`, r.frente);
        }
        if (r.gapCount > 0 && r.gapPercent > FAROL_LIMIAR_PRAZO) {
            push(
                'atraso',
                r.gapPercent > FAROL_LIMIAR_RISCO ? 'critico' : 'atencao',
                `Frente ${r.frente}: atraso de ${r.gapCount} CT(s) em relação ao planejado.`,
                r.frente
            );
        }
        if (r.percentBugsDev >= BUGS_DEV_ATENCAO) {
            push(
                'bugs',
                r.percentBugsDev >= IMPACTOS_CRITICO ? 'critico' : 'atencao',
                `Frente ${r.frente}: % bugs Dev em ${r.percentBugsDev.toFixed(1)}% (limiar ${BUGS_DEV_ATENCAO}%).`,
                r.frente
            );
        }
    });

    if (input.gapCount > 0 && input.gapPercent > FAROL_LIMIAR_PRAZO) {
        push(
            'atraso',
            input.gapPercent > FAROL_LIMIAR_RISCO ? 'critico' : 'atencao',
            `GAP global de ${input.gapCount} CT(s) (${input.gapPercent.toFixed(1)}% de desvio plano × real).`
        );
    }

    if (input.bugsDevPercent >= BUGS_DEV_ATENCAO) {
        push(
            'bugs',
            input.bugsDevPercent >= IMPACTOS_CRITICO ? 'critico' : 'atencao',
            `% bugs Dev em ${input.bugsDevPercent.toFixed(1)}% (atenção a partir de ${BUGS_DEV_ATENCAO}%).`
        );
    }
    if (input.impactPercent >= IMPACTOS_CRITICO) {
        push(
            'bugs',
            'critico',
            `% impactos (Alto+Crítico) em ${input.impactPercent.toFixed(1)}% (limiar ${IMPACTOS_CRITICO}%).`
        );
    }

    if (input.replan >= 2) {
        push('replanejamento', 'atencao', `Projeto já teve ${input.replan} replanejamento(s).`);
    } else if (input.replan === 1) {
        push('replanejamento', 'informativo', 'Há 1 replanejamento registrado no projeto.');
    }

    if (input.capacity && input.capacity.overloadedDays > 0 && input.capacity.capacidadeDia > 0) {
        push(
            'capacidade',
            'atencao',
            `${input.capacity.overloadedDays} dia(s) com plano acima da capacidade (${input.capacity.capacidadeDia} CTs/dia; pico ${input.capacity.peak}).`
        );
    }

    // Dedup aproximado por mensagem
    const seen = new Set<string>();
    const unique = pontos.filter((p) => {
        const key = `${p.origem}|${p.frente}|${p.mensagem}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });

    return ordenarPontosImportantes(unique);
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
