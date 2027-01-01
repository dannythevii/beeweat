-- ============================================================================
-- BEEWEAT 15.16 — Assistenza alle api e buon funzionamento del sistema
-- Da eseguire UNA volta: Supabase → SQL Editor → incolla tutto → Run.
-- Si può rilanciare senza danni: non cancella e non modifica i dati esistenti.
--
-- Cosa aggiunge (tre tabelle nuove, nessuna tabella esistente viene cambiata):
--   bw_devices  l'ultimo ingresso di ogni ape: quando, con quale versione e con quale telefono
--   bw_errors   gli errori che le api incontrano nell'app, segnalati da soli (si cancellano dopo 90 giorni)
--   bw_support  a che punto è la richiesta di ogni ape (aperta / risolta) e gli appunti degli amministratori
--
-- Chi vede cosa: le tabelle sono chiuse a tutti. Un'ape può solo scrivere i PROPRI dati, con le due
-- funzioni «bw_say_hello» e «bw_report_error»; leggere è permesso solo agli amministratori.
-- ============================================================================

create table if not exists public.bw_devices (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  last_seen   timestamptz not null default now(),
  app_version text,
  platform    text,                              -- es. «app iPhone», «web Android», «web computer»
  installed   boolean not null default false,    -- true = aperta come app, non dentro il browser
  push        boolean not null default false     -- true = notifiche permesse su questo telefono
);
create table if not exists public.bw_errors (
  id          bigserial primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  at          timestamptz not null default now(),
  kind        text not null,                     -- «avviso» (l'ape l'ha visto), «guasto» (interno), «blocco» (schermata d'errore)
  title       text not null,                     -- es. «Messaggio non inviato»
  detail      text,
  app_version text,
  platform    text,
  screen      text,
  done_at     timestamptz                        -- pieno = un amministratore l'ha segnato come risolto
);
create index if not exists bw_errors_at   on public.bw_errors(at desc);
create index if not exists bw_errors_user on public.bw_errors(user_id, at desc);
create table if not exists public.bw_support (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  status      text not null default 'aperta' check (status in ('aperta', 'risolta')),
  note        text,
  updated_at  timestamptz not null default now(),   -- quando è cambiato lo stato (non gli appunti)
  updated_by  uuid references auth.users(id) on delete set null
);
alter table public.bw_devices enable row level security;   -- nessuna regola di accesso: si passa solo dalle funzioni qui sotto
alter table public.bw_errors  enable row level security;
alter table public.bw_support enable row level security;
revoke all on public.bw_devices, public.bw_errors, public.bw_support from public, anon, authenticated;

-- Ferma chi non è amministratore. Le funzioni «bw_admin_…» la chiamano come prima cosa.
create or replace function public.bw_require_admin() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from profiles where id = auth.uid() and is_admin) then
    raise exception 'solo gli amministratori' using errcode = '42501';
  end if;
end $$;

-- ── Scritte dall'app, ognuna solo per sé ─────────────────────────────────────
-- «Sono qui»: l'app la chiama all'ingresso e poi ogni 10 minuti.
--   esempio: select bw_say_hello('15.16', 'app iPhone', true, true);
create or replace function public.bw_say_hello(p_version text, p_platform text, p_installed boolean, p_push boolean) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  insert into bw_devices(user_id, last_seen, app_version, platform, installed, push)
  values (auth.uid(), now(), left(p_version, 12), left(p_platform, 40), coalesce(p_installed, false), coalesce(p_push, false))
  on conflict (user_id) do update set last_seen = now(), app_version = excluded.app_version, platform = excluded.platform,
    installed = excluded.installed, push = excluded.push;
end $$;

