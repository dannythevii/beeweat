-- ============================================================================
-- BEEWEAT — Widget iPhone dell'area riservata (dicembre 2026)
-- Da eseguire UNA volta: Supabase → SQL Editor → incolla → Run.
--
-- Come funziona l'accesso:
--  1. Nell'app iPhone, un amministratore collegato chiama bw_widget_token_create():
--     il server crea una chiave lunga e casuale, ne salva solo l'impronta (sha256)
--     e la restituisce UNA volta. L'app la passa al widget (spazio condiviso dell'app).
--  2. Il widget chiama bw_widget_admin(chiave): se la chiave è valida, non revocata
--     e appartiene a un'ape che è ANCORA amministratore, riceve i dati dell'area riservata.
--  3. All'uscita (logout) o se l'ape non è più admin, la chiave smette di funzionare.
-- Senza una chiave valida la funzione non restituisce niente.
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.bw_widget_tokens (
  id           bigserial primary key,
  user_id      uuid not null references auth.users(id) on delete cascade,
  device       text not null,
  token_hash   text not null unique,
  created_at   timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at   timestamptz
);
create index if not exists bw_widget_tokens_user on public.bw_widget_tokens(user_id);
alter table public.bw_widget_tokens enable row level security;   -- nessuna policy: si legge solo dalle funzioni qui sotto
revoke all on public.bw_widget_tokens from anon, authenticated;

-- Crea la chiave per questo telefono (sostituisce quella vecchia dello stesso telefono)
create or replace function public.bw_widget_token_create(p_device text)
returns text
language plpgsql
volatile
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_tok text;
begin
  if v_uid is null or not exists (select 1 from profiles where id = v_uid and is_admin) then
    raise exception 'solo gli amministratori';
  end if;
  if coalesce(length(p_device), 0) < 8 then raise exception 'telefono non valido'; end if;
  update bw_widget_tokens set revoked_at = now()
   where user_id = v_uid and device = p_device and revoked_at is null;
  v_tok := encode(gen_random_bytes(32), 'hex');
  insert into bw_widget_tokens(user_id, device, token_hash)
  values (v_uid, left(p_device, 64), encode(digest(v_tok, 'sha256'), 'hex'));
  return v_tok;
end;
$$;
revoke all on function public.bw_widget_token_create(text) from public, anon;
grant execute on function public.bw_widget_token_create(text) to authenticated;

-- Spegne la chiave di un telefono (all'uscita dall'account)
create or replace function public.bw_widget_token_revoke(p_device text)
returns void
language sql
volatile
security definer
set search_path = public
as $$
  update bw_widget_tokens set revoked_at = now()
   where user_id = auth.uid() and device = p_device and revoked_at is null;
$$;
revoke all on function public.bw_widget_token_revoke(text) from public, anon;
grant execute on function public.bw_widget_token_revoke(text) to authenticated;

-- I dati del widget: Panoramica, andamento a 14 giorni, segnalazioni aperte,
-- nuove api, ultimi messaggi dell'Assistenza
create or replace function public.bw_widget_admin(p_token text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid;
  v_id  bigint;
  v_out jsonb;
begin
  select t.id, t.user_id into v_id, v_uid
    from bw_widget_tokens t
    join profiles p on p.id = t.user_id and p.is_admin
   where t.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
     and t.revoked_at is null;
  if v_uid is null then raise exception 'chiave del widget non valida' using errcode = '28000'; end if;
  update bw_widget_tokens set last_used_at = now() where id = v_id;

  with giorni as (
    select generate_series((now() at time zone 'Europe/Rome')::date - 13,
                           (now() at time zone 'Europe/Rome')::date, interval '1 day')::date as d
  ),
  c as (select (created_at at time zone 'Europe/Rome')::date d, count(*) n from posts
         where created_at > now() - interval '15 days' group by 1),
  a as (select (created_at at time zone 'Europe/Rome')::date d, count(*) n from profiles
         where created_at > now() - interval '15 days' group by 1)
  select jsonb_build_object(
    'admin_name',          (select name from profiles where id = v_uid),
    'api',                 (select count(*) from profiles),
    'api_7g',              (select count(*) from profiles where created_at > now() - interval '7 days'),
    'cieli',               (select count(*) from posts),
    'cieli_24h',           (select count(*) from posts where created_at > now() - interval '24 hours'),
    'segnalazioni_aperte', (select count(*) from reports where status = 'open'),
    'sospese',             (select count(*) from profiles where banned_until > now()),
    'eventi_30g',          (select count(*) from events where created_at > now() - interval '30 days'),
    'admin',               (select count(*) from profiles where is_admin),
    'giorni', (select jsonb_agg(jsonb_build_object('d', to_char(g.d, 'YYYY-MM-DD'),
                      'cieli', coalesce(c.n, 0), 'api', coalesce(a.n, 0)) order by g.d)
                 from giorni g left join c on c.d = g.d left join a on a.d = g.d),
    'segnalazioni', (select coalesce(jsonb_agg(x order by x->>'at' desc), '[]'::jsonb) from (
        select jsonb_build_object(
                 'reason', coalesce(r.reason, 'Segnalazione'),
                 'who', coalesce(pa.name, '—'),
                 'by', coalesce(pr.name, '—'),
                 'at', r.created_at) x
          from reports r
          left join posts po on po.id::text = r.post_id::text
          left join profiles pa on pa.id = po.user_id
          left join profiles pr on pr.id = r.reporter_id
         where r.status = 'open'
         order by r.created_at desc limit 5) s),
    'nuove_api', (select coalesce(jsonb_agg(x order by x->>'at' desc), '[]'::jsonb) from (
        select jsonb_build_object('name', coalesce(name, '—'), 'city', coalesce(city, ''), 'at', created_at) x
          from profiles order by created_at desc nulls last limit 5) s),
    'assistenza', (select coalesce(jsonb_agg(x order by x->>'at' desc), '[]'::jsonb) from (
        select jsonb_build_object('name', coalesce(pf.name, '—'), 'text', left(coalesce(m.text, ''), 120), 'at', m.created_at) x
          from messages m
          join profiles pf on pf.id = m.from_user_id and not coalesce(pf.is_admin, false)
          join profiles pt on pt.id = m.to_user_id and pt.is_admin
         where m.scope = 'direct'
         order by m.created_at desc limit 5) s),
    'ora', now()
  ) into v_out;
  return v_out;
end;
$$;
revoke all on function public.bw_widget_admin(text) from public;
grant execute on function public.bw_widget_admin(text) to anon, authenticated;

-- Prova (da collegato come admin nell'app): select public.bw_widget_token_create('prova-telefono');
-- Per spegnere TUTTE le chiavi:          update public.bw_widget_tokens set revoked_at = now() where revoked_at is null;
