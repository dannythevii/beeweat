-- ============================================================================
-- BEEWEAT — Widget iPhone «Panoramica» (dicembre 2026)
-- Da eseguire UNA volta: Supabase → SQL Editor → incolla → Run.
--
-- Restituisce SOLO numeri d'insieme dell'area riservata (gli stessi della
-- Panoramica) e l'andamento degli ultimi 14 giorni. Nessun nome, email,
-- foto o posizione: per questo la può leggere anche il widget, che non ha
-- la sessione di un amministratore. La legge la funzione /api/widget sul sito.
-- ============================================================================

create or replace function public.bw_widget_panoramica()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with giorni as (
    select generate_series(
      (now() at time zone 'Europe/Rome')::date - 13,
      (now() at time zone 'Europe/Rome')::date,
      interval '1 day'
    )::date as d
  ),
  c as (
    select (created_at at time zone 'Europe/Rome')::date as d, count(*) as n
    from posts
    where created_at > now() - interval '15 days'
    group by 1
  ),
  a as (
    select (created_at at time zone 'Europe/Rome')::date as d, count(*) as n
    from profiles
    where created_at > now() - interval '15 days'
    group by 1
  )
  select jsonb_build_object(
    'api',                 (select count(*) from profiles),
    'api_7g',              (select count(*) from profiles where created_at > now() - interval '7 days'),
    'cieli',               (select count(*) from posts),
    'cieli_24h',           (select count(*) from posts where created_at > now() - interval '24 hours'),
    'segnalazioni_aperte', (select count(*) from reports where status = 'open'),
    'sospese',             (select count(*) from profiles where banned_until > now()),
    'eventi_30g',          (select count(*) from events where created_at > now() - interval '30 days'),
    'admin',               (select count(*) from profiles where is_admin),
    'giorni', (
      select jsonb_agg(jsonb_build_object(
               'd', to_char(g.d, 'YYYY-MM-DD'),
               'cieli', coalesce(c.n, 0),
               'api', coalesce(a.n, 0)) order by g.d)
      from giorni g
      left join c on c.d = g.d
      left join a on a.d = g.d
    ),
    'ora', now()
  );
$$;

revoke all on function public.bw_widget_panoramica() from public;
grant execute on function public.bw_widget_panoramica() to anon, authenticated;

-- Prova: select public.bw_widget_panoramica();
