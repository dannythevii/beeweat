-- NON LANCIARE. Dalla 15.26 la manutenzione a distanza non esiste più: l'app si ripara da sola sul telefono.
-- Questo script non è mai stato eseguito; resta qui solo come archivio.
-- ============================================================================
-- BEEWEAT 15.20 — Controllo tecnico e manutenzione a distanza, con il permesso dell'ape
-- Da eseguire UNA volta, dopo beeweat-15.16-assistenza.sql: Supabase → SQL Editor → incolla tutto → Run.
-- Si può rilanciare senza danni: non cancella e non modifica i dati esistenti.
--
-- Come funziona, con un esempio:
--   1. Maia scrive dal Centro assistenza e spunta «Autorizzo la manutenzione per 1 ora»   bw_answer_checkup(null, rapporto)
--      oppure è Capo a chiederglielo, e lei accetta nell'app                               bw_admin_maintenance(Maia, 'chiedi')
--   2. arriva il rapporto tecnico e per UN'ORA gli amministratori possono fare manutenzione:
--      Capo preme «Svuota la memoria»                                                      bw_admin_maintenance(Maia, 'memoria')
--   3. l'app di Maia (che deve essere aperta) trova il comando, lo esegue e scrive l'esito  bw_my_checkup, bw_repair_done
--   4. Maia può smettere quando vuole con «Interrompi»                                     bw_stop_maintenance
--
-- I comandi sono solo cinque, scritti qui sotto: nessuno può leggere messaggi, foto o password, né agire a nome dell'ape.
-- È il server a far rispettare l'ora: senza permesso valido un comando non entra e uno già in coda non viene consegnato.
-- Una richiesta senza risposta scade dopo 7 giorni. Tutto (richiesta, rapporto, comandi) si cancella 1 giorno dopo la fine:
-- del permesso, del rifiuto o della scadenza. Esempio: permesso finito alle 13:50 di lunedì → sparisce dalle 13:50 di martedì.
-- La pulizia la fa la prima app, o il primo amministratore, che interroga il server. Del rapporto il server tiene solo le dieci voci elencate in bw_answer_checkup.
-- ============================================================================

create table if not exists public.bw_checkups (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,   -- l'ape
  asked_by    uuid references auth.users(id) on delete set null,           -- l'amministratore che l'ha chiesto
  by_bee      boolean not null default false,                              -- true = autorizzato dall'ape con la sua richiesta di supporto
  asked_at    timestamptz not null default now(),
  status      text not null default 'chiesto' check (status in ('chiesto', 'inviato', 'rifiutato', 'ritirato')),
  answered_at timestamptz,
  until       timestamptz,                                                 -- fin quando vale il permesso di manutenzione
  report      jsonb,
  report_at   timestamptz
);
create table if not exists public.bw_repairs (
  id          bigserial primary key,
  checkup_id  uuid not null references public.bw_checkups(id) on delete cascade,   -- il permesso con cui è stato dato il comando
  asked_by    uuid references auth.users(id) on delete set null,
  asked_at    timestamptz not null default now(),
  command     text not null check (command in ('rapporto', 'aggiorna', 'memoria', 'notifiche', 'zaino')),
  done_at     timestamptz,
  result      text                                                          -- es. «erano 3 cieli, ne restano 0»
);
create index if not exists bw_checkups_user on public.bw_checkups(user_id, asked_at desc);
create unique index if not exists bw_checkups_one on public.bw_checkups(user_id) where status = 'chiesto';        -- una sola richiesta aperta per ape
create unique index if not exists bw_repairs_one on public.bw_repairs(checkup_id, command) where done_at is null;  -- due tocchi sullo stesso tasto = un comando solo
alter table public.bw_checkups enable row level security;   -- nessuna regola di accesso: si passa solo dalle funzioni qui sotto
alter table public.bw_repairs  enable row level security;
revoke all on public.bw_checkups, public.bw_repairs from public, anon, authenticated;
revoke all on sequence public.bw_repairs_id_seq from public, anon, authenticated;