-- «Ho avuto un problema»: al massimo 20 righe all'ora per ape, così un telefono impazzito non riempie il database.
create or replace function public.bw_report_error(p_kind text, p_title text, p_detail text, p_version text, p_platform text, p_screen text) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if auth.uid() is null or coalesce(trim(p_title), '') = '' then return; end if;
  if (select count(*) from bw_errors where user_id = auth.uid() and at > now() - interval '1 hour') >= 20 then return; end if;
  delete from bw_errors where at < now() - interval '90 days';
  insert into bw_errors(user_id, kind, title, detail, app_version, platform, screen)
  values (auth.uid(), case when p_kind in ('avviso', 'guasto', 'blocco') then p_kind else 'guasto' end,
          left(trim(p_title), 160), left(p_detail, 600), left(p_version, 12), left(p_platform, 40), left(p_screen, 40));
end $$;

-- «Ho sbagliato indirizzo»: chi si è iscritto con un'email scritta male annulla quell'iscrizione e ne fa subito un'altra.
-- Non c'è ancora un accesso, quindi a dimostrare che l'iscrizione è sua è la password. Vale SOLO per chi non ha mai
-- confermato l'email né è mai entrato: un'ape vera non si può annullare da qui. Restituisce nome e città, da riusare
-- nella nuova iscrizione; null se email o password non tornano.
--   esempio: select bw_discard_signup('maia@gmial.com', 'la sua password');
create or replace function public.bw_discard_signup(p_email text, p_password text) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
declare v_id uuid; v_data jsonb;
begin
  select u.id, jsonb_build_object('name', u.raw_user_meta_data->>'name', 'city', u.raw_user_meta_data->>'city') into v_id, v_data
    from auth.users u
   where lower(u.email) = lower(trim(p_email)) and u.email_confirmed_at is null and u.last_sign_in_at is null
     and coalesce(u.encrypted_password, '') <> '' and u.encrypted_password = crypt(p_password, u.encrypted_password);
  if v_id is null then return null; end if;
  delete from profiles where id = v_id;      -- libera il nome
  delete from auth.users where id = v_id;
  return v_data;
end $$;

-- ── Lette e usate dal pannello, solo amministratori ──────────────────────────
-- Tutto quello che serve a «Online», «Assistenza» e «Sistema», in una chiamata sola.
create or replace function public.bw_admin_system() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_out jsonb;
begin
  perform bw_require_admin();
  with chat as (   -- ogni messaggio tra un'ape e un amministratore, con l'ape da una parte sola
    select case when pf.is_admin then m.to_user_id else m.from_user_id end as ape, not coalesce(pf.is_admin, false) as dall_ape, m.created_at
      from messages m join profiles pf on pf.id = m.from_user_id join profiles pt on pt.id = m.to_user_id
     where m.scope = 'direct' and coalesce(pf.is_admin, false) <> coalesce(pt.is_admin, false)
  ), ultimo as (select distinct on (ape) ape, dall_ape, created_at from chat order by ape, created_at desc),
  gruppi as (   -- gli errori ancora aperti, raccolti per titolo
    select title, max(kind) as kind, count(*) as n, count(distinct user_id) as api, max(at) as ultima,
           array_agg(distinct app_version) filter (where app_version is not null) as versioni
      from bw_errors where done_at is null group by title order by max(at) desc limit 100
  )
  select jsonb_build_object(
    'ora', now(),
    'da_rispondere', (select count(*) from ultimo u left join bw_support s on s.user_id = u.ape
                       where u.dall_ape and not (coalesce(s.status, 'aperta') = 'risolta' and s.updated_at >= u.created_at)),
    'da_approvare', (select count(*) from auth.users where email is not null and email_confirmed_at is null),
    'messaggi_24h', (select count(*) from messages where created_at > now() - interval '24 hours'),
    'assistenza', (select coalesce(jsonb_object_agg(s.user_id, jsonb_build_object('status', s.status, 'note', s.note, 'updated_at', s.updated_at, 'by', p.name)), '{}'::jsonb)
                     from bw_support s left join profiles p on p.id = s.updated_by),
    'dispositivi', (select coalesce(jsonb_agg(x order by x->>'last_seen' desc), '[]'::jsonb) from (
        select jsonb_build_object('user_id', d.user_id, 'last_seen', d.last_seen, 'app_version', d.app_version, 'platform', d.platform,
                 'installed', d.installed, 'push', d.push,
                 'errori_24h', (select count(*) from bw_errors e where e.user_id = d.user_id and e.done_at is null and e.at > now() - interval '24 hours'),
                 'ultimo_errore', (select e.title from bw_errors e where e.user_id = d.user_id and e.done_at is null order by e.at desc limit 1)) x
          from bw_devices d order by d.last_seen desc limit 1000) s),
    'errori', (select coalesce(jsonb_agg(jsonb_build_object('title', g.title, 'kind', g.kind, 'n', g.n, 'api', g.api, 'ultima', g.ultima, 'versioni', g.versioni,
                 'esempi', (select jsonb_agg(y) from (
                     select jsonb_build_object('user_id', e.user_id, 'name', p.name, 'at', e.at, 'detail', e.detail, 'screen', e.screen, 'platform', e.platform, 'app_version', e.app_version) y
                       from bw_errors e left join profiles p on p.id = e.user_id
                      where e.title = g.title and e.done_at is null order by e.at desc limit 5) z)) order by g.ultima desc), '[]'::jsonb) from gruppi g)
  ) into v_out;
  return v_out;
