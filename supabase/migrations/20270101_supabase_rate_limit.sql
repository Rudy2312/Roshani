begin;
create table if not exists public.roshani_rate_windows (
  bucket text primary key,
  hits bigint not null,
  expires_at timestamptz not null
);
create index if not exists roshani_rate_windows_expiry on public.roshani_rate_windows (expires_at);
alter table public.roshani_rate_windows enable row level security;
revoke all on public.roshani_rate_windows from public, anon, authenticated;
grant select, insert, update, delete on public.roshani_rate_windows to service_role;

create or replace function public.roshani_rate_limit(p_key text, p_window_ms integer)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  window_end timestamptz := statement_timestamp() + p_window_ms * interval '1 millisecond';
  counters jsonb;
begin
  insert into public.roshani_rate_windows as w (bucket, hits, expires_at)
  values (p_key, 1, window_end)
  on conflict (bucket) do update set
    hits = case when w.expires_at <= statement_timestamp() then 1 else w.hits + 1 end,
    expires_at = case when w.expires_at <= statement_timestamp() then excluded.expires_at else w.expires_at end
  returning jsonb_build_array(hits, ceil(extract(epoch from (expires_at - statement_timestamp())) * 1000)::bigint)
  into counters;

  if random() < 0.02 then
    delete from public.roshani_rate_windows where bucket in (
      select bucket from public.roshani_rate_windows where expires_at <= statement_timestamp()
      order by expires_at limit 128 for update skip locked
    );
  end if;
  return counters;
end;
$$;
revoke all on function public.roshani_rate_limit(text, integer) from public, anon, authenticated;
grant execute on function public.roshani_rate_limit(text, integer) to service_role;
commit;
