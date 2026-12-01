-- Ampel-Beobachtungen (Stand 01.12.2026): neue Art 'q' (unsicherer Grünbeginn, zählt halb),
-- Abruf der letzten 90 Tage, Löschung nach 120 Tagen (App: Halbwertszeit 45 Tage).
alter table public.obs drop constraint if exists obs_kind_check;
alter table public.obs add constraint obs_kind_check check (kind = any (array['g'::bpchar,'p'::bpchar,'r'::bpchar,'q'::bpchar]));

create or replace function public.add_obs(items jsonb)
 returns integer language plpgsql security definer set search_path to ''
as $function$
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
    if v_sig is null or v_sig <= 0 or v_sec is null or v_sec not between 0 and 7 or v_kind not in ('g','p','r','q') then continue; end if;
    if v_t is null or v_t < nowt - 6*3600 or v_t > nowt + 120 then continue; end if;
    if v_kind = 'r' and (v_t2 is null or v_t2 <= v_t or v_t2 - v_t > 240) then continue; end if;
    if v_kind <> 'r' then v_t2 := null; end if;
    insert into public.obs(sig, sec, kind, t, t2) values (v_sig, v_sec, v_kind, round(v_t::numeric,1), round(v_t2::numeric,1));
    n := n + 1;
  end loop;
  -- gelegentlich alte Daten entfernen (älter als 120 Tage)
  if random() < 0.02 then
    delete from public.obs where created_at < now() - interval '120 days';
  end if;
  return n;
end $function$;

create or replace function public.get_obs(sigs bigint[])
 returns table(sig bigint, sec smallint, kind character, t double precision, t2 double precision)
 language sql stable security definer set search_path to ''
as $function$
  select o.sig, o.sec, o.kind, o.t, o.t2 from (
    select o.*, row_number() over (partition by o.sig, o.sec order by o.t desc) rn
    from public.obs o
    where o.sig = any (sigs[1:400]) and o.created_at > now() - interval '90 days'
  ) o where o.rn <= 300
$function$;