end $$;

-- Le iscrizioni ferme: api che non hanno ancora confermato l'email, dalla più recente.
create or replace function public.bw_admin_unconfirmed() returns setof jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform bw_require_admin();
  return query
    select jsonb_build_object('id', u.id, 'email', u.email, 'name', coalesce(p.name, u.raw_user_meta_data->>'name'), 'city', coalesce(p.city, u.raw_user_meta_data->>'city'),
             'created_at', u.created_at, 'sent_at', u.confirmation_sent_at)
      from auth.users u left join profiles p on p.id = u.id
     where u.email is not null and u.email_confirmed_at is null
     order by u.created_at desc limit 300;
end $$;

-- Approva a mano un'iscrizione ferma: vale come se l'ape avesse toccato «Conferma la mia email».
-- Negli appunti resta scritto chi l'ha approvata e quando. Restituisce false se era già confermata.
--   esempio: select bw_admin_approve_bee('<id ape>');
create or replace function public.bw_admin_approve_bee(p_user uuid) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare v_line text;
begin
  perform bw_require_admin();
  update auth.users set email_confirmed_at = now(), updated_at = now() where id = p_user and email_confirmed_at is null;
  if not found then return false; end if;
  v_line := 'Email approvata a mano il ' || to_char(now() at time zone 'Europe/Rome', 'DD/MM/YYYY') || ' da ' || coalesce((select name from profiles where id = auth.uid()), 'un amministratore');
  insert into bw_support(user_id, note, updated_by) values (p_user, v_line, auth.uid())
  on conflict (user_id) do update set note = left(concat_ws(' · ', nullif(bw_support.note, ''), v_line), 2000), updated_by = auth.uid();
  return true;
end $$;

-- Segna come risolti tutti gli errori con lo stesso titolo. Se si ripresentano, tornano in elenco. Restituisce quanti erano.
create or replace function public.bw_admin_close_errors(p_title text) returns integer
language plpgsql volatile security definer set search_path = public as $$
declare v_n integer;
begin
  perform bw_require_admin();
  update bw_errors set done_at = now() where title = p_title and done_at is null;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- Stato e appunti di una richiesta. Un valore null lascia quello che c'era.
--   esempio: select bw_admin_set_support('<id ape>', 'risolta', null);
create or replace function public.bw_admin_set_support(p_user uuid, p_status text, p_note text) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  perform bw_require_admin();
  insert into bw_support(user_id, status, note, updated_by) values (p_user, coalesce(p_status, 'aperta'), left(p_note, 2000), auth.uid())
  on conflict (user_id) do update set status = coalesce(p_status, bw_support.status), note = coalesce(left(p_note, 2000), bw_support.note),
    updated_at = case when p_status is null then bw_support.updated_at else now() end, updated_by = auth.uid();
end $$;

