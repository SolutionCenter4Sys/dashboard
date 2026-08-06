/**
 * PlanningEditor — modal de cadastro de suítes de teste.
 *
 * Modos:
 *  - Novo  (selectedSuiteId = null): múltiplos cards, scroll, salva em batch.
 *  - Edição (selectedSuiteId ≠ null): card único pré-populado, salva individualmente.
 */
import { useState, useEffect, useCallback, useRef, useId } from 'react';
import { Save, RefreshCw, AlertTriangle, X, Plus, Trash2, ChevronDown, ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { clsx } from 'clsx';
import { toast } from 'sonner';
import type { TestSuite, DailyPlan } from '../../types';
import { redistributeCTs } from '../../utils/redistributeCTs';
import { isBrazilHoliday, getHolidayName } from '../../utils/brazilHolidays';
import { generateUUID } from '../../utils/generateUUID';

// ── Constantes ────────────────────────────────────────────────────────────────

const FRENTES_SUGERIDAS = [
    'Frontend', 'Backend', 'Mobile', 'API / Integrações',
    'Banco de Dados', 'Infraestrutura', 'Segurança',
    'Performance', 'Acessibilidade', 'Negócio / Regras',
];

const today = new Date().toISOString().split('T')[0];

// ── Tipos internos ────────────────────────────────────────────────────────────

export interface SuiteFormData extends Partial<TestSuite> {
    _origInicio?: string;
    _origFim?: string;
}

export interface SuiteItem {
    id: string;
    formData: SuiteFormData;
    distribution: DailyPlan[];
    showDistribution: boolean;
}

export interface BatchSuiteItem {
    tempId: string;
    formData: Partial<TestSuite>;
    distribution: DailyPlan[];
}

function emptyFormData(): SuiteFormData {
    return {
        nome: '',
        frente_responsavel: '',
        cenario: '',
        total_cenarios: 0,
        total_cts: 0, // espelha total_cenarios
        data_inicio: today,
        data_fim: today,
        versao_planejamento: 0,
        status: 'Planejamento',
        entra_nos_totais: true,
    };
}

function newItem(): SuiteItem {
    const fd = emptyFormData();
    return { id: generateUUID(), formData: fd, distribution: [], showDistribution: false };
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface PlanningEditorProps {
    isOpen: boolean;
    /** Quando true, renderiza como bloco inline em vez de modal flutuante */
    inline?: boolean;
    selectedSuiteId: string | null;
    // props de edição (modo único)
    formData: Partial<TestSuite>;
    distribution: DailyPlan[];
    showDistribution: boolean;
    isDistributionValid: boolean;
    distributionDiff: number;
    totalPlanned: number;
    onFormChange: (data: Partial<TestSuite>) => void;
    onDistributionChange: (plans: DailyPlan[]) => void;
    onRedistribute: () => void;
    onSave: () => void;
    onBatchSave: (batch: BatchSuiteItem[]) => Promise<void>;
    onClose: () => void;
    onToggleDistribution: () => void;
    /** Suítes importadas para pré-popular o editor em batch */
    importedSuites?: Omit<TestSuite, 'id' | 'created_at'>[];
    /** Incrementar para disparar carregamento das importedSuites */
    importKey?: number;
}

// ── Componente ────────────────────────────────────────────────────────────────

export function PlanningEditor({
    isOpen,
    inline = false,
    selectedSuiteId,
    formData: extFormData,
    distribution: extDistribution,
    showDistribution: extShowDist,
    isDistributionValid: extIsValid,
    distributionDiff: extDiff,
    totalPlanned: extTotalPlanned,
    onFormChange,
    onDistributionChange,
    onRedistribute,
    onSave,
    onBatchSave,
    onClose,
    onToggleDistribution,
    importedSuites,
    importKey,
}: PlanningEditorProps) {
    const isEditMode = !!selectedSuiteId;

    // Estado interno do batch (modo novo)
    const [items, setItems] = useState<SuiteItem[]>([newItem()]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Reseta ao abrir (somente se não vier de importação)
    useEffect(() => {
        if (isOpen && !isEditMode) {
            setItems([newItem()]);
            setCurrentIndex(0);
        }
    }, [isOpen, isEditMode]);

    // Carrega suítes importadas quando importKey muda
    useEffect(() => {
        if (!importKey || !importedSuites || importedSuites.length === 0) return;
        const loaded: SuiteItem[] = importedSuites.map(suite => ({
            id: generateUUID(),
            formData: {
                nome: suite.nome,
                frente_responsavel: suite.frente_responsavel ?? '',
                cenario: suite.cenario ?? '',
                total_cenarios: suite.total_cenarios ?? 0,
                total_cts: suite.total_cts ?? 0,
                data_inicio: suite.data_inicio ?? new Date().toISOString().split('T')[0],
                data_fim: suite.data_fim ?? new Date().toISOString().split('T')[0],
                versao_planejamento: suite.versao_planejamento ?? 0,
                status: suite.status ?? 'Planejamento',
                entra_nos_totais: suite.entra_nos_totais !== false,
            },
            distribution: [],
            showDistribution: false,
        }));
        setItems(loaded);
        setCurrentIndex(0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [importKey]);

    // ── Helpers de item ───────────────────────────────────────────────────────

    const updateItem = useCallback((id: string, patch: Partial<SuiteItem>) => {
        setItems(prev => prev.map(it => it.id === id ? { ...it, ...patch } : it));
    }, []);

    const updateFormData = useCallback((id: string, fd: Partial<SuiteFormData>) => {
        setItems(prev => prev.map(it => {
            if (it.id !== id) return it;
            const merged: SuiteFormData = { ...it.formData, ...fd };

            // Auto-incrementa versão de planejamento quando datas mudam (após ter sido salvo uma vez)
            if (
                it.formData._origInicio !== undefined &&
                (fd.data_inicio !== undefined || fd.data_fim !== undefined)
            ) {
                const newInicio = fd.data_inicio ?? it.formData.data_inicio;
                const newFim = fd.data_fim ?? it.formData.data_fim;
                const datesChanged =
                    newInicio !== it.formData._origInicio ||
                    newFim !== it.formData._origFim;
                if (datesChanged) {
                    const base = it.formData._origInicio !== undefined ? (it.formData.versao_planejamento ?? 0) : 0;
                    merged.versao_planejamento = base + 1;
                }
            }

            return { ...it, formData: merged };
        }));
    }, []);

    const distributeItem = useCallback((id: string) => {
        setItems(prev => prev.map(it => {
            if (it.id !== id) return it;
            const dist = redistributeCTs({
                dataInicio: it.formData.data_inicio ?? '',
                dataFim: it.formData.data_fim ?? '',
                totalCTs: it.formData.total_cts ?? 0,
                existingDistribution: it.distribution,
                suiteId: id,
            });
            return { ...it, distribution: dist, showDistribution: dist.length > 0 };
        }));
    }, []);

    /** Zera todos os valores da grade mantendo os dias — para preenchimento manual */
    const clearItemDist = useCallback((id: string) => {
        setItems(prev => prev.map(it => {
            if (it.id !== id) return it;
            const zeroed = it.distribution.map(d => ({ ...d, planejado: 0 }));
            return { ...it, distribution: zeroed, showDistribution: true };
        }));
    }, []);

    const addItem = useCallback(() => {
        const ni = newItem();
        setItems(prev => {
            const next = [...prev, ni];
            setCurrentIndex(next.length - 1);
            return next;
        });
    }, []);

    const removeItem = useCallback((id: string) => {
        setItems(prev => {
            if (prev.length <= 1) return prev;
            const next = prev.filter(it => it.id !== id);
            setCurrentIndex(ci => Math.min(ci, next.length - 1));
            return next;
        });
    }, []);

    // ── Validação de item ──────────────────────────────────────────────────────
    // Mínimo para salvar: nome + datas. Total CTs é aviso (não bloqueante).
    const isItemValid = (it: SuiteItem) =>
        !!(it.formData.nome?.trim()) &&
        !!(it.formData.data_inicio) &&
        !!(it.formData.data_fim);

    // ── Save batch ────────────────────────────────────────────────────────────

    const handleBatchSave = async () => {
        const validItems = items.filter(isItemValid);
        if (validItems.length === 0) {
            const missing: string[] = [];
            const sample = items[0];
            if (!sample?.formData.nome?.trim()) missing.push('Nome');
            if (!sample?.formData.data_inicio) missing.push('Data Início');
            if (!sample?.formData.data_fim) missing.push('Data Fim');
            const detail = missing.length > 0 ? `: ${missing.join(', ')}` : '';
            toast.error(`Nenhuma suíte válida para salvar. Preencha os campos obrigatórios${detail}.`);
            return;
        }
        setIsSaving(true);
        try {
            await onBatchSave(validItems.map(it => ({
                tempId: it.id,
                formData: it.formData,
                distribution: it.distribution,
            })));
        } finally {
            setIsSaving(false);
        }
    };

    if (!isOpen) return null;

    const validCount = items.filter(isItemValid).length;
    const invalidCount = items.length - validCount;
    const safeIndex = Math.min(currentIndex, items.length - 1);
    const currentItem = items[safeIndex];

    // ── RENDER ────────────────────────────────────────────────────────────────

    // Conteúdo do editor (compartilhado entre modal e inline)
    const editorContent = (
        <div className={clsx(
            'bg-[var(--surface)] border border-[var(--card-border)] rounded-2xl',
            inline
                ? 'w-full'
                : 'w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden'
        )}
            onClick={inline ? undefined : e => e.stopPropagation()}
        >
                {/* ── Header ── */}
                <div className={clsx(
                    'flex items-center justify-between gap-3 border-b border-[var(--card-border)] shrink-0',
                    inline ? 'px-6 py-4' : 'px-6 py-4'
                )}>
                    <div>
                        {!inline && (
                            <h3 className="text-base font-bold text-[var(--text-primary)]">
                                {isEditMode ? 'Editar Suíte de Testes' : 'Cadastrar Suítes de Testes'}
                            </h3>
                        )}
                        <p className={clsx('text-[var(--text-secondary)]', inline ? 'text-sm' : 'text-xs mt-0.5')}>
                            {isEditMode
                                ? 'Altere os campos e salve.'
                                : invalidCount > 0
                                    ? <span>
                                        <span className="text-teal-400 font-semibold">{validCount} pronta{validCount !== 1 ? 's' : ''}</span>
                                        {' · '}
                                        <span className="text-rose-400 font-semibold">{invalidCount} sem nome ou datas</span>
                                        {' — '}
                                        <span className="text-[10px]">Nome e Datas são obrigatórios</span>
                                      </span>
                                    : <span className="text-teal-400 font-semibold">{validCount} suíte{validCount !== 1 ? 's' : ''} pronta{validCount !== 1 ? 's' : ''} para salvar</span>}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        {isEditMode ? (
                            <button
                                onClick={onSave}
                                disabled={extDistribution.length > 0 && !extIsValid}
                                className={clsx(
                                    'px-4 py-2 rounded-lg flex items-center gap-2 text-white text-sm font-semibold transition-colors',
                                    extDistribution.length > 0 && !extIsValid
                                        ? 'bg-gray-500 opacity-50 cursor-not-allowed'
                                        : 'bg-[var(--brand-accent)] hover:bg-[#e94a10]'
                                )}
                            >
                                <Save size={14} />
                                Salvar alterações
                            </button>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={addItem}
                                    className="px-3 py-2 rounded-lg flex items-center gap-1.5 text-sm font-semibold border border-[var(--brand-accent)]/50 text-[var(--brand-accent)] hover:bg-[var(--brand-accent)]/10 transition-colors"
                                >
                                    <Plus size={14} />
                                    Nova suíte
                                </button>
                                <button
                                    type="button"
                                    onClick={handleBatchSave}
                                    disabled={validCount === 0 || isSaving}
                                    className="px-4 py-2 rounded-lg flex items-center gap-2 text-white text-sm font-semibold bg-[var(--brand-accent)] hover:bg-[#e94a10] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                    title={invalidCount > 0 ? `${invalidCount} suíte${invalidCount > 1 ? 's' : ''} incompleta${invalidCount > 1 ? 's' : ''} serão ignoradas` : ''}
                                >
                                    <Save size={14} />
                                    {isSaving
                                        ? 'Salvando…'
                                        : invalidCount > 0
                                            ? `Salvar ${validCount} de ${items.length}`
                                            : `Salvar ${validCount > 1 ? `${validCount} suítes` : 'suíte'}`}
                                </button>
                            </>
                        )}
                        <button
                            onClick={onClose}
                            className={clsx(
                                'rounded-lg border border-[var(--card-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 transition-colors',
                                inline ? 'px-3 py-2 flex items-center gap-1.5 text-xs font-semibold' : 'p-2'
                            )}
                        >
                            <X size={inline ? 13 : 15} />
                            {inline && 'Fechar'}
                        </button>
                    </div>
                </div>

                {/* ── Miniaturas de navegação (apenas batch) ── */}
                {!isEditMode && items.length > 1 && (
                    <div className="flex items-center gap-2 px-6 py-2.5 border-b border-[var(--card-border)] overflow-x-auto custom-scrollbar shrink-0">
                        {items.map((it, idx) => {
                            const valid = isItemValid(it);           // nome + datas ok
                            const hasCTs = (it.formData.total_cenarios ?? 0) > 0;
                            const hasName = !!it.formData.nome?.trim();
                            const isActive = idx === safeIndex;
                            // teal = pronta; amber = sem CTs mas salvável; rose = sem nome/datas
                            const colorClass = isActive
                                ? 'bg-[var(--brand-accent)] border-[var(--brand-accent)] text-white'
                                : !valid
                                    ? hasName
                                        ? 'border-rose-500/40 text-rose-400 hover:border-rose-500/60 bg-rose-500/5'
                                        : 'border-dashed border-[var(--card-border)] text-[var(--text-secondary)] hover:border-[var(--brand-accent)]/40'
                                    : hasCTs
                                        ? 'border-teal-500/40 text-[var(--text-primary)] hover:border-teal-500/70 bg-teal-500/5'
                                        : 'border-amber-500/40 text-[var(--text-primary)] hover:border-amber-500/60 bg-amber-500/5';
                            const dotColor = !valid ? 'bg-rose-400' : hasCTs ? 'bg-teal-400' : 'bg-amber-400';
                            const titleHint = !valid
                                ? 'Campos obrigatórios pendentes: Nome e/ou Datas'
                                : !hasCTs
                                    ? 'Total CTs não preenchido (recomendado)'
                                    : (it.formData.nome ?? '');
                            return (
                                <button
                                    key={it.id}
                                    type="button"
                                    onClick={() => setCurrentIndex(idx)}
                                    title={titleHint}
                                    className={clsx(
                                        'relative shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all',
                                        colorClass
                                    )}
                                >
                                    <span className={clsx(
                                        'w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-black',
                                        isActive ? 'bg-white/20' : !valid ? 'bg-rose-500/20' : hasCTs ? 'bg-teal-500/20' : 'bg-amber-500/20'
                                    )}>
                                        {idx + 1}
                                    </span>
                                    <span className="max-w-[120px] truncate">
                                        {hasName ? it.formData.nome : 'Sem título'}
                                    </span>
                                    {/* Dot indicando status */}
                                    {!isActive && (
                                        <span className={clsx('w-1.5 h-1.5 rounded-full shrink-0', dotColor)} />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* ── Corpo com scroll ── */}
                <div ref={scrollRef} className={clsx(
                    'custom-scrollbar p-6',
                    !inline && 'overflow-y-auto flex-1'
                )}>
                    {isEditMode ? (
                        <SuiteCard
                            item={{
                                id: selectedSuiteId!,
                                formData: extFormData,
                                distribution: extDistribution,
                                showDistribution: extShowDist,
                            }}
                            index={0}
                            canRemove={false}
                            inline={inline}
                            isDistributionValid={extIsValid}
                            distributionDiff={extDiff}
                            totalPlanned={extTotalPlanned}
                            onFormChange={(_id, fd) => onFormChange(fd)}
                            onDistChange={(_id, dist) => onDistributionChange(dist)}
                            onRedistribute={(_id) => onRedistribute()}
                            onClearDist={(_id) => onDistributionChange(extDistribution.map(d => ({ ...d, planejado: 0 })))}
                            onRemove={() => undefined}
                            onToggleDist={(_id) => onToggleDistribution()}
                        />
                    ) : currentItem ? (
                        (() => {
                            const itemTotal = currentItem.distribution.reduce((a, c) => a + c.planejado, 0);
                            const itemTotalExec = currentItem.distribution.reduce((a, c) => a + (c.executado || 0), 0);
                            const expected = itemTotalExec > 0 ? itemTotalExec : (currentItem.formData.total_cts || 0);
                            const isValid = itemTotal === expected;
                            const diff = itemTotal - expected;
                            return (
                                <SuiteCard
                                    item={currentItem}
                                    index={safeIndex}
                                    canRemove={items.length > 1}
                                    inline={inline}
                                    isDistributionValid={isValid}
                                    distributionDiff={diff}
                                    totalPlanned={itemTotal}
                                    onFormChange={updateFormData}
                                    onDistChange={(id, dist) => updateItem(id, { distribution: dist })}
                                    onRedistribute={distributeItem}
                                    onClearDist={clearItemDist}
                                    onRemove={removeItem}
                                    onToggleDist={(id) => updateItem(id, {
                                        showDistribution: !currentItem.showDistribution,
                                    })}
                                />
                            );
                        })()
                    ) : null}
                </div>

                {/* ── Paginação inferior (apenas batch) ── */}
                {!isEditMode && (
                    <div className={clsx(
                        'flex items-center justify-between px-6 py-3 border-t border-[var(--card-border)]',
                        !inline && 'shrink-0 bg-[var(--surface)]'
                    )}>
                        <button
                            type="button"
                            onClick={() => setCurrentIndex(i => Math.max(0, i - 1))}
                            disabled={safeIndex === 0}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--card-border)] text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                        >
                            <ChevronLeft size={15} />
                            Anterior
                        </button>

                        <span className="text-xs text-[var(--text-secondary)]">
                            Suíte <strong className="text-[var(--text-primary)]">{safeIndex + 1}</strong> de{' '}
                            <strong className="text-[var(--text-primary)]">{items.length}</strong>
                        </span>

                        <button
                            type="button"
                            onClick={() => setCurrentIndex(i => Math.min(items.length - 1, i + 1))}
                            disabled={safeIndex === items.length - 1}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--card-border)] text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                        >
                            Próxima
                            <ChevronRight size={15} />
                        </button>
                    </div>
                )}
        </div>
    );

    if (inline) {
        return editorContent;
    }

    return (
        <div
            className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={onClose}
        >
            <div className="w-full max-w-4xl max-h-[90vh]">
                {editorContent}
            </div>
        </div>
    );
}

// ══════════════════════════════════════════════════════════════════════════════
// SuiteCard — formulário de uma única suíte
// ══════════════════════════════════════════════════════════════════════════════

interface SuiteCardProps {
    item: SuiteItem | { id: string; formData: Partial<TestSuite>; distribution: DailyPlan[]; showDistribution: boolean };
    index: number;
    canRemove: boolean;
    isDistributionValid: boolean;
    distributionDiff: number;
    totalPlanned: number;
    inline?: boolean;
    onFormChange: (id: string, fd: Partial<SuiteFormData>) => void;
    onDistChange: (id: string, dist: DailyPlan[]) => void;
    onRedistribute: (id: string) => void;
    onClearDist: (id: string) => void;
    onRemove: (id: string) => void;
    onToggleDist: (id: string) => void;
}

function SuiteCard({
    item,
    index,
    canRemove,
    isDistributionValid,
    distributionDiff,
    totalPlanned: _totalPlanned,
    inline = false,
    onFormChange,
    onDistChange,
    onRedistribute,
    onClearDist,
    onRemove,
    onToggleDist,
}: SuiteCardProps) {
    const { t } = useTranslation();
    const fd = item.formData;
    const dist = item.distribution;
    const showDist = item.showDistribution;

    const replanLabel = (v: number) => v === 0 ? 'Original' : `Replan ${v}`;

    // Validação de campos obrigatórios (nome + datas = bloqueantes; CTs = aviso)
    const missingNome = !fd.nome?.trim();
    const missingInicio = !fd.data_inicio;
    const missingFim = !fd.data_fim;
    const missingCTs = (fd.total_cenarios ?? 0) <= 0;
    const hasBlockingErrors = missingNome || missingInicio || missingFim;
    const hasErrors = hasBlockingErrors || missingCTs;

    return (
        <div className={clsx(
            'border rounded-xl',
            hasBlockingErrors ? 'border-rose-500/40' : missingCTs ? 'border-amber-500/30' : 'border-[var(--card-border)]'
        )}>
            {/* Faixa de campos pendentes */}
            {hasErrors && (
                <div className={clsx(
                    'flex items-center gap-2 px-4 py-2 border-b rounded-t-xl text-xs font-medium',
                    hasBlockingErrors
                        ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                        : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                )}>
                    <span className={clsx('w-1.5 h-1.5 rounded-full shrink-0', hasBlockingErrors ? 'bg-rose-400' : 'bg-amber-400')} />
                    {hasBlockingErrors ? 'Obrigatórios pendentes: ' : 'Recomendado preencher: '}
                    {hasBlockingErrors
                        ? [missingNome && 'Nome', missingInicio && 'Data Início', missingFim && 'Data Fim'].filter(Boolean).join(' · ')
                        : 'Total CTs'}
                </div>
            )}
            {/* Card header */}
            <div className={clsx(
                'flex items-center gap-3 bg-[var(--input-bg)] border-b border-[var(--card-border)]',
                inline ? 'px-5 py-3.5' : 'px-4 py-3'
            )}>
                <div className={clsx(
                    'rounded-full bg-orange-500/15 border border-orange-500/40 flex items-center justify-center font-bold text-orange-400 shrink-0',
                    inline ? 'w-7 h-7 text-xs' : 'w-6 h-6 text-[11px]'
                )}>
                    {index + 1}
                </div>
                <span className={clsx(
                    'font-semibold text-[var(--text-primary)] flex-1 truncate',
                    inline ? 'text-base' : 'text-sm'
                )}>
                    {fd.nome?.trim() || <span className="text-[var(--text-secondary)]/40 italic">Sem título</span>}
                </span>
                {fd.frente_responsavel && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-500 shrink-0">
                        {fd.frente_responsavel}
                    </span>
                )}
                {canRemove && (
                    <button
                        type="button"
                        onClick={() => onRemove(item.id)}
                        className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0"
                        title="Remover suíte"
                    >
                        <Trash2 size={13} />
                    </button>
                )}
            </div>

            {/* Form fields */}
            <div className={clsx('flex flex-col', inline ? 'p-6 gap-5' : 'p-4 gap-4')}>
                {/* Linha 1: Nome + Frente */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FieldBlock label={t('management_page.suite_title') + ' *'} large={inline}>
                        <input
                            type="text"
                            value={fd.nome ?? ''}
                            onChange={e => onFormChange(item.id, { nome: e.target.value })}
                            placeholder="Ex: Checkout End-to-end"
                            className={clsx('ui-input', inline ? 'text-base py-2.5' : 'text-sm', missingNome && 'border-rose-500/60 focus:border-rose-500')}
                        />
                    </FieldBlock>
                    <FieldBlock label="Frente responsável" large={inline}>
                        <FrenteSelect
                            value={fd.frente_responsavel ?? ''}
                            onChange={v => onFormChange(item.id, { frente_responsavel: v })}
                            large={inline}
                        />
                    </FieldBlock>
                </div>

                {/* Entra nos totais oficiais (Home) */}
                <FieldBlock label="Entra nos totais da Home" large={inline}>
                    <div className="flex gap-2">
                        {([true, false] as const).map((val) => {
                            const active = (fd.entra_nos_totais !== false) === val;
                            return (
                                <button
                                    key={String(val)}
                                    type="button"
                                    onClick={() => onFormChange(item.id, { entra_nos_totais: val })}
                                    className={clsx(
                                        'flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition-all',
                                        active
                                            ? 'border-orange-500/50 bg-orange-500/15 text-orange-400'
                                            : 'border-white/10 text-[var(--text-secondary)] hover:bg-white/5'
                                    )}
                                >
                                    {val ? 'Sim' : 'Não'}
                                </button>
                            );
                        })}
                    </div>
                    <p className="text-[10px] text-[var(--text-secondary)] mt-1">
                        Não: suíte cadastrada para fase futura, fora do cálculo oficial.
                    </p>
                </FieldBlock>

                {/* Linha 2: Cenário */}
                <FieldBlock label="Cenário / Contexto" large={inline}>
                    <input
                        type="text"
                        value={fd.cenario ?? ''}
                        onChange={e => onFormChange(item.id, { cenario: e.target.value })}
                        placeholder="Descreva brevemente o que esta suíte cobre..."
                        className={clsx('ui-input', inline ? 'text-base py-2.5' : 'text-sm')}
                    />
                </FieldBlock>

                {/* Linha 3: Datas + versão */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <FieldBlock label="Data Início *" large={inline}>
                        <input
                            type="date"
                            value={fd.data_inicio ?? ''}
                            onChange={e => onFormChange(item.id, { data_inicio: e.target.value })}
                            className={clsx('ui-input', inline ? 'text-base py-2.5' : 'text-sm', missingInicio && 'border-rose-500/60 focus:border-rose-500')}
                        />
                    </FieldBlock>
                    <FieldBlock label="Data Fim *" large={inline}>
                        <input
                            type="date"
                            value={fd.data_fim ?? ''}
                            onChange={e => onFormChange(item.id, { data_fim: e.target.value })}
                            className={clsx('ui-input', inline ? 'text-base py-2.5' : 'text-sm', missingFim && 'border-rose-500/60 focus:border-rose-500')}
                        />
                    </FieldBlock>
                    <FieldBlock label="Total Cenários / CTs *" large={inline}>
                        <input
                            type="number"
                            min={0}
                            value={fd.total_cenarios ?? 0}
                            onFocus={e => e.target.select()}
                            onChange={e => {
                                const v = parseInt(e.target.value) || 0;
                                // total_cts espelha total_cenarios — são o mesmo valor
                                onFormChange(item.id, { total_cenarios: v, total_cts: v });
                            }}
                            className={clsx('ui-input text-center font-bold', inline ? 'text-base py-2.5' : 'text-sm', missingCTs && 'border-rose-500/60 focus:border-rose-500')}
                        />
                    </FieldBlock>
                    <FieldBlock label="Planejamento" large={inline}>
                        <div className={clsx(
                            'ui-input flex items-center justify-between gap-2 select-none cursor-default',
                            inline ? 'text-base py-2.5' : 'text-sm'
                        )}>
                            <span className={clsx('font-semibold text-[var(--text-primary)]', inline ? 'text-sm' : 'text-xs')}>
                                {replanLabel(fd.versao_planejamento ?? 0)}
                            </span>
                            <div className="flex gap-1">
                                <button
                                    type="button"
                                    onClick={() => onFormChange(item.id, { versao_planejamento: Math.max(0, (fd.versao_planejamento ?? 0) - 1) })}
                                    className={clsx(
                                        'rounded bg-white/10 hover:bg-white/20 flex items-center justify-center text-[var(--text-secondary)] font-bold transition-colors',
                                        inline ? 'w-6 h-6 text-sm' : 'w-5 h-5 text-xs'
                                    )}
                                >−</button>
                                <button
                                    type="button"
                                    onClick={() => onFormChange(item.id, { versao_planejamento: (fd.versao_planejamento ?? 0) + 1 })}
                                    className={clsx(
                                        'rounded bg-white/10 hover:bg-white/20 flex items-center justify-center text-[var(--text-secondary)] font-bold transition-colors',
                                        inline ? 'w-6 h-6 text-sm' : 'w-5 h-5 text-xs'
                                    )}
                                >+</button>
                            </div>
                        </div>
                    </FieldBlock>
                </div>

                {/* Linha 4: Botões de distribuição */}
                <div className="flex items-center gap-2 flex-wrap">
                    {/* Redistribuir automaticamente */}
                    <button
                        type="button"
                        onClick={() => onRedistribute(item.id)}
                        disabled={!fd.data_inicio || !fd.data_fim || !(fd.total_cenarios ?? fd.total_cts)}
                        className="flex-1 ui-btn-primary px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        <RefreshCw size={14} />
                        Redistribuir
                    </button>

                    {/* Ver / ocultar grade de datas */}
                    <button
                        type="button"
                        onClick={() => onToggleDist(item.id)}
                        disabled={dist.length === 0}
                        className={clsx(
                            'px-4 py-2.5 rounded-lg border text-sm font-semibold flex items-center gap-2 transition-colors disabled:opacity-30 disabled:cursor-not-allowed',
                            showDist
                                ? 'border-[var(--brand-accent)]/60 bg-[var(--brand-accent)]/10 text-[var(--brand-accent)]'
                                : 'border-[var(--card-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--brand-accent)]/40'
                        )}
                        title={dist.length === 0 ? 'Distribua os CTs primeiro' : showDist ? 'Ocultar grade de datas' : 'Ver grade de datas'}
                    >
                        <Calendar size={14} />
                        {showDist ? 'Ocultar datas' : 'Ver datas'}
                    </button>

                    {/* Limpar valores — QA preenche manualmente */}
                    {dist.length > 0 && (
                        <button
                            type="button"
                            onClick={() => onClearDist(item.id)}
                            className="px-4 py-2.5 rounded-lg border border-[var(--card-border)] text-[var(--text-secondary)] hover:text-rose-400 hover:border-rose-500/40 text-sm font-semibold flex items-center gap-2 transition-colors"
                            title="Zerar todos os valores — preencher manualmente"
                        >
                            <X size={14} />
                            Limpar
                        </button>
                    )}
                </div>

                {/* Distribuição diária (compacta) */}
                {showDist && dist.length > 0 && (
                    <DistributionGrid
                        distribution={dist}
                        totalPlanned={dist.reduce((a, c) => a + c.planejado, 0)}
                        totalCTs={fd.total_cts ?? 0}
                        isValid={isDistributionValid}
                        diff={distributionDiff}
                        onChange={newDist => onDistChange(item.id, newDist)}
                    />
                )}
            </div>
        </div>
    );
}

// ══════════════════════════════════════════════════════════════════════════════
// DistributionGrid — grade compacta de distribuição diária
// ══════════════════════════════════════════════════════════════════════════════

interface DistributionGridProps {
    distribution: DailyPlan[];
    totalPlanned: number;
    totalCTs: number;
    isValid: boolean;
    diff: number;
    onChange: (dist: DailyPlan[]) => void;
}

function DistributionGrid({ distribution, totalPlanned, totalCTs, isValid, diff, onChange }: DistributionGridProps) {
    const totalExecuted = distribution.reduce((a, c) => a + (c.executado || 0), 0);
    const expected = totalExecuted > 0 ? totalExecuted : totalCTs;
    const refLabel = totalExecuted > 0 ? 'exec.' : 'plan.';

    return (
        <div className="flex flex-col gap-2 border-t border-[var(--card-border)] pt-3">
            <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-wide">
                    Distribuição diária
                </span>
                <span className={clsx(
                    'text-[11px] font-bold px-2.5 py-1 rounded-full border',
                    isValid
                        ? 'text-teal-400 bg-teal-500/10 border-teal-500/30'
                        : 'text-rose-400 bg-rose-500/10 border-rose-500/30 animate-pulse'
                )}>
                    {totalPlanned} / {expected} CTs {refLabel}
                    {!isValid && ` (${diff > 0 ? '+' : ''}${diff})`}
                </span>
            </div>

            {!isValid && (
                <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-2.5 flex items-center gap-2">
                    <AlertTriangle size={13} className="text-rose-500 shrink-0" />
                    <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                        Ajuste os valores para que total distribuído = {expected} CTs. Diferença: {diff > 0 ? '+' : ''}{diff}
                    </p>
                </div>
            )}

            <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5">
                {distribution.map((plan, i) => {
                    const isHoliday = plan.data ? isBrazilHoliday(plan.data) : false;
                    const holidayName = isHoliday && plan.data ? getHolidayName(plan.data) : null;
                    return (
                        <div
                            key={i}
                            title={isHoliday ? `🇧🇷 Feriado: ${holidayName}` : plan.data ?? ''}
                            className={clsx(
                                'flex flex-col gap-1 rounded-lg p-2 border transition-all',
                                isHoliday
                                    ? 'border-red-500/60 bg-red-500/10'
                                    : 'border-[var(--card-border)] bg-[var(--input-bg)]'
                            )}
                        >
                            <label className={clsx(
                                'text-[9px] font-semibold leading-tight truncate',
                                isHoliday ? 'text-red-400' : 'text-[var(--text-secondary)]'
                            )}>
                                {plan.data ? format(parseISO(plan.data), 'dd/MM') : `D${i + 1}`}
                                {isHoliday && ' 🇧🇷'}
                            </label>
                            <input
                                type="number"
                                min={0}
                                value={plan.planejado}
                                onFocus={e => e.target.select()}
                                onChange={e => {
                                    const val = Math.max(0, parseInt(e.target.value) || 0);
                                    const nd = [...distribution];
                                    nd[i] = { ...nd[i], planejado: val };
                                    onChange(nd);
                                }}
                                className={clsx(
                                    'w-full bg-transparent border-0 text-center text-sm font-bold focus:outline-none p-0',
                                    !isValid && plan.planejado > 0 ? 'text-rose-500' : 'text-[var(--text-primary)]'
                                )}
                            />
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ── Combobox de Frente responsável ────────────────────────────────────────────
function FrenteSelect({
    value,
    onChange,
    large = false,
}: {
    value: string;
    onChange: (v: string) => void;
    large?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState(value);
    const ref = useRef<HTMLDivElement>(null);
    const id = useId();

    // Sincroniza query quando o valor externo muda (ex: ao trocar de suíte)
    useEffect(() => { setQuery(value); }, [value]);

    // Fecha ao clicar fora
    useEffect(() => {
        if (!open) return;
        const handler = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [open]);

    const filtered = FRENTES_SUGERIDAS.filter(f =>
        f.toLowerCase().includes(query.toLowerCase())
    );

    const select = (f: string) => {
        onChange(f);
        setQuery(f);
        setOpen(false);
    };

    return (
        <div ref={ref} className="relative" id={id}>
            <div className="relative">
                <input
                    type="text"
                    value={query}
                    placeholder="Digite ou selecione..."
                    className={clsx('ui-input pr-8', large ? 'text-base py-2.5' : 'text-sm')}
                    onFocus={() => setOpen(true)}
                    onChange={e => {
                        setQuery(e.target.value);
                        onChange(e.target.value);
                        setOpen(true);
                    }}
                    onKeyDown={e => {
                        if (e.key === 'Escape') setOpen(false);
                        if (e.key === 'Enter' && filtered.length > 0) { select(filtered[0]); e.preventDefault(); }
                    }}
                />
                <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setOpen(o => !o)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--brand-accent)] transition-colors"
                >
                    <ChevronDown size={14} className={clsx('transition-transform', open && 'rotate-180')} />
                </button>
            </div>

            {open && (
                <ul className="absolute z-[200] mt-1 w-full rounded-xl border border-[var(--card-border)] bg-[var(--surface)] shadow-2xl overflow-hidden max-h-52 overflow-y-auto custom-scrollbar">
                    {filtered.length === 0 ? (
                        <li className="px-3 py-2 text-xs text-[var(--text-secondary)] italic">
                            Nenhuma opção — será salvo como digitado
                        </li>
                    ) : filtered.map(f => (
                        <li
                            key={f}
                            onMouseDown={e => { e.preventDefault(); select(f); }}
                            className={clsx(
                                'px-3 py-2 text-sm cursor-pointer flex items-center gap-2 transition-colors',
                                f === value
                                    ? 'bg-[var(--brand-accent)]/15 text-[var(--brand-accent)] font-semibold'
                                    : 'text-[var(--text-primary)] hover:bg-white/[0.06]'
                            )}
                        >
                            {f === value && <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand-accent)] shrink-0" />}
                            {f}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

// ── Bloco de campo genérico ───────────────────────────────────────────────────
function FieldBlock({ label, children, className, large }: { label: string; children: React.ReactNode; className?: string; large?: boolean }) {
    return (
        <div className={clsx('flex flex-col gap-1.5', className)}>
            <label className={clsx(
                'font-bold text-[var(--text-secondary)] uppercase tracking-wide',
                large ? 'text-xs' : 'text-[10px]'
            )}>{label}</label>
            {children}
        </div>
    );
}
