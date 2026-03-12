-- Family Style Architecture Migration
-- Run in Supabase SQL editor before enabling new UI flows.

begin;

-- 1) Team configuration for executive capacity planning
create table if not exists public.configuracao_time (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid not null references public.projetos(id) on delete cascade,
  processar_capacidade smallint not null default 1,
  capacidade_dia numeric(10,2) not null default 0,
  meta_reteste numeric(10,2) not null default 1.6,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (projeto_id)
);

alter table public.configuracao_time
  add column if not exists processar_capacidade smallint not null default 1;

alter table public.configuracao_time
  drop constraint if exists configuracao_time_processar_capacidade_check;

alter table public.configuracao_time
  add constraint configuracao_time_processar_capacidade_check
  check (processar_capacidade in (0, 1));

-- 2) Suite publication workflow (draft -> published)
alter table public.suites_testes
  add column if not exists status_publicacao text not null default 'draft',
  add column if not exists publicado_em timestamptz,
  add column if not exists versao_planejamento int not null default 1;

alter table public.suites_testes
  drop constraint if exists suites_testes_status_publicacao_check;

alter table public.suites_testes
  add constraint suites_testes_status_publicacao_check
  check (status_publicacao in ('draft', 'published'));

-- 3) Planning version history
create table if not exists public.versionamento_planejamento (
  id uuid primary key default gen_random_uuid(),
  suite_id uuid not null references public.suites_testes(id) on delete cascade,
  versao int not null,
  motivo_replanejamento text,
  snapshot_json jsonb not null,
  criado_por text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_versionamento_suite_created
  on public.versionamento_planejamento (suite_id, created_at desc);

-- Timeline de espera para suítes sem datas definidas
create or replace view public.vw_timeline_espera as
select
  s.id as suite_id,
  s.projeto_id,
  s.nome as suite_nome,
  s.status_publicacao,
  s.versao_planejamento
from public.suites_testes s
where s.data_inicio is null
   or s.data_fim is null;

-- 4) Automatic archive before suite replanning updates
create or replace function public.fn_versionar_planejamento_suite()
returns trigger
language plpgsql
as $$
begin
  if row_to_json(old)::text is distinct from row_to_json(new)::text then
    insert into public.versionamento_planejamento (
      suite_id,
      versao,
      motivo_replanejamento,
      snapshot_json,
      criado_por
    )
    values (
      old.id,
      old.versao_planejamento,
      'Replanejamento automático',
      to_jsonb(old),
      current_user
    );

    new.versao_planejamento := coalesce(old.versao_planejamento, 1) + 1;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_versionar_planejamento_suite on public.suites_testes;
create trigger trg_versionar_planejamento_suite
before update on public.suites_testes
for each row
execute function public.fn_versionar_planejamento_suite();

-- 5) Calculated suite status (replaces manual string handling)
create or replace view public.vw_status_suite_calculado as
select
  s.id as suite_id,
  s.nome as suite_nome,
  s.projeto_id,
  s.status_publicacao,
  coalesce(sum(pd.passado), 0) as total_passado,
  coalesce(sum(pd.na), 0) as total_na,
  coalesce(sum(pd.cancelado), 0) as total_cancelado,
  coalesce(sum(pd.falha), 0) as total_falha,
  coalesce(sum(pd.bloqueado), 0) as total_bloqueado,
  coalesce(sum(pd.planejado), 0) as total_planejado,
  case
    when coalesce(sum(pd.bloqueado), 0) > 0 then 'Impedido'
    when coalesce(sum(pd.falha), 0) > 0 then 'Em Risco'
    when (coalesce(sum(pd.passado), 0) + coalesce(sum(pd.na), 0) + coalesce(sum(pd.cancelado), 0)) >= coalesce(sum(pd.planejado), 0)
      and coalesce(sum(pd.planejado), 0) > 0 then 'Concluído'
    when coalesce(sum(pd.passado), 0) + coalesce(sum(pd.na), 0) + coalesce(sum(pd.cancelado), 0) > 0 then 'Em Progresso'
    else 'Não Iniciado'
  end as status_suite_calculado
from public.suites_testes s
left join public.planejamento_diario pd on pd.suite_id = s.id
group by s.id, s.nome, s.projeto_id, s.status_publicacao;

commit;