-- Tutto quello che un amministratore può fare verso un'ape: «chiedi» il permesso, «ritira» la richiesta, oppure uno dei cinque comandi.
-- Restituisce false se non è cambiato nulla: richiesta già in attesa, permesso scaduto o interrotto, comando già in coda.
--   esempio: select bw_admin_maintenance('<id di Maia>', 'aggiorna');
create or replace function public.bw_admin_maintenance(p_user uuid, p_action text) returns boolean
language plpgsql volatile security definer set search_path = public as $$
begin
  perform bw_require_admin();
  if p_action = 'chiedi' then
    delete from bw_checkups where user_id = p_user and status = 'chiesto' and asked_at < now() - interval '7 days';   -- scaduta: se ne può fare un'altra
    insert into bw_checkups(user_id, asked_by) values (p_user, auth.uid()) on conflict do nothing;
  elsif p_action = 'ritira' then
    update bw_checkups set status = 'ritirato', answered_at = now() where user_id = p_user and status = 'chiesto';
  else   -- un comando: entra solo se c'è un permesso ancora valido (una parola sconosciuta la ferma il controllo della tabella)
    insert into bw_repairs(checkup_id, asked_by, command)
    select id, auth.uid(), p_action from bw_checkups where user_id = p_user and until > now() order by until desc limit 1 on conflict do nothing;
  end if;
  return found;
end $$;

-- L'app dell'ape: «c'è qualcosa per me?». Restituisce
--   { request: { id, by } o null,  seconds: secondi di permesso rimasti o null,  command: { id, name, by } o null (il più vecchio in coda) }
create or replace function public.bw_my_checkup() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
begin
  if auth.uid() is null then return null; end if;
  delete from bw_checkups where coalesce(until, answered_at, asked_at + interval '7 days') < now() - interval '1 day';
  return jsonb_build_object(
    'request', (select jsonb_build_object('id', c.id, 'by', coalesce(p.name, 'Un amministratore')) from bw_checkups c left join profiles p on p.id = c.asked_by
                 where c.user_id = auth.uid() and c.status = 'chiesto' and c.asked_at > now() - interval '7 days'),
    'seconds', (select ceil(extract(epoch from max(until) - now())) from bw_checkups where user_id = auth.uid() and until > now()),
    'command', (select jsonb_build_object('id', r.id, 'name', r.command, 'by', coalesce(p.name, 'Un amministratore'))
                  from bw_repairs r join bw_checkups c on c.id = r.checkup_id left join profiles p on p.id = r.asked_by
                 where c.user_id = auth.uid() and c.until > now() and r.done_at is null order by r.id limit 1));
end $$;

-- La risposta dell'ape: un rapporto = sì, e da quel momento il permesso vale un'ora; null = no.
-- Restituisce false se la richiesta non c'è più (ritirata, scaduta, già usata).
-- Con p_id = null è l'ape ad autorizzare da sola, dal Centro assistenza (al massimo 5 volte in un giorno): se un amministratore
-- l'aveva già chiesto vale come risposta, altrimenti è un permesso nuovo.
--   esempio: select bw_answer_checkup(null, '{"versione": "15.20", "fotocamera": "negata"}');
create or replace function public.bw_answer_checkup(p_id uuid, p_report jsonb) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare v_clean jsonb;
begin
  if auth.uid() is null then return false; end if;
  if jsonb_typeof(p_report) = 'object' then   -- solo le voci previste, ognuna al massimo 300 caratteri
    select jsonb_object_agg(key, left(value, 300)) into v_clean from jsonb_each_text(p_report)
     where key in ('versione', 'telefono', 'sistema', 'rete', 'fotocamera', 'posizione', 'notifiche', 'spazio', 'zaino', 'errori');
  end if;
  if p_id is null and v_clean is null then return false; end if;
  update bw_checkups set answered_at = now(), status = case when v_clean is null then 'rifiutato' else 'inviato' end,
         report = v_clean, report_at = case when v_clean is not null then now() end, until = case when v_clean is not null then now() + interval '1 hour' end
   where (id = p_id or p_id is null) and user_id = auth.uid() and status = 'chiesto' and asked_at > now() - interval '7 days';
  if found or p_id is not null
     or (select count(*) from bw_checkups where user_id = auth.uid() and by_bee and asked_at > now() - interval '1 day') >= 5 then return found; end if;
  insert into bw_checkups(user_id, by_bee, status, answered_at, until, report, report_at)
  values (auth.uid(), true, 'inviato', now(), now() + interval '1 hour', v_clean, now());
  return true;
