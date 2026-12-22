-- Phase 3, Stage 3C2: Server-backed Community Leaderboard
-- Forward-only migration. Do not execute against production without review.

create index if not exists idx_community_point_tx_event_created
  on public.community_point_transactions (event_type, created_at, user_id);

create or replace function public.community_get_leaderboard(
  p_period text default 'all',
  p_limit integer default 50
)
returns table (
  rank bigint,
  user_id text,
  name text,
  points bigint
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_period text := lower(coalesce(btrim(p_period), 'all'));
  v_limit integer := greatest(1, least(coalesce(p_limit, 50), 100));
  v_since timestamptz;
begin
  if v_period not in ('weekly', 'monthly', 'all') then
    raise exception 'Invalid leaderboard period' using errcode = '22023';
  end if;

  if v_period = 'weekly' then
    v_since := date_trunc('week', now());
  elsif v_period = 'monthly' then
    v_since := date_trunc('month', now());
  else
    v_since := null;
  end if;

  return query
  with agg as (
    select
      u.id as uid,
      coalesce(nullif(btrim(u.name), ''), 'Member') as display_name,
      sum(t.points)::bigint as total_points,
      min(t.created_at) as first_activity_at
    from public.community_point_transactions t
    join public.roshani_users u on u.id = t.user_id
    where t.event_type in (
      'ask_question',
      'post_answer',
      'accepted_answer',
      'accepted_answer_reversal',
      'upvote_received',
      'upvote_reversal',
      'quiz_completion',
      'quiz_correct'
    )
      and lower(coalesce(u.status, 'active')) = 'active'
      and (v_since is null or t.created_at >= v_since)
    group by u.id, u.name
    having sum(t.points) > 0
  )
  select
    row_number() over (
      order by agg.total_points desc, agg.first_activity_at asc, agg.uid asc
    )::bigint as rank,
    agg.uid as user_id,
    agg.display_name as name,
    agg.total_points as points
  from agg
  order by agg.total_points desc, agg.first_activity_at asc, agg.uid asc
  limit v_limit;
end;
$$;

revoke all on function public.community_get_leaderboard(text, integer) from public, anon, authenticated;
grant execute on function public.community_get_leaderboard(text, integer) to service_role;
