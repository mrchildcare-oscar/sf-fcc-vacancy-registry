-- Restores the monthly snapshot as it was before 2026-12-18. Live project egaecoxcpwqldktxlmvi.
-- December 2026 as counted on Dec 1, in case the Dec 31 count has already replaced it (step 4).

begin;

-- 1. Original function (counts every row in public_listings).
create or replace function public.capture_community_snapshot()
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare
  v_month date := date_trunc('month', now())::date;
begin
  insert into public.community_snapshots (
    snapshot_month, captured_at,
    programs_with_openings, open_spots, waitlist_only,
    elfa_programs, beyond_elfa_programs,
    spots_by_age, programs_by_neighborhood, programs_by_language, freshness
  )
  select
    v_month,
    now(),
    count(*),
    coalesce(sum(total_spots_available), 0),
    count(*) filter (where total_spots_available = 0 and waitlist_available),
    count(*) filter (where is_elfa_network),
    count(*) filter (where not is_elfa_network),
    jsonb_build_object(
      'infant',     coalesce(sum(infant_spots), 0),
      'toddler',    coalesce(sum(toddler_spots), 0),
      'preschool',  coalesce(sum(preschool_spots), 0),
      'school_age', coalesce(sum(school_age_spots), 0)
    ),
    coalesce((
      select jsonb_object_agg(nb, c) from (
        select coalesce(nullif(trim(neighborhood), ''), 'Unlisted') as nb, count(*) as c
        from public.public_listings group by 1
      ) t
    ), '{}'::jsonb),
    coalesce((
      select jsonb_object_agg(lang, c) from (
        select jsonb_array_elements_text(languages) as lang, count(*) as c
        from public.public_listings group by 1
      ) t
    ), '{}'::jsonb),
    jsonb_build_object(
      'fresh', count(*) filter (where last_updated >  now() - interval '14 days'),
      'aging', count(*) filter (where last_updated <= now() - interval '14 days' and last_updated > now() - interval '30 days'),
      'stale', count(*) filter (where last_updated <= now() - interval '30 days')
    )
  from public.public_listings
  on conflict (snapshot_month) do update set
    captured_at              = excluded.captured_at,
    programs_with_openings   = excluded.programs_with_openings,
    open_spots               = excluded.open_spots,
    waitlist_only            = excluded.waitlist_only,
    elfa_programs            = excluded.elfa_programs,
    beyond_elfa_programs     = excluded.beyond_elfa_programs,
    spots_by_age             = excluded.spots_by_age,
    programs_by_neighborhood = excluded.programs_by_neighborhood,
    programs_by_language     = excluded.programs_by_language,
    freshness                = excluded.freshness;
end;
$function$;

-- 2. Original schedule.
select cron.alter_job(
  (select jobid from cron.job where jobname = 'capture-community-snapshot-monthly'),
  schedule := '0 9 1 * *');

-- 3. Marker column.
alter table public.community_snapshots drop column counting_rule;

commit;

-- 4. Only if December was replaced:
-- update public.community_snapshots set
--   captured_at = '2026-12-01T09:00:00.27702+00:00', programs_with_openings = 50, open_spots = 182,
--   waitlist_only = 5, elfa_programs = 38, beyond_elfa_programs = 12,
--   spots_by_age = '{"infant":72,"toddler":71,"preschool":26,"school_age":13}',
--   programs_by_neighborhood = '{"SoMa":3,"Sunset":1,"Bayview":2,"Portola":8,"Unlisted":3,"Chinatown":4,"Excelsior":8,"Oceanview":1,"Noe Valley":1,"Lake Merced":1,"Mission Bay":2,"Hayes Valley":1,"Outer Sunset":1,"Bernal Heights":2,"Crocker Amazon":1,"Visitacion Valley":8,"Other (not listed)":2,"South San Francisco":1}',
--   programs_by_language = '{"English":40,"Russian":1,"Spanish":5,"Mandarin":38,"Cantonese":41}',
--   freshness = '{"aging":21,"fresh":2,"stale":27}', digest_sent_at = '2026-12-01T10:01:10.311+00:00'
-- where snapshot_month = '2026-12-01';
