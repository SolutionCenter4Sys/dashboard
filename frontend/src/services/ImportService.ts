import type { Bug, BugSeverity, BugPriority, BugStatus, TestSuite } from '../types';

export class ImportService {
    static async parseSpreadsheet(file: File): Promise<Record<string, string>[]> {
        const XLSX = await import('xlsx');
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const firstSheet = workbook.SheetNames[0];
        if (!firstSheet) return [];
        const sheet = workbook.Sheets[firstSheet];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

        return rows.map((row) => {
            const normalized: Record<string, string> = {};
            Object.entries(row).forEach(([key, value]) => {
                normalized[key.trim().toLowerCase()] = String(value ?? '').trim();
            });
            return normalized;
        });
    }

    static parseCSV(csvText: string): Record<string, string>[] {
        // Detect separator
        const linesRaw = csvText.split(/\r?\n/).filter(line => line.trim() !== '');
        if (linesRaw.length < 1) return [];

        const firstLine = linesRaw[0];
        const separator = firstLine.includes(';') ? ';' : ',';

        const headers = this.splitLine(linesRaw[0], separator).map(h => h.trim().toLowerCase());
        const results = [];

        for (let i = 1; i < linesRaw.length; i++) {
            const values = this.splitLine(linesRaw[i], separator);
            const obj: Record<string, string> = {};
            headers.forEach((header, index) => {
                obj[header] = values[index] ? values[index].trim() : '';
            });
            results.push(obj);
        }
        return results;
    }

    private static splitLine(line: string, separator: string): string[] {
        const regex = new RegExp(`(?:^|${separator})(?:"([^"]*(?:""[^"]*)*)"|([^${separator}]*))`, 'g');
        const matches = [];
        let match;
        while ((match = regex.exec(line)) !== null) {
            matches.push(match[1] ? match[1].replace(/""/g, '"') : match[2]);
        }
        return matches;
    }

    static mapToBug(raw: Record<string, string>, projectId: string): Omit<Bug, 'id' | 'created_at'> {
        const keys = Object.keys(raw);

        const findValue = (possibleMatches: string[]) => {
            // Priority search based on the array order
            for (const match of possibleMatches) {
                const foundKey = keys.find(k => k.toLowerCase().trim() === match.toLowerCase());
                if (foundKey) return raw[foundKey];
            }
            // Fallback to "includes" if no exact match
            const fallbackKey = keys.find(k => {
                const normalizedKey = k.toLowerCase().trim();
                return possibleMatches.some(m => normalizedKey.includes(m.toLowerCase()));
            });
            return fallbackKey ? raw[fallbackKey] : '';
        };

        return {
            projeto_id: projectId,
            issue_key: findValue(['issue key', 'key', 'id', 'jira', 'bug id', 'código', 'chave', 'pk']) || `BUG-${Math.floor(Math.random() * 1000)}`,
            titulo: findValue(['summary', 'titulo', 'título', 'sumário', 'descrição curta', 'subject', 'assunto', 'name', 'nome']) || 'Sem Título',
            severidade: this.normalizeSeverity(findValue(['severidade', 'severity', 'crítica', 'grau', 'criticity'])),
            prioridade: this.normalizePriority(findValue(['priority', 'prioridade', 'prio'])),
            // In the provided example, 'Workflow' is the actual status, while 'Status' is test progress.
            status: this.normalizeStatus(findValue(['workflow', 'status', 'estado', 'fase', 'state'])),
            categoria: findValue(['component', 'componente', 'categoria', 'category', 'tipo', 'type', 'módulo']) || 'Geral',
            responsavel: findValue(['responsável', 'responsavel', 'assignee', 'dono', 'dev', 'assigned']) || 'Não Atribuído',
            descricao: findValue(['descrição', 'descricao', 'description', 'comentário', 'body', 'detalhes']) || '',
            bloqueante: false,
            status_completude: false,
            enviado_para_dev: false,
        };
    }

    private static normalizeSeverity(val: string): BugSeverity {
        if (!val) return 'Médio';
        const v = val.toLowerCase();
        if (v.includes('crit') || v.includes('bloq') || v.includes('urgent') || v.includes('p0')) return 'Crítico';
        if (v.includes('alt') || v.includes('high') || v === 'h' || v.includes('p1')) return 'Alto';
        if (v.includes('baix') || v.includes('low') || v === 'l' || v.includes('p3')) return 'Baixo';
        return 'Médio';
    }

    private static normalizePriority(val: string): BugPriority {
        if (!val) return 'Média';
        const v = val.toLowerCase();
        if (v.includes('alt') || v.includes('high') || v === 'h' || v.includes('p0') || v.includes('p1')) return 'Alta';
        if (v.includes('baix') || v.includes('low') || v === 'l' || v.includes('p3')) return 'Baixa';
        return 'Média';
    }

