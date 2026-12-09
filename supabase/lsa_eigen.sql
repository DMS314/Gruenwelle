-- Grünwelle · Option B (07.12.2026): eigenes Ampelmodell je Signalgruppe auf dem Server.
-- Voraussetzung: lsa_green_h (supabase/lsa_verlauf.sql, lsa_unscharf.sql) existiert.
-- Die Edge Function `lsa-eigen` (supabase/functions/lsa-eigen) schreibt in diese Tabellen, alle 10 Minuten per pg_cron.
-- Im Supabase-SQL-Editor komplett ausführen. Ändert keine bestehenden Daten oder Funktionen außer den neuen.

-- Aktuelles Modell je Gruppe (nur Service-Rolle)
create table if not exists public.lsa_own (
  grp text primary key,
  cls text not null,                 -- Tagestyp: tag / nacht / we
  status text not null,              -- ok / still / zu_wenig / keine_daten
  cyc real,                          -- Umlauf in s (Median der Grünbeginn-Abstände)
  conf real,                         -- Anteil Abstände innerhalb ±3 s vom Umlauf
  n int,                             -- Anzahl Abstände
  last_t timestamptz,                -- letzter gesehener Grünbeginn
  next_t timestamptz,                -- nächster vorhergesagter Grünbeginn
  sicher boolean not null default false,
  updated timestamptz not null default now()
);

-- Vorhersagen 90–240 s voraus, bis der Vergleich mit der Stadt-Prognose läuft
create table if not exists public.lsa_own_fc (
  id bigserial primary key,
  grp text not null,
  pub timestamptz not null,
  t timestamptz not null,
  cls text,
  conf real,
  sicher boolean not null default false
);
create index if not exists lsa_own_fc_t on public.lsa_own_fc (t);

-- Qualität je Tag, Tagestyp und Sicherheit: n Vorhersagen, ok3 höchstens 3 s daneben, ok10 höchstens 10 s daneben
create table if not exists public.lsa_own_q (
  day date not null,
  cls text not null,
  sicher boolean not null,
  n int not null default 0,
  ok3 int not null default 0,
  ok10 int not null default 0,
  primary key (day, cls, sicher)
);

alter table public.lsa_own enable row level security;
alter table public.lsa_own_fc enable row level security;
alter table public.lsa_own_q enable row level security;

-- Zeilen aus lsa_green_h für die Edge Function, nur bestimmte Berliner Stunden, seitenweise
create or replace function public.lsa_eigen_rows(p_since timestamptz, p_hours int[], p_off int, p_lim int)
returns table (grp text, h timestamptz, s smallint[])
language sql stable security definer set search_path = public as $$
  select g.grp, g.h, g.s from lsa_green_h g
  where g.h >= p_since and extract(hour from g.h at time zone 'Europe/Berlin')::int = any(p_hours)
  order by g.grp, g.h
  offset p_off limit p_lim;
$$;
revoke all on function public.lsa_eigen_rows(timestamptz, int[], int, int) from public, anon, authenticated;
grant execute on function public.lsa_eigen_rows(timestamptz, int[], int, int) to service_role;

-- Qualität zählen (addiert zu den vorhandenen Tageswerten)
create or replace function public.lsa_own_add(p jsonb)
returns void language sql security definer set search_path = public as $$
  insert into lsa_own_q (day, cls, sicher, n, ok3, ok10)
  select x.day, x.cls, x.sicher, x.n, x.ok3, x.ok10
  from jsonb_to_recordset(p) as x(day date, cls text, sicher boolean, n int, ok3 int, ok10 int)
  on conflict (day, cls, sicher) do update set
    n = lsa_own_q.n + excluded.n, ok3 = lsa_own_q.ok3 + excluded.ok3, ok10 = lsa_own_q.ok10 + excluded.ok10;
$$;
revoke all on function public.lsa_own_add(jsonb) from public, anon, authenticated;
grant execute on function public.lsa_own_add(jsonb) to service_role;

-- Aufräumen: Qualität nur 60 Tage behalten
-- (wird in der Edge Function nicht aufgerufen; bei Bedarf in den Cron-Job aufnehmen)
-- delete from lsa_own_q where day < current_date - 60;

-- Abfrage für Marco: Trefferquote je Tagestyp und Sicherheit (letzte 7 Tage)
-- select cls, sicher, sum(n) as vorhersagen,
--        round(100.0 * sum(ok3) / nullif(sum(n),0), 1) as pct_3s,
--        round(100.0 * sum(ok10) / nullif(sum(n),0), 1) as pct_10s
-- from lsa_own_q where day >= current_date - 7 group by cls, sicher order by cls, sicher;
