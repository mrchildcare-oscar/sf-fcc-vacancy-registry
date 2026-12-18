-- APPLIED 2026-12-18 to live project egaecoxcpwqldktxlmvi with Oscar's approval. Undo: 2026-12-18-monthly-count-UNDO.sql
-- Counts at month's end: cron moves to 06:59 UTC on the 1st (10:59 p.m. Pacific on the last day;
-- 11:59 p.m. in summer) and files the row under the month that just ended. The count matches
-- /insights: not expired, open today, at least one spot. The digest still sends at 10:00 UTC.
-- December 2026 is replaced by the Dec 31 count. Old values, counted Dec 1:
-- programs_with_openings 50, open_spots 182 (full row: see the query below; save it first).
--   select * from public.community_snapshots where snapshot_month = '2026-12-01';
-- June to November stay as saved, marked counting_rule 1.
-- Apply before 2026-12-31 22:59 Pacific; the script refuses to run after that.

begin;

do $$ begin
  if now() >= '2027-01-01 06:59+00' then
    raise exception 'Too late for the December 2026 count; revisit this script before applying';
  end if;
end $$;

alter table public.community_snapshots add column counting_rule smallint not null default 1;

create or replace function public.capture_community_snapshot()
 returns void language plpgsql security definer set search_path to 'public'
as $function$
declare
  v_month date := date_trunc('month', now() - interval '1 day')::date;
begin
  insert into public.community_snapshots (
    snapshot_month, captured_at, counting_rule,
    programs_with_openings, open_spots, waitlist_only,
    elfa_programs, beyond_elfa_programs,
    spots_by_age, programs_by_neighborhood, programs_by_language, freshness
  )
  with live as (
    select * from public.public_listings where expires_at > now()
  ), open as (
    select * from live
    where total_spots_available > 0 -- Same as isOpenNow() in src/lib/upcoming.ts: only a date 1 to 6 months ahead is "later".
      and not (date_trunc('month', available_date) between
            date_trunc('month', now() at time zone 'America/Los_Angeles') + interval '1 month'
        and date_trunc('month', now() at time zone 'America/Los_Angeles') + interval '6 months')
  )
  select
    v_month, now(), 2,
    count(*),
    coalesce(sum(total_spots_available), 0),
    (select count(*) from live where total_spots_available = 0 and waitlist_available),
    count(*) filter (where is_elfa_network),
    count(*) filter (where not is_elfa_network),
    jsonb_build_object(
      'infant',     coalesce(sum(infant_spots), 0),
      'toddler',    coalesce(sum(toddler_spots), 0),
      'preschool',  coalesce(sum(preschool_spots), 0),
      'school_age', coalesce(sum(school_age_spots), 0)
    ),
    coalesce((select jsonb_object_agg(nb, c) from (
      select coalesce(nullif(trim(neighborhood), ''), 'Unlisted') as nb, count(*) as c from open group by 1) t), '{}'::jsonb),
    coalesce((select jsonb_object_agg(lang, c) from (
      select jsonb_array_elements_text(languages) as lang, count(*) as c from open group by 1) t), '{}'::jsonb),
    -- Unchanged: every listed home, so the email's "not updated in a month" reminder keeps its reach.
    (select jsonb_build_object(
      'fresh', count(*) filter (where last_updated >  now() - interval '14 days'),
      'aging', count(*) filter (where last_updated <= now() - interval '14 days' and last_updated > now() - interval '30 days'),
      'stale', count(*) filter (where last_updated <= now() - interval '30 days')
    ) from public.public_listings)
  from open
  on conflict (snapshot_month) do update set
    captured_at              = excluded.captured_at,
    counting_rule            = excluded.counting_rule,
    programs_with_openings   = excluded.programs_with_openings,
    open_spots               = excluded.open_spots,
    waitlist_only            = excluded.waitlist_only,
    elfa_programs            = excluded.elfa_programs,
    beyond_elfa_programs     = excluded.beyond_elfa_programs,
    spots_by_age             = excluded.spots_by_age,
    programs_by_neighborhood = excluded.programs_by_neighborhood,
    programs_by_language     = excluded.programs_by_language,
    freshness                = excluded.freshness,
    -- Replacing an old-count row: clear its "emailed" mark so the digest sends the new one.
    digest_sent_at           = case when community_snapshots.counting_rule = 1 then null
                                    else community_snapshots.digest_sent_at end;
end;
$function$;

select cron.alter_job(
  (select jobid from cron.job where jobname = 'capture-community-snapshot-monthly'),
  schedule := '59 6 1 * *');

commit;
