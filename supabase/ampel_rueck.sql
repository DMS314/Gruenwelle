-- Ampel-Rückfragen (20.12.2026 · 4): Antworten auf „Vorige Ampel: war sie aus?“ (nacht) und „bei Grün losgefahren?“ (halt)
-- Die App ruft rpc('add_ampel_rueck',{p:{...}}) nur bei „Teilen“ an und nicht in der Simulation. Keine Nutzerposition.
create table if not exists public.ampel_rueck (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  sig bigint,
  schluessel text,
  art text not null check (art in ('nacht','halt')),
  antwort text not null check (antwort in ('aus','an','ja','spaet')),
  abw real,
  nacht text,
  stadt text,
  stunde smallint
);
alter table public.ampel_rueck enable row level security;   -- keine Policies: nur über die Funktion

create or replace function public.add_ampel_rueck(p jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_art text := p->>'art'; v_a text := p->>'antwort';
begin
  if jsonb_typeof(p) <> 'object'
     or v_art not in ('nacht','halt')
     or not ((v_art = 'nacht' and v_a in ('aus','an')) or (v_art = 'halt' and v_a in ('ja','spaet'))) then
    raise exception 'ungueltige Antwort';
  end if;
  insert into public.ampel_rueck(sig, schluessel, art, antwort, abw, nacht, stadt, stunde)
  values (
    nullif(p->>'sig','')::bigint,
    left(p->>'schluessel', 40), v_art, v_a,
    greatest(-300, least(300, nullif(p->>'abw','')::real)),
    case when p->>'nacht' in ('aus','unbekannt') then p->>'nacht' end,
    left(p->>'stadt', 20),
    case when (p->>'stunde') ~ '^\d{1,2}$' and (p->>'stunde')::int between 0 and 23 then (p->>'stunde')::smallint end);
  if random() < 0.02 then delete from public.ampel_rueck where created_at < now() - interval '180 days'; end if;
  return true;
end $$;
revoke all on function public.add_ampel_rueck(jsonb) from public;
grant execute on function public.add_ampel_rueck(jsonb) to anon, authenticated;

-- Auswertung, z. B. Ampeln, die nachts oft aus sind:
-- select sig, schluessel, count(*) filter (where antwort='aus') aus, count(*) n from public.ampel_rueck where art='nacht' group by 1,2 order by aus desc;
-- Rückbau: drop function public.add_ampel_rueck(jsonb); drop table public.ampel_rueck;
