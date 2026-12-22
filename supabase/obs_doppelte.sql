-- Grünwelle · 22.12.2026 (Marco: „Leg los“). Bereits angewendet (Migration obs_doppelte).
-- Anlass: Nachtfahrt 22.12. 00:33, Datenbank überlastet. add_obs speicherte, die Bestätigung kam aber nicht an; die App schickte
-- dieselben Messwerte bis zu 13-mal (14 Messwerte → 138 Zeilen). Jetzt speichert add_obs denselben Messwert nur einmal.
do $$
declare n int;
begin
  delete from public.obs o using (
    select id, row_number() over (partition by sig, sec, kind, t, t2 order by id) rn from public.obs) d
  where o.id = d.id and d.rn > 1;
  get diagnostics n = row_count;
  if n > 124 then raise exception 'mehr Doppelte als erwartet: %', n; end if;
end $$;

create unique index if not exists obs_einmal on public.obs (sig, sec, kind, t, t2) nulls not distinct;

create or replace function public.add_obs(items jsonb) returns integer
language plpgsql security definer set search_path to '' as $function$
declare
  it jsonb; n int := 0; nowt double precision := extract(epoch from now());
  v_sig bigint; v_sec int; v_kind text; v_t double precision; v_t2 double precision;
begin
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) > 40 then
    raise exception 'ungueltige Daten';
  end if;
  for it in select * from jsonb_array_elements(items) loop
    begin
      v_sig := (it->>'sig')::bigint; v_sec := (it->>'sec')::int; v_kind := it->>'kind';
      v_t := (it->>'t')::double precision; v_t2 := nullif(it->>'t2','')::double precision;
    exception when others then continue;
    end;
    if v_sig is null or v_sig <= 0 or v_sec is null or v_sec not between 0 and 23 or v_kind not in ('g','p','r','q') then continue; end if;
    if v_t is null or v_t < nowt - 6*3600 or v_t > nowt + 120 then continue; end if;
    if v_kind = 'r' and (v_t2 is null or v_t2 <= v_t or v_t2 - v_t > 240) then continue; end if;
    if v_kind <> 'r' then v_t2 := null; end if;
    insert into public.obs(sig, sec, kind, t, t2) values (v_sig, v_sec, v_kind, round(v_t::numeric,1), round(v_t2::numeric,1))
      on conflict (sig, sec, kind, t, t2) do nothing;
    if found then n := n + 1; end if;
  end loop;
  if random() < 0.02 then
    delete from public.obs where created_at < now() - interval '120 days';
  end if;
  return n;
end $function$;
