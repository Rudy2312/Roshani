-- Run this SQL query in your Supabase Dashboard -> SQL Editor

create table if not exists public.roshani_store (
  id text primary key,
  data jsonb not null,
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.roshani_store
  add column if not exists version bigint not null default 1;

drop function if exists public.roshani_cas_store(text, bigint, jsonb);

create or replace function public.roshani_cas_store(
  p_id text,
  p_expected_version bigint,
  p_data jsonb
)
returns table (applied boolean, new_version text)
language plpgsql
security invoker
as $$
declare
  v_new_version bigint;
  v_current_version bigint;
begin
  if p_expected_version is null or p_expected_version <= 0 then
    insert into public.roshani_store (id, data, version, updated_at)
    values (p_id, p_data, 1, now())
    on conflict (id) do nothing;

    if found then
      return query select true, '1'::text;
      return;
    end if;

    select s.version into v_current_version
    from public.roshani_store s
    where s.id = p_id;
    return query select false, v_current_version::text;
    return;
  end if;

  update public.roshani_store
  set data = p_data,
      version = version + 1,
      updated_at = now()
  where id = p_id
    and version = p_expected_version
  returning version into v_new_version;

  if found then
    return query select true, v_new_version::text;
    return;
  end if;

  select s.version into v_current_version
  from public.roshani_store s
  where s.id = p_id;
  return query select false, v_current_version::text;
end;
$$;

create table if not exists public.roshani_users (
  id text primary key,
  name text not null,
  email text unique not null,
  role text not null default 'student',
  verified boolean not null default false,
  status text not null default 'active',
  organization text default '',
  phone text default '',
  bio text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.roshani_blogs (
  id text primary key,
  slug text unique not null,
  title text not null,
  excerpt text not null,
  content text not null,
  category text not null,
  tags jsonb not null default '[]'::jsonb,
  featured_image text,
  author_id text,
  author_name text not null,
  author_role text not null,
  status text not null default 'Draft',
  moderation_note text default '',
  created_at timestamptz not null default now(),
  published_at timestamptz
);

create table if not exists public.roshani_enquiries (
  id text primary key,
  type text not null,
  name text default '',
  email text default '',
  phone text default '',
  subject text default '',
  mode text default '',
  message text default '',
  status text not null default 'New',
  data jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_roshani_enquiries_created_at
  on public.roshani_enquiries (created_at desc);

-- ── OTP verifications ────────────────────────────────────────────────────────
-- Stores hashed OTPs for two-step login verification.
-- The plaintext OTP is never stored.
create table if not exists public.roshani_otp_verifications (
  id          text primary key,
  email       text not null,
  purpose     text not null default 'login',
  otp_hash    text not null,
  expires_at  bigint not null,            -- Unix ms timestamp
  failed_attempts integer not null default 0,
  max_attempts    integer not null default 3,
  consumed_at bigint default null,        -- Unix ms timestamp when used
  invalidated boolean not null default false,
  created_at  bigint not null             -- Unix ms timestamp
);

create index if not exists idx_roshani_otp_email_purpose
  on public.roshani_otp_verifications (email, purpose);

create index if not exists idx_roshani_otp_created_at
  on public.roshani_otp_verifications (created_at desc);

alter table public.roshani_store enable row level security;
revoke all on table public.roshani_store
from public, anon, authenticated;
alter table public.roshani_users enable row level security;
alter table public.roshani_blogs enable row level security;
alter table public.roshani_enquiries enable row level security;
alter table public.roshani_otp_verifications enable row level security;

grant all on table public.roshani_store to service_role;
revoke all on function public.roshani_cas_store(text, bigint, jsonb) from public, anon, authenticated;
grant execute on function public.roshani_cas_store(text, bigint, jsonb) to service_role;
grant all on table public.roshani_users to service_role;
grant all on table public.roshani_blogs to service_role;
grant all on table public.roshani_enquiries to service_role;
grant all on table public.roshani_otp_verifications to service_role;