-- I messaggi PUBBLICI (sotto i cieli e nelle chat dei luoghi), dal più recente. Le chat private e di gruppo restano fuori.
--   esempio: select * from bw_admin_public_messages(50, null, 'spam');
create or replace function public.bw_admin_public_messages(p_limit integer, p_before timestamptz, p_search text) returns setof jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform bw_require_admin();
  return query
    select jsonb_build_object('id', m.id, 'scope', m.scope, 'place', m.place, 'text', m.text, 'created_at', m.created_at, 'user_id', m.from_user_id,
             'name', p.name, 'avatar_url', p.avatar_url, 'banned_until', p.banned_until,
             'post_id', o.id, 'post_img', coalesce(o.thumb_url, o.image_url), 'post_city', o.city, 'post_author', a.name)
      from messages m
      left join profiles p on p.id = m.from_user_id
      left join posts o on m.scope = 'post' and o.id::text = m.post_id::text
      left join profiles a on a.id = o.user_id
     where m.scope in ('post', 'place') and (p_before is null or m.created_at < p_before)
       and (coalesce(p_search, '') = '' or strpos(lower(concat_ws(' ', m.text, p.name, m.place, o.city)), lower(p_search)) > 0)
     order by m.created_at desc limit least(greatest(coalesce(p_limit, 50), 1), 200);
end $$;

-- Toglie un messaggio pubblico. Su una chat privata o di gruppo non fa nulla e restituisce false.
create or replace function public.bw_admin_delete_message(p_id text) returns boolean
language plpgsql volatile security definer set search_path = public as $$
begin
  perform bw_require_admin();
  delete from messages where id::text = p_id and scope in ('post', 'place');
  return found;
end $$;

-- Permessi: niente a chi non è entrato; il resto lo decide ogni funzione
revoke all on function public.bw_require_admin(), public.bw_discard_signup(text, text), public.bw_say_hello(text, text, boolean, boolean), public.bw_report_error(text, text, text, text, text, text),
  public.bw_admin_system(), public.bw_admin_unconfirmed(), public.bw_admin_approve_bee(uuid), public.bw_admin_close_errors(text), public.bw_admin_set_support(uuid, text, text),
  public.bw_admin_public_messages(integer, timestamptz, text), public.bw_admin_delete_message(text) from public, anon, authenticated;
grant execute on function public.bw_discard_signup(text, text), public.bw_say_hello(text, text, boolean, boolean), public.bw_report_error(text, text, text, text, text, text),
  public.bw_admin_system(), public.bw_admin_unconfirmed(), public.bw_admin_approve_bee(uuid), public.bw_admin_close_errors(text), public.bw_admin_set_support(uuid, text, text),
  public.bw_admin_public_messages(integer, timestamptz, text), public.bw_admin_delete_message(text) to authenticated;
grant execute on function public.bw_discard_signup(text, text) to anon;   -- chi corregge l'indirizzo non è ancora entrato
notify pgrst, 'reload schema';   -- l'API di Supabase vede subito le funzioni nuove

-- Ultima riga: il risultato che devi vedere. «esito» deve essere «ok».
-- «ban_sul_server» = true se il database stesso rifiuta cieli e messaggi di un'ape bannata; false = la ferma solo l'app.
select case when has_table_privilege('auth.users', 'update') then 'ok' else 'manca il permesso per «Approva»' end as esito,
  (exists (select 1 from pg_policies where schemaname = 'public' and tablename in ('posts', 'messages') and concat(qual, with_check) ilike '%ban%')
   or exists (select 1 from pg_trigger t join pg_proc f on f.oid = t.tgfoid where t.tgrelid in ('public.posts'::regclass, 'public.messages'::regclass) and not t.tgisinternal and f.prosrc ilike '%banned%')) as ban_sul_server;

-- Per togliere tutto:
--   drop function bw_admin_system, bw_admin_unconfirmed, bw_admin_approve_bee, bw_admin_close_errors, bw_admin_set_support, bw_admin_public_messages, bw_admin_delete_message, bw_say_hello, bw_report_error, bw_discard_signup, bw_require_admin;
--   drop table bw_devices, bw_errors, bw_support;