    // ── Suítes de Planejamento ─────────────────────────────────────────────────

    /**
     * Converte linhas de planilha em objetos parciais de TestSuite.
     * Aceita cabeçalhos em português ou inglês, com ou sem acento.
     */
    static mapToSuites(
        rows: Record<string, string>[],
        projectId: string,
    ): Omit<TestSuite, 'id' | 'created_at'>[] {
        return rows
            .filter(row => {
                const keys = Object.keys(row);
                // descarta linhas completamente vazias
                return keys.some(k => row[k]?.trim());
            })
            .map(row => {
                const find = (...matches: string[]) => {
                    for (const m of matches) {
                        const k = Object.keys(row).find(
                            k => k.toLowerCase().replace(/[^a-z0-9]/g, '').includes(
                                m.toLowerCase().replace(/[^a-z0-9]/g, '')
                            )
                        );
                        if (k && row[k]?.trim()) return row[k].trim();
                    }
                    return '';
                };

                const nome = find('titulo', 'title', 'nome', 'suite', 'suíte', 'suítes');
                const frente = find('frente', 'responsavel', 'time', 'team', 'squad');
                const cenario = find('cenario', 'contexto', 'context', 'descri');
                const rawInicio = find('inicio', 'start', 'data ini', 'datainicio');
                const rawFim = find('fim', 'end', 'data fim', 'datafim', 'termino');
                const totalRaw = find('total', 'cts', 'cenarios', 'quantidade', 'qtd');
                const replanRaw = find('planejamento', 'versao', 'replan', 'version');

                const parseDate = (raw: string): string => {
                    if (!raw) return new Date().toISOString().split('T')[0];
                    // DD/MM/YYYY
                    const dmyMatch = raw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
                    if (dmyMatch) {
                        const [, d, m, y] = dmyMatch;
                        const year = y.length === 2 ? `20${y}` : y;
                        return `${year}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
                    }
                    // YYYY-MM-DD already
                    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
                    // try native parse
                    const d = new Date(raw);
                    if (!isNaN(d.getTime())) return d.toISOString().split('T')[0];
                    return new Date().toISOString().split('T')[0];
                };

                const totalCTs = Math.max(0, parseInt(totalRaw) || 0);
                const versao = Math.max(0, parseInt(replanRaw) || 0);

                return {
                    projeto_id: projectId,
                    nome: nome || 'Suíte importada',
                    frente_responsavel: frente || null,
                    cenario: cenario || null,
                    data_inicio: parseDate(rawInicio),
                    data_fim: parseDate(rawFim),
                    total_cts: totalCTs,
                    total_cenarios: totalCTs,
                    versao_planejamento: versao,
                    status: 'Planejamento',
                    status_publicacao: 'draft',
                } as Omit<TestSuite, 'id' | 'created_at'>;
            });
    }

    /**
     * Gera o conteúdo CSV do modelo de importação e dispara o download.
     */
    static downloadSuiteTemplate(): void {
        const headers = [
            'Título da Suíte',
            'Frente Responsável',
            'Cenário / Contexto',
            'Data Início',
            'Data Fim',
            'Total de CTs',
            'Planejamento',
        ];

        const examples = [
            ['Login Mobile', 'Frontend', 'Fluxo de login e autenticação do usuário', '01/04/2026', '10/04/2026', '40', '0'],
            ['Checkout API', 'Backend', 'Fluxo completo de pagamentos e checkout', '05/04/2026', '20/04/2026', '60', '0'],
            ['Perfil do Usuário', 'Mobile', 'Edição de dados cadastrais e preferências', '08/04/2026', '15/04/2026', '25', '0'],
        ];

        const rows = [headers, ...examples]
            .map(row => row.map(cell => `"${cell}"`).join(';'))
            .join('\r\n');

        const bom = '\uFEFF'; // BOM para Excel reconhecer UTF-8
        const blob = new Blob([bom + rows], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'modelo_importacao_suites.csv';
        link.click();
        URL.revokeObjectURL(url);
    }

    private static normalizeStatus(val: string): BugStatus {
        if (!val) return 'Aberto';
        const v = val.toLowerCase();

        // Specific mapping for the user's example
        if (v === 'aberto' || v.includes('open') || v === 'new' || v.includes('to do')) return 'Aberto';
        if (v === 'finalizado' || v.includes('done') || v.includes('close') || v.includes('conclu') || v.includes('resol')) return 'Concluído';
        if (v === 'em desenvolvimento' || v.includes('progress') || v.includes('fix') || v.includes('dev')) return 'Em Correção';
        if (v.includes('valida') || v.includes('test') || v.includes('review') || v.includes('homolog')) return 'Validar';
        if (v.includes('reaber') || v.includes('reopen')) return 'Reaberto';
        if (v.includes('canc') || v.includes('drop') || v.includes('reject')) return 'Cancelado';

        return 'Aberto';
    }
}
