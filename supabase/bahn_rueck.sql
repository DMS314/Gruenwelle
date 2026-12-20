-- Bahn-Rückfrage (20.12.2026 · 3): Antworten „Kam“ / „Kam nicht“ auf angezeigte Bahnen und Busse
-- Die App ruft rpc('add_bahn_rueck',{p:{...}}) nur bei „Teilen“ an und nicht in der Simulation.
-- Anonym: keine Position des Nutzers, nur Ampel-Nummer, Linie, Ziel, Haltestelle, Planzeit und Echtzeitstand.
create table if not exists public.bahn_rueck (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  sig bigint,
  linie text,
  ziel text,
  halt text,
  plan text,
  live boolean,
  versp int,
  dt int,
  antwort text not null check (antwort in ('kam','nicht')),
  grund text check (grund in ('auto','tipp')),
  rt_alter int,
  fahrt text
);
alter table public.bahn_rueck enable row level security;   -- keine Policies: nur über die Funktion

create or replace function public.add_bahn_rueck(p jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare a text := p->>'antwort';
begin
  if jsonb_typeof(p) <> 'object' or a not in ('kam','nicht') then raise exception 'ungueltige Antwort'; end if;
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

-- Auswertung, z. B. welche Linien/Haltestellen oft „kam nicht“ bekommen:
-- select linie, halt, live, count(*) filter (where antwort='nicht') nicht, count(*) n from public.bahn_rueck group by 1,2,3 order by nicht desc;
-- Rückbau: drop function public.add_bahn_rueck(jsonb); drop table public.bahn_rueck;
