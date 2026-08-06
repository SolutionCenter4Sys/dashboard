/**
 * WorkloadCapacityView — Distribuição de Carga x Capacidade Diária
 *
 * Visualiza o total de CTs planejados por dia somando todas as suítes ativas
 * do projeto selecionado, destacando dias que excedem a capacidade do time.
 */
import { useState, useMemo, useEffect } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, ReferenceLine, Cell,
} from 'recharts';
import { format, parseISO, eachDayOfInterval, isWeekend } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { AlertTriangle, Users, TrendingUp, Calendar, ChevronDown, Settings } from 'lucide-react';
import { PaginationBar } from '../components/ui/PaginationBar';
import { useData } from '../contexts/DataContext';
import { isBrazilHoliday, getHolidayName } from '../utils/brazilHolidays';
import { supabase } from '../supabase';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';


// ── Tooltip customizado ───────────────────────────────────────────────────────
interface TooltipEntry {
    suiteId: string;
    suiteName: string;
    frente?: string | null;
    planejado: number;
}

interface DayData {
    date: string;       // 'yyyy-MM-dd'
    label: string;      // 'dd/MM'
    total: number;
    entries: TooltipEntry[];
    isHoliday: boolean;
    holidayName?: string | null;
    isWeekend: boolean;
}

function CustomTooltip({ active, payload, label, capacidade }: {
    active?: boolean;
    payload?: Array<{ payload: DayData }>;
    label?: string;
    capacidade: number;
}) {
    if (!active || !payload?.[0]) return null;
    const day = payload[0].payload;
    const over = capacidade > 0 && day.total > capacidade;
    return (
        <div className="bg-[var(--surface)] border border-[var(--card-border)] rounded-xl shadow-2xl p-4 min-w-[220px] max-w-[280px]">
            <div className="flex items-center gap-2 mb-3 border-b border-[var(--card-border)] pb-2">
                <Calendar size={13} className="text-[var(--text-secondary)]" />
                <span className="text-sm font-bold text-[var(--text-primary)]">{label}</span>
                {day.isHoliday && (
                    <span className="ml-auto text-[10px] font-bold text-red-400 bg-red-500/10 border border-red-500/30 rounded-full px-2 py-0.5">
                        Feriado
                    </span>
                )}
            </div>
            {day.isHoliday && (
                <p className="text-[11px] text-red-400 mb-2 font-medium">🇧🇷 {day.holidayName}</p>
            )}
            <div className="flex flex-col gap-1.5 mb-3">
                {day.entries.map(e => (
                    <div key={e.suiteId} className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-[var(--text-primary)] truncate">{e.suiteName}</p>
                            {e.frente && (
                                <p className="text-[10px] text-orange-400 truncate">{e.frente}</p>
                            )}
                        </div>
                        <span className="text-[11px] font-bold text-[var(--text-primary)] shrink-0">{e.planejado} CTs</span>
                    </div>
                ))}
            </div>
            <div className={`flex items-center justify-between pt-2 border-t ${over ? 'border-red-500/30' : 'border-[var(--card-border)]'}`}>
                <span className="text-xs font-bold text-[var(--text-secondary)]">Total</span>
                <span className={`text-sm font-black ${over ? 'text-red-400' : 'text-teal-400'}`}>
                    {day.total} CTs {over ? `(+${day.total - capacidade} acima)` : ''}
                </span>
            </div>
            {capacidade > 0 && (
                <p className="text-[10px] text-[var(--text-secondary)] mt-1">
                    Capacidade: {capacidade} CTs/dia
                </p>
            )}
        </div>
    );
}

// ── Componente principal ──────────────────────────────────────────────────────

