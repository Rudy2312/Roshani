-- Run this SQL query in your Supabase Dashboard -> SQL Editor

create table if not exists public.roshani_store (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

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

alter table public.roshani_store enable row level security;
alter table public.roshani_users enable row level security;
alter table public.roshani_blogs enable row level security;
alter table public.roshani_enquiries enable row level security;

grant all on table public.roshani_store to service_role;
grant all on table public.roshani_users to service_role;
grant all on table public.roshani_blogs to service_role;
grant all on table public.roshani_enquiries to service_role;