end $$;

-- L'app dell'ape: «comando eseguito». Scrive l'esito e, se il permesso vale ancora, il rapporto aggiornato.
create or replace function public.bw_repair_done(p_id bigint, p_result text, p_report jsonb) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare v_checkup uuid;
begin
  update bw_repairs r set done_at = now(), result = left(p_result, 200) from bw_checkups c
   where r.id = p_id and r.done_at is null and c.id = r.checkup_id and c.user_id = auth.uid() returning r.checkup_id into v_checkup;
  if v_checkup is null then return false; end if;
  if jsonb_typeof(p_report) = 'object' then   -- le voci nuove sostituiscono solo quelle già presenti: nessun'altra può entrare
    update bw_checkups c set report_at = now(), report = (select jsonb_object_agg(k.key, left(coalesce(p_report->>k.key, k.value), 300)) from jsonb_each_text(c.report) k)
     where c.id = v_checkup and c.until > now() and c.report is not null;
  end if;
  return true;
end $$;

-- L'ape tocca «Interrompi»: il permesso finisce subito e i comandi in coda non partono più.
create or replace function public.bw_stop_maintenance() returns void
language sql volatile security definer set search_path = public as $$
  update bw_checkups set until = now() where user_id = auth.uid() and until > now();
$$;

-- Gli ultimi controlli di un'ape, dal più recente:
--   { stato, chiesto_da, chiesto_il, risposto_il, dall_ape, rapporto, rapporto_il, fine, attivo, comandi: [{ comando, da, chiesto_il, fatto_il, esito }] }
create or replace function public.bw_admin_checkups(p_user uuid) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
begin
  perform bw_require_admin();
  delete from bw_checkups where coalesce(until, answered_at, asked_at + interval '7 days') < now() - interval '1 day';
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'chiesto_da', coalesce(p.name, '—'), 'chiesto_il', c.asked_at, 'risposto_il', c.answered_at, 'dall_ape', c.by_bee,
                     'rapporto', c.report, 'rapporto_il', c.report_at, 'fine', c.until, 'attivo', coalesce(c.until > now(), false),
                     'comandi', (select coalesce(jsonb_agg(jsonb_build_object('comando', r.command, 'da', coalesce(a.name, '—'), 'chiesto_il', r.asked_at, 'fatto_il', r.done_at, 'esito', r.result) order by r.id desc), '[]'::jsonb)
                                   from bw_repairs r left join profiles a on a.id = r.asked_by where r.checkup_id = c.id),
                     'stato', case when c.status = 'chiesto' and c.asked_at < now() - interval '7 days' then 'scaduto' else c.status end) order by c.asked_at desc)
                     from (select * from bw_checkups where user_id = p_user order by asked_at desc limit 5) c left join profiles p on p.id = c.asked_by), '[]'::jsonb);
end $$;

-- Permessi: niente a chi non è entrato; il resto lo decide ogni funzione
revoke all on function public.bw_admin_maintenance(uuid, text), public.bw_my_checkup(), public.bw_answer_checkup(uuid, jsonb), public.bw_repair_done(bigint, text, jsonb), public.bw_stop_maintenance(), public.bw_admin_checkups(uuid) from public, anon, authenticated;
grant execute on function public.bw_admin_maintenance(uuid, text), public.bw_my_checkup(), public.bw_answer_checkup(uuid, jsonb), public.bw_repair_done(bigint, text, jsonb), public.bw_stop_maintenance(), public.bw_admin_checkups(uuid) to authenticated;
notify pgrst, 'reload schema';

-- Ultima riga: il risultato che devi vedere. «esito» deve essere «ok».
select case when to_regprocedure('public.bw_require_admin()') is not null then 'ok' else 'manca lo script 15.16: lancia prima quello' end as esito;

-- Per togliere tutto:
--   drop function bw_admin_maintenance, bw_my_checkup, bw_answer_checkup, bw_repair_done, bw_stop_maintenance, bw_admin_checkups;
--   drop table bw_repairs, bw_checkups;