export default function WorkloadCapacityView() {
    const { t } = useTranslation();
    const { suites, dailyPlans, activeProjectId } = useData();
    const [tablePage, setTablePage] = useState(1);
    const [tablePageSize, setTablePageSize] = useState(10);
    const [kpiOpen, setKpiOpen] = useState(true);
    const [chartOpen, setChartOpen] = useState(true);
    const [tableOpen, setTableOpen] = useState(true);
    const [configOpen, setConfigOpen] = useState(false);

    // Configuração do time (carregada do banco)
    const [capacidadeDia, setCapacidadeDia] = useState(0);
    const [metaReteste, setMetaReteste] = useState(1.6);
    const [processarCapacidade, setProcessarCapacidade] = useState(1);

    const capacidade = capacidadeDia;

    // Carrega configuração do time ao trocar de projeto
    useEffect(() => {
        const load = async () => {
            if (!activeProjectId || !supabase) return;
            const { data } = await supabase
                .from('configuracao_time')
                .select('processar_capacidade, capacidade_dia, meta_reteste')
                .eq('projeto_id', activeProjectId)
                .maybeSingle();
            if (data) {
                setCapacidadeDia(Number(data.capacidade_dia || 0));
                setMetaReteste(Number(data.meta_reteste || 1.6));
                setProcessarCapacidade(Number(data.processar_capacidade ?? 1));
            } else {
                setCapacidadeDia(0);
                setMetaReteste(1.6);
                setProcessarCapacidade(1);
            }
        };
        void load();
    }, [activeProjectId]);

    const saveTeamConfig = async () => {
        if (!activeProjectId || !supabase) return;
        const { error } = await supabase.from('configuracao_time').upsert(
            {
                projeto_id: activeProjectId,
                processar_capacidade: processarCapacidade,
                capacidade_dia: capacidadeDia,
                meta_reteste: metaReteste,
            },
            { onConflict: 'projeto_id' }
        );
        if (error) {
            toast.error(t('workload_capacity.save_error', { message: error.message }));
        } else {
            toast.success(t('workload_capacity.save_success'));
        }
    };

    // Suítes do projeto ativo
    const projectSuites = useMemo(
        () => suites.filter(s => s.projeto_id === activeProjectId),
        [suites, activeProjectId]
    );

    // Planos do projeto ativo
    const projectPlans = useMemo(() => {
        const suiteIds = new Set(projectSuites.map(s => s.id));
        return dailyPlans.filter(p => suiteIds.has(p.suite_id));
    }, [dailyPlans, projectSuites]);

    // Monta dados do gráfico: soma de CTs planejados por dia
    const chartData = useMemo<DayData[]>(() => {
        if (projectPlans.length === 0) return [];

        const dates = projectPlans.map(p => p.data).filter(Boolean) as string[];
        if (dates.length === 0) return [];

        const sorted = [...new Set(dates)].sort();
        const start = parseISO(sorted[0]);
        const end = parseISO(sorted[sorted.length - 1]);

        const allDays = eachDayOfInterval({ start, end });

        return allDays.map(day => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const dayPlans = projectPlans.filter(p => p.data === dateStr);
            const total = dayPlans.reduce((acc, p) => acc + (p.planejado || 0), 0);
            const isHol = isBrazilHoliday(dateStr);
            const weekend = isWeekend(day);

            const entries: TooltipEntry[] = dayPlans
                .filter(p => p.planejado > 0)
                .map(p => {
                    const suite = projectSuites.find(s => s.id === p.suite_id);
                    return {
                        suiteId: p.suite_id,
                        suiteName: suite?.nome ?? p.suite_id,
                        frente: suite?.frente_responsavel,
                        planejado: p.planejado,
                    };
                });

            return {
                date: dateStr,
                label: format(day, 'dd/MM', { locale: ptBR }),
                total,
                entries,
                isHoliday: isHol,
                holidayName: isHol ? getHolidayName(dateStr) : null,
                isWeekend: weekend,
            };
        });
    }, [projectPlans, projectSuites]);

    // KPIs
    const kpis = useMemo(() => {
        const workingDays = chartData.filter(d => !d.isWeekend && !d.isHoliday);
        const overloaded = workingDays.filter(d => capacidade > 0 && d.total > capacidade);
        const totalCTs = workingDays.reduce((acc, d) => acc + d.total, 0);
        const maxDay = workingDays.reduce((max, d) => d.total > max ? d.total : max, 0);
        return { workingDays: workingDays.length, overloaded: overloaded.length, totalCTs, maxDay };
    }, [chartData, capacidade]);

    // Paginação da tabela
    const totalPages = Math.max(1, Math.ceil(projectSuites.length / tablePageSize));
    const pagedSuites = projectSuites.slice((tablePage - 1) * tablePageSize, tablePage * tablePageSize);

    if (!activeProjectId) {
        return (
            <div className="flex flex-col items-center justify-center h-60 gap-4 text-center">
                <div className="w-16 h-16 rounded-full bg-orange-500/10 flex items-center justify-center">
                    <AlertTriangle size={32} className="text-orange-500" />
                </div>
                <div>
                    <h4 className="font-bold text-[var(--text-primary)]">{t('dashboard_page.empty_title')}</h4>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">{t('workload_capacity.no_project_selected')}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            {/* ── Configuração do Time (topo, colapsável) ── */}
            <div className="ui-card overflow-hidden p-0">
                <button
                    type="button"
                    onClick={() => setConfigOpen(o => !o)}
                    className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-white/5 transition-colors"
                >
                    <div className="flex items-center gap-2">
                        <Settings size={15} className="text-[var(--text-secondary)]" />
                        <span className="text-sm font-semibold text-[var(--text-primary)]">{t('workload_capacity.config_title')}</span>
                        {capacidadeDia > 0 && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 font-medium">
                                {capacidadeDia} CTs/dia
                            </span>
                        )}
                    </div>
                    <ChevronDown
                        size={16}
                        className={`text-[var(--text-secondary)] transition-transform duration-200 ${configOpen ? 'rotate-180' : ''}`}
                    />
                </button>
                {configOpen && (
                    <div className="border-t border-[var(--card-border)] px-5 py-4">
                        <p className="text-xs text-[var(--text-secondary)] mb-4">
                            {t('workload_capacity.config_subtitle')}
                        </p>
                        <div className="flex flex-wrap items-end gap-3">
                            <div className="flex flex-col gap-1">
                                <label className="text-xs text-[var(--text-secondary)]">{t('workload_capacity.capacity_per_day_label')}</label>
                                <input
                                    type="number"
                                    min={0}
                                    value={capacidadeDia}
                                    onChange={(e) => setCapacidadeDia(Number(e.target.value) || 0)}
                                    className="ui-input w-36 text-sm"
                                    placeholder="Ex: 30"
                                />
                            </div>
                            <div className="flex flex-col gap-1">
                                <label className="text-xs text-[var(--text-secondary)]">{t('workload_capacity.retest_multiplier_label')}</label>
                                <input
                                    type="number"
                                    min={0.1}
                                    step={0.1}
                                    value={metaReteste}
                                    onChange={(e) => setMetaReteste(Number(e.target.value) || 1.6)}
                                    className="ui-input w-28 text-sm"
                                    placeholder="Ex: 1.6"
                                />
                            </div>
                            <div className="flex flex-col gap-1">
                                <label className="text-xs text-[var(--text-secondary)]">{t('workload_capacity.processing_label')}</label>
                                <select
                                    value={processarCapacidade}
                                    onChange={(e) => setProcessarCapacidade(Number(e.target.value))}
                                    className="ui-input w-28 text-sm"
                                >
                                    <option value={1}>{t('management_page.open_planning_yes')}</option>
                                    <option value={0}>{t('management_page.open_planning_no')}</option>
                                </select>
                            </div>
                            <button
                                onClick={() => { void saveTeamConfig(); }}
                                className="ui-btn-primary px-4 py-2 rounded-lg text-sm"
                            >
                                {t('workload_capacity.save_config')}
                            </button>
                        </div>
                        {capacidadeDia > 0 && (
                            <p className="text-xs text-[var(--text-secondary)] mt-3">
                                Necessidade com reteste (×{metaReteste}): <strong className="text-orange-400">
                                    {(capacidadeDia * metaReteste).toFixed(1)} CT/dia necessários
                                </strong>
                                {processarCapacidade === 0 && <span className="ml-2 text-amber-400">(monitoramento desativado)</span>}
                            </p>
                        )}
                    </div>
                )}
            </div>

            {/* ── Alerta obrigatório RN-CAP-03: plano > capacidade (não trava publicação) ── */}
            {processarCapacidade === 1 && capacidade > 0 && kpis.overloaded > 0 && (
                <div
                    role="alert"
                    className="rounded-2xl border border-amber-400/50 bg-amber-400/10 px-4 py-3 flex items-start gap-3"
                >
                    <AlertTriangle className="text-amber-400 shrink-0 mt-0.5" size={20} />
                    <div className="flex-1">
                        <p className="text-sm font-bold text-amber-300">
                            O plano do dia passa da capacidade do time
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] mt-1">
                            {kpis.overloaded} dia(s) útil(eis) com carga acima de {capacidade} CTs/dia
                            (pico {kpis.maxDay} CTs). Aviso obrigatório neste ciclo — publicação não é bloqueada.
                        </p>
                    </div>
                </div>
            )}

            {/* ── Seção 1: KPIs ── */}
            <div className="ui-card overflow-hidden p-0">
                <button
                    type="button"
                    onClick={() => setKpiOpen(o => !o)}
                    className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-white/5 transition-colors"
                >
                    <span className="text-base font-bold text-[var(--text-primary)]">Métricas de Capacidade</span>
                    <ChevronDown size={18} className={`text-[var(--text-secondary)] transition-transform duration-200 ${kpiOpen ? 'rotate-180' : ''}`} />
                </button>
                {kpiOpen && (
                    <div className="border-t border-[var(--card-border)] px-5 py-4">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {[
                                { label: 'Suítes cadastradas', value: projectSuites.length, icon: Users, color: 'text-blue-400' },
                                { label: 'Dias úteis mapeados', value: kpis.workingDays, icon: Calendar, color: 'text-teal-400' },
                                { label: 'CTs planejados (total)', value: kpis.totalCTs, icon: TrendingUp, color: 'text-orange-400' },
                                { label: 'Dias acima da meta', value: kpis.overloaded, icon: AlertTriangle, color: kpis.overloaded > 0 ? 'text-red-400' : 'text-teal-400' },
                            ].map(({ label, value, icon: Icon, color }) => (
                                <div key={label} className="bg-white/5 rounded-xl flex items-center gap-3 p-3 border border-[var(--card-border)]">
                                    <div className={`w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center shrink-0 ${color}`}>
                                        <Icon size={18} />
                                    </div>
                                    <div>
                                        <p className="text-xl font-black text-[var(--text-primary)]">{value}</p>
                                        <p className="text-[10px] text-[var(--text-secondary)] leading-tight">{label}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* ── Seção 2: Gráfico de carga ── */}
            <div className="ui-card overflow-hidden p-0">
                <button
                    type="button"
                    onClick={() => setChartOpen(o => !o)}
                    className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-white/5 transition-colors"
                >
                    <div>
                        <span className="text-base font-bold text-[var(--text-primary)]">Distribuição de Carga × Capacidade Diária</span>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                            Barras <span className="text-red-400 font-semibold">vermelhas</span> excedem a meta diária
                        </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                        {capacidade > 0 && (
                            <span className="text-[11px] text-teal-400 border border-dashed border-teal-500/40 rounded-lg px-3 py-1.5 font-semibold">
                                Meta: {capacidade} CTs/dia
                            </span>
                        )}
                        <ChevronDown size={18} className={`text-[var(--text-secondary)] transition-transform duration-200 ${chartOpen ? 'rotate-180' : ''}`} />
                    </div>
                </button>
                {chartOpen && (
                <div className="border-t border-[var(--card-border)] px-5 py-4 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="font-bold text-[var(--text-primary)]">Distribuição de Carga × Capacidade Diária</h3>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                            Total de CTs planejados por dia útil · barras <span className="text-red-400 font-semibold">vermelhas</span> excedem a meta
                        </p>
                    </div>
                    {capacidade > 0 && (
                        <div className="text-[11px] text-[var(--text-secondary)] border border-dashed border-teal-500/40 text-teal-400 rounded-lg px-3 py-1.5 font-semibold">
                            Meta: {capacidade} CTs/dia
                        </div>
                    )}
                </div>

                {chartData.length === 0 ? (
                    <div className="flex items-center justify-center h-48 text-sm text-[var(--text-secondary)]">
                        Nenhum plano de distribuição cadastrado para este projeto.
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }} barSize={18}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" vertical={false} />
                            <XAxis
                                dataKey="label"
                                tick={{ fontSize: 10, fill: 'var(--text-secondary)' }}
                                axisLine={false}
                                tickLine={false}
                            />
                            <YAxis
                                tick={{ fontSize: 10, fill: 'var(--text-secondary)' }}
                                axisLine={false}
                                tickLine={false}
                                width={32}
                            />
                            {capacidade > 0 && (
                                <ReferenceLine
                                    y={capacidade}
                                    stroke="#14b8a6"
                                    strokeDasharray="6 3"
                                    strokeWidth={1.5}
                                    label={{ value: `Meta ${capacidade}`, position: 'insideTopRight', fontSize: 10, fill: '#14b8a6' }}
                                />
                            )}
                            <Tooltip
                                content={<CustomTooltip capacidade={capacidade} />}
                                cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                            />
                            <Bar dataKey="total" radius={[4, 4, 0, 0]}>
                                {chartData.map((entry, i) => {
                                    let fill = '#14b8a6'; // teal — normal
                                    if (entry.isHoliday || entry.isWeekend) fill = 'rgba(255,255,255,0.08)';
                                    else if (capacidade > 0 && entry.total > capacidade) fill = '#ef4444'; // red — acima
                                    else if (entry.total === 0) fill = 'rgba(255,255,255,0.08)';
                                    return <Cell key={i} fill={fill} />;
                                })}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                )}

                {/* Legenda */}
                <div className="flex items-center gap-4 text-[11px] text-[var(--text-secondary)] border-t border-[var(--card-border)] pt-3">
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-teal-400 inline-block" /> Dentro da meta</span>
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-red-500 inline-block" /> Acima da meta</span>
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-white/10 inline-block" /> Feriado / fim de semana</span>
                </div>
                </div>
                )}
            </div>

            {/* ── Seção 3: Tabela de suítes ── */}
            <div className="ui-card overflow-hidden p-0">
                <button
                    type="button"
                    onClick={() => setTableOpen(o => !o)}
                    className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-white/5 transition-colors"
                >
                    <div className="flex items-center gap-3">
                        <span className="text-base font-bold text-[var(--text-primary)]">Suítes do Projeto</span>
                        <span className="text-xs bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/20">
                            {projectSuites.length} {projectSuites.length === 1 ? 'suíte' : 'suítes'}
                        </span>
                    </div>
                    <ChevronDown size={18} className={`text-[var(--text-secondary)] transition-transform duration-200 ${tableOpen ? 'rotate-180' : ''}`} />
                </button>
                {tableOpen && (
                <div className="border-t border-[var(--card-border)]">
                <table className="w-full">
                    <thead>
                        <tr className="border-b border-[var(--card-border)] text-[var(--text-secondary)] text-[11px] tracking-wide">
                            <th className="px-5 py-3 font-medium text-left">Suíte</th>
                            <th className="px-5 py-3 font-medium">Frente</th>
                            <th className="px-5 py-3 font-medium text-center">Início</th>
                            <th className="px-5 py-3 font-medium text-center">Fim</th>
                            <th className="px-5 py-3 font-medium text-center">CTs</th>
                            <th className="px-5 py-3 font-medium text-center">Carga total</th>
                            <th className="px-5 py-3 font-medium text-center">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {pagedSuites.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="px-5 py-10 text-center text-sm text-[var(--text-secondary)]">
                                    Nenhuma suíte cadastrada para este projeto.
                                </td>
                            </tr>
                        ) : pagedSuites.map(suite => {
                            const suitePlans = projectPlans.filter(p => p.suite_id === suite.id);
                            const suiteTotal = suitePlans.reduce((a, p) => a + (p.planejado || 0), 0);
                            const maxDayCT = suitePlans.reduce((max, p) => p.planejado > max ? p.planejado : max, 0);
                            const overloaded = capacidade > 0 && maxDayCT > capacidade;
                            return (
                                <tr key={suite.id} className="hover:bg-white/[0.03] transition-colors">
                                    <td className="px-5 py-3">
                                        <p className="text-sm font-bold text-[var(--text-primary)] truncate max-w-[200px]">{suite.nome}</p>
                                        {suite.cenario && (
                                            <p className="text-[10px] text-[var(--text-secondary)] truncate max-w-[200px]">{suite.cenario}</p>
                                        )}
                                    </td>
                                    <td className="px-5 py-3 text-center">
                                        {suite.frente_responsavel
                                            ? <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400">{suite.frente_responsavel}</span>
                                            : <span className="text-[var(--text-secondary)]/30">—</span>}
                                    </td>
                                    <td className="px-5 py-3 text-center text-xs text-[var(--text-secondary)]">
                                        {suite.data_inicio ? format(parseISO(suite.data_inicio), 'dd/MM/yy') : '—'}
                                    </td>
                                    <td className="px-5 py-3 text-center text-xs text-[var(--text-secondary)]">
                                        {suite.data_fim ? format(parseISO(suite.data_fim), 'dd/MM/yy') : '—'}
                                    </td>
                                    <td className="px-5 py-3 text-center font-bold text-[var(--text-primary)]">
                                        {suite.total_cts ?? 0}
                                    </td>
                                    <td className="px-5 py-3 text-center">
                                        <span className={`text-xs font-bold ${overloaded ? 'text-red-400' : suiteTotal > 0 ? 'text-teal-400' : 'text-[var(--text-secondary)]'}`}>
                                            {suiteTotal > 0 ? `${suiteTotal} CTs` : '—'}
                                        </span>
                                    </td>
                                    <td className="px-5 py-3 text-center">
                                        <span className={`text-[10px] font-semibold px-2 py-1 rounded-full ${
                                            suite.status === 'Concluído' ? 'bg-teal-500/10 text-teal-400 border border-teal-500/20' :
                                            suite.status === 'Em Progresso' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                                            suite.status === 'Não Iniciado' ? 'bg-slate-500/10 text-slate-400 border border-slate-500/20' :
                                            'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                                        }`}>
                                            {suite.status ?? 'Planejamento'}
                                        </span>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                <PaginationBar
                    currentPage={tablePage}
                    totalPages={totalPages}
                    totalItems={projectSuites.length}
                    pageSize={tablePageSize}
                    pageSizeOptions={[10, 20, 50]}
                    onPageChange={setTablePage}
                    onPageSizeChange={(s) => { setTablePageSize(s); setTablePage(1); }}
                    itemLabel="suíte"
                />
                </div>
                )}
            </div>
        </div>
    );
}
