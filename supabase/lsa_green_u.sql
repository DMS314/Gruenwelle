-- !! BEENDET am 22.12.2026: Job lsa-green-u abgeschaltet, nicht wieder so anlegen. Das delete je Minute durchsuchte die ganze Tabelle
-- (1 Mio. Zeilen, > 3 s); vermutlich dadurch Datenbank 21.12. 20:02 bis 22.12. 05:50 fast im Stillstand. Tabelle bleibt bis zur Auswertung.
-- Grünwelle · Messung 20.12.2026 (Marco: „Ja, leg die Tabelle und den Job an“). Bereits angewendet (Migration lsa_green_u_messung).
-- Zweck: vollständige Grünbeginne aller Gruppen (auch unscharfe, die lsa_put seit 02.12. nicht in lsa_green_h schreibt) für die Umlauf-Analyse.
-- Ändert keine Prognose: weder App noch lsa_near lesen diese Tabelle. Unlogged (kaum Disk IO), Rohdaten 10 Tage.
-- Je Minute: Übergänge p < 0,5 → ≥ 0,5 aus lsa_prog mit Zeitpunkt im Fenster [pub, pub + 60 s). fz = Prognose überwiegend unscharf.
-- Achtung: Bei unscharfen Gruppen ist t der Moment, in dem die Stadt-Wahrscheinlichkeit 50 % überschreitet, nicht sicher der echte Grünbeginn.

create unlogged table if not exists public.lsa_green_u (
  grp text not null, t timestamptz not null, pub timestamptz not null, p real, fz boolean,
  primary key (grp, t));
alter table public.lsa_green_u enable row level security;

create or replace function public.lsa_green_u_take() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  with x as (
    select p.grp, p.pub, p.base, p.v,
      (select sum(case when (p.v->>(2*i+1))::float8 > 0.1 and (p.v->>(2*i+1))::float8 < 0.9 then 1 else 0 end)::float / greatest(jsonb_array_length(p.v)/2,1)
         from generate_series(0, jsonb_array_length(p.v)/2-1) i) > 0.3 as fz
    from lsa_prog p where p.pub > now() - interval '3 minutes' and jsonb_array_length(p.v) >= 4),
  s as (
    select x.grp, x.pub, x.fz, x.base + make_interval(secs => (x.v->>(2*i))::float8) as t, (x.v->>(2*i+1))::real as p
    from x, generate_series(1, jsonb_array_length(x.v)/2-1) i
    where (x.v->>(2*i+1))::float8 >= 0.5 and (x.v->>(2*i-1))::float8 < 0.5)
  insert into lsa_green_u(grp, t, pub, p, fz)
  select grp, t, pub, p, fz from s where t >= pub and t < pub + interval '60 seconds'
  on conflict (grp, t) do nothing;
  get diagnostics n = row_count;
  delete from lsa_green_u where t < now() - interval '10 days';
  return n;
end $$;
revoke all on function public.lsa_green_u_take() from public, anon, authenticated;

select cron.unschedule('lsa-green-u') where exists (select 1 from cron.job where jobname = 'lsa-green-u');
select cron.schedule('lsa-green-u', '* * * * *', 'select pg_sleep(40); select public.lsa_green_u_take();');

-- Rückbau nach der Auswertung:
-- select cron.unschedule('lsa-green-u'); drop function public.lsa_green_u_take(); drop table public.lsa_green_u;
