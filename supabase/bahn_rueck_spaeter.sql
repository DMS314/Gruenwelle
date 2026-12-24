-- Bahn-Rückfrage: dritte Antwort „Kam später“ (24.12.2026, Testversion). Vor dem Übernehmen im Supabase-SQL-Editor ausführen.
-- Ohne diese Änderung lehnt die Funktion die Antwort 'spaeter' ab (die App ignoriert den Fehler still).
alter table public.bahn_rueck drop constraint if exists bahn_rueck_antwort_check;
alter table public.bahn_rueck add constraint bahn_rueck_antwort_check check (antwort in ('kam','spaeter','nicht'));

create or replace function public.add_bahn_rueck(p jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare a text := p->>'antwort';
begin
  if jsonb_typeof(p) <> 'object' or a not in ('kam','spaeter','nicht') then raise exception 'ungueltige Antwort'; end if;
  insert into public.bahn_rueck(sig, linie, ziel, halt, plan, live, versp, dt, antwort, grund, rt_alter, fahrt)
  values (
    nullif(p->>'sig','')::bigint,
    left(p->>'linie', 12), left(p->>'ziel', 80), left(p->>'halt', 80), left(p->>'plan', 8),
    (p->>'live')::boolean,
    greatest(-3600, least(3600, nullif(p->>'versp','')::int)),
    greatest(-600, least(600, nullif(p->>'dt','')::int)),
    a,
    case when p->>'grund' in ('auto','tipp') then p->>'grund' end,
    greatest(0, least(86400, nullif(p->>'rt_alter','')::int)),
    left(p->>'fahrt', 120));
  if random() < 0.02 then delete from public.bahn_rueck where created_at < now() - interval '180 days'; end if;
  return true;
end $$;
revoke all on function public.add_bahn_rueck(jsonb) from public;
grant execute on function public.add_bahn_rueck(jsonb) to anon, authenticated;
-- Auswertung getrennt: select linie, count(*) filter (where antwort='kam') kam, count(*) filter (where antwort='spaeter') spaeter, count(*) filter (where antwort='nicht') nicht from public.bahn_rueck group by 1 order by 4 desc;
