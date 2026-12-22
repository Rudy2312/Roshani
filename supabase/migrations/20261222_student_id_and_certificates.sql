-- Migration: Automatic Student ID (ROS-STU-XXXXXX) & Certificate System (ROS-CERT-XXXXXX)

create sequence if not exists public.roshani_student_code_seq start 1;
create sequence if not exists public.roshani_cert_code_seq start 1;

alter table public.roshani_users
  add column if not exists student_code text unique;

-- Backfill existing students without a student_code
update public.roshani_users
set student_code = 'ROS-STU-' || lpad(nextval('public.roshani_student_code_seq')::text, 6, '0')
where (role = 'student' or role = 'guest')
  and (student_code is null or student_code = '');

create table if not exists public.roshani_certificates (
  id text primary key,
  certificate_number text unique not null,
  student_id text not null,
  student_code text not null,
  student_name text not null,
  course_id text,
  course_name text not null,
  batch text,
  final_grade text not null,
  issue_date text not null,
  status text not null default 'VALID' check (status in ('VALID', 'REVOKED')),
  issued_by text,
  reissued_from text,
  template_snapshot jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_roshani_certs_number on public.roshani_certificates (certificate_number);
create index if not exists idx_roshani_certs_student_code on public.roshani_certificates (student_code);
create index if not exists idx_roshani_certs_student_id on public.roshani_certificates (student_id);

alter table public.roshani_certificates enable row level security;

drop policy if exists "Public can verify certificates" on public.roshani_certificates;
create policy "Public can verify certificates"
  on public.roshani_certificates
  for select
  using (true);
