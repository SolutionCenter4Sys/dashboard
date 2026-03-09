import { supabaseAdmin } from '../config/supabase';

interface Project {
  id: string;
  fase: string;
  nome_projeto: string;
  data_inicio: string;
  data_fim: string;
  [key: string]: unknown;
}

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Estende projetos concluídos: reativa com fase 'Execução' e
 * data_fim = hoje + 2 meses. Mesma lógica que existia no DataContext.tsx.
 */
export async function extendConcludedProjects(): Promise<{ count: number; projects: Project[] }> {
  const { data: allProjects, error: fetchError } = await supabaseAdmin
    .from('projetos')
    .select('*');

  if (fetchError) throw new Error(fetchError.message);
  if (!allProjects || allProjects.length === 0) return { count: 0, projects: [] };

  const concludedProjects = (allProjects as Project[]).filter((p) =>
    (p.fase || '').toLowerCase().includes('conclu')
  );

  if (concludedProjects.length === 0) return { count: 0, projects: [] };

  const now = new Date();
  const twoMonthsAhead = new Date(now);
  twoMonthsAhead.setMonth(twoMonthsAhead.getMonth() + 2);

  const updates = concludedProjects.map((project) => ({
    ...project,
    fase: 'Execução',
    data_inicio: formatDate(now),
    data_fim: formatDate(twoMonthsAhead),
  }));

  const { data, error } = await supabaseAdmin.from('projetos').upsert(updates).select('*');

  if (error || !data) throw new Error(error?.message ?? 'Erro ao estender projetos');

  return { count: data.length, projects: data as Project[] };
}
