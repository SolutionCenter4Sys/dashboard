import { supabaseAdmin } from '../config/supabase';

// ─── Tipos internos ────────────────────────────────────────────────────────

interface ConfiguracaoIntegracao {
  project_id: string;
  integration_type: 'manual' | 'azure' | 'jira';
  api_url: string | null;
  api_token: string | null;
  last_sync_at: string | null;
}

interface AzureWorkItem {
  WorkItemId?: number;
  Title?: string;
  State?: string;
  Responsavel?: string;
  Ambiente?: string;
  Custom_CategoriadaFalha?: string;
  Frente?: string;
  TagNames?: string;
  DataCriacao?: string;
  DataFechamento?: string;
}

interface AzureODataResponse {
  value: AzureWorkItem[];
}

export interface SyncResult {
  sincronizados: number;
  erros: number;
  mensagem: string;
}

// ─── Mapeamento de status Azure → falhas ──────────────────────────────────

function mapAzureStatus(state: string | undefined): string {
  if (!state) return 'Novo';
  const s = state.toLowerCase();
  if (s === 'active' || s === 'ativo') return 'Em Correção';
  if (s === 'new' || s === 'novo') return 'Novo';
  if (s === 'resolved' || s === 'resolvido') return 'Re-teste';
  if (s === 'closed' || s === 'fechado' || s === 'done') return 'Fechado';
  if (s === 'reopened' || s === 'reaberto') return 'Reaberto';
  return 'Novo';
}

// ─── Obter configuração ────────────────────────────────────────────────────

export async function obterConfiguracao(projectId: string): Promise<ConfiguracaoIntegracao | null> {
  const { data, error } = await supabaseAdmin
    .from('configuracao_integracao')
    .select('project_id, integration_type, api_url, api_token, last_sync_at')
    .eq('project_id', projectId)
    .maybeSingle();

  if (error) throw new Error(`Erro ao ler configuração: ${error.message}`);
  return data as ConfiguracaoIntegracao | null;
}

// ─── Salvar configuração ───────────────────────────────────────────────────

export async function salvarConfiguracao(
  projectId: string,
  integration_type: 'manual' | 'azure' | 'jira',
  api_url: string | null,
  api_token: string | null
): Promise<void> {
  const { error } = await supabaseAdmin
    .from('configuracao_integracao')
    .upsert(
      { project_id: projectId, integration_type, api_url, api_token, updated_at: new Date().toISOString() },
      { onConflict: 'project_id' }
    );
  if (error) throw new Error(`Erro ao salvar configuração: ${error.message}`);
}

// ─── Sincronização com Azure DevOps ───────────────────────────────────────

export async function sincronizarAzure(projectId: string): Promise<SyncResult> {
  const config = await obterConfiguracao(projectId);

  if (!config || config.integration_type !== 'azure') {
    return { sincronizados: 0, erros: 0, mensagem: 'Projeto não tem integração Azure configurada.' };
  }

  if (!config.api_url) {
    throw new Error('URL da API não configurada para este projeto.');
  }

  // Montar URL com $select dos campos necessários
  const selectFields = [
    'WorkItemId', 'Title', 'State', 'Responsavel',
    'Ambiente', 'Custom_CategoriadaFalha', 'Frente',
    'TagNames', 'DataCriacao', 'DataFechamento',
  ].join(',');

  const baseUrl = config.api_url.includes('?')
    ? `${config.api_url}&$select=${selectFields}`
    : `${config.api_url}?$select=${selectFields}`;

  // Autenticação: PAT via Basic (padrão Azure DevOps)
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.api_token) {
    const b64 = Buffer.from(`:${config.api_token}`).toString('base64');
    headers['Authorization'] = `Basic ${b64}`;
  }

  let workItems: AzureWorkItem[];
  try {
    const response = await fetch(baseUrl, { headers });
    if (!response.ok) {
      throw new Error(`Azure respondeu ${response.status}: ${response.statusText}`);
    }
    const json = (await response.json()) as AzureODataResponse;
    workItems = json.value ?? [];
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Falha ao buscar WorkItems do Azure: ${msg}`);
  }

  if (workItems.length === 0) {
    return { sincronizados: 0, erros: 0, mensagem: 'Nenhum WorkItem retornado pelo Azure.' };
  }

  // Mapear WorkItems → linhas da tabela falhas
  const linhas = workItems.map((wi) => ({
    projeto_id: projectId,
    source: 'azure',
    external_id: String(wi.WorkItemId ?? ''),
    issue_key: `ADO-${wi.WorkItemId ?? '?'}`,
    titulo: wi.Title ?? '(sem título)',
    descricao: wi.TagNames ?? null,
    status: mapAzureStatus(wi.State),
    severidade: 'Médio' as const,
    prioridade: 'Média' as const,
    responsavel: wi.Responsavel ?? null,
    ambiente: wi.Ambiente ?? null,
    categoria: wi.Custom_CategoriadaFalha ?? null,
    frente: wi.Frente ?? null,
    bloqueante: false,
    status_completude: false,
    enviado_para_dev: false,
    created_at: wi.DataCriacao ?? new Date().toISOString(),
    resolved_at: wi.DataFechamento ?? null,
  }));

  // Upsert por (projeto_id, external_id)
  const { error: upsertError } = await supabaseAdmin
    .from('falhas')
    .upsert(linhas, { onConflict: 'projeto_id,external_id' });

  if (upsertError) {
    throw new Error(`Erro ao salvar falhas: ${upsertError.message}`);
  }

  // Atualizar last_sync_at
  await supabaseAdmin
    .from('configuracao_integracao')
    .update({ last_sync_at: new Date().toISOString() })
    .eq('project_id', projectId);

  return {
    sincronizados: linhas.length,
    erros: 0,
    mensagem: `${linhas.length} falha${linhas.length !== 1 ? 's' : ''} sincronizada${linhas.length !== 1 ? 's' : ''} do Azure DevOps.`,
  };
}
