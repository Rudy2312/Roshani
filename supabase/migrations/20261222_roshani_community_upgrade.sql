-- Roshani Community, FAQ, Quizzes, Leaderboard & Rewards Upgrade Migration
-- Non-destructive extension of 20261221_roshani_community.sql

-- 1. Categorized & Official FAQs
create table if not exists public.community_faqs (
  id bigserial primary key,
  category text not null default 'General',
  question text not null,
  answer text not null,
  is_official boolean not null default true,
  is_published boolean not null default true,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  related_question text not null default '',
  helpful_count integer not null default 0,
  not_helpful_count integer not null default 0,
  source_question_id bigint null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_community_faqs_published
  on public.community_faqs (is_published, category, sort_order);

-- 2. Extend Quizzes with timer, unlock cost, and answer explanations
alter table public.community_quizzes
  add column if not exists time_limit_seconds integer not null default 300,
  add column if not exists unlock_cost integer not null default 0,
  add column if not exists description text not null default '';

alter table public.community_quiz_questions
  add column if not exists explanation text not null default '';

create table if not exists public.community_quiz_unlocks (
  id bigserial primary key,
  user_id text not null,
  quiz_id bigint not null references public.community_quizzes(id) on delete cascade,
  points_spent integer not null default 0,
  unlocked_at timestamptz not null default now(),
  unique (user_id, quiz_id)
);

-- 3. Extend Rewards & Redemptions for Coupons & Merchandise
alter table public.community_rewards
  add column if not exists category text not null default 'Course Discount',
  add column if not exists image_url text not null default '',
  add column if not exists expiry_date timestamptz null,
  add column if not exists discount_type text not null default 'percent',
  add column if not exists discount_value numeric not null default 0,
  add column if not exists applicable_course text not null default 'All Courses';

alter table public.community_reward_redemptions
  add column if not exists coupon_code text null,
  add column if not exists status text not null default 'Pending',
  add column if not exists admin_note text not null default '',
  add column if not exists updated_at timestamptz not null default now();

create unique index if not exists idx_community_redemptions_coupon_code
  on public.community_reward_redemptions (coupon_code)
  where coupon_code is not null;

-- 4. Community Reports
create table if not exists public.community_reports (
  id bigserial primary key,
  target_type text not null,
  target_id bigint not null,
  reporter_id text not null,
  reason text not null,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create index if not exists idx_community_reports_status
  on public.community_reports (status, created_at desc);

-- 5. Community Settings (Points, Quiz Unlock Costs, Categories)
create table if not exists public.community_settings (
  id text primary key,
  points_config jsonb not null default '{"welcome":10,"ask":5,"answer":10,"upvote":2,"accepted":20}'::jsonb,
  quiz_unlock_costs jsonb not null default '{"Easy":20,"Medium":40,"Hard":60}'::jsonb,
  categories jsonb not null default '["AutoCAD","Revit & BIM","SOLIDWORKS","CATIA","3D Designing","Architecture & Engineering","CAM & Manufacturing","CAE & Simulation","General Technical Support"]'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.community_settings (id)
values ('default')
on conflict (id) do nothing;

-- 6. RLS Policies (Public read for published FAQs; backend service_role handles writes)
alter table public.community_faqs enable row level security;
drop policy if exists "Public read published community_faqs" on public.community_faqs;
create policy "Public read published community_faqs"
  on public.community_faqs for select
  to anon, authenticated
  using (is_published = true);
