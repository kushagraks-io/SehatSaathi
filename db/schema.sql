-- SehatSaathi schema. Idempotent: safe to run on every deploy.
create extension if not exists pgcrypto;

create table if not exists caregivers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null default 'Community health worker',
  phone text,
  email text,
  languages text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists patients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  age integer not null check (age between 0 and 120),
  gender text check (gender in ('female', 'male', 'other')),
  village text not null,
  phone text not null,
  language text not null default 'Hindi',
  caregiver_id uuid references caregivers (id) on delete set null,
  relationship text not null default 'Son',
  caregiver_phone text,
  conditions text[] not null default '{}',
  status text not null default 'stable' check (status in ('stable', 'attention', 'critical')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists medications (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients (id) on delete cascade,
  name text not null,
  dosage text not null,
  frequency text not null default 'Once daily',
  reminder_times text[] not null default '{}',
  start_date date not null default current_date,
  end_date date,
  prescribed_by text not null,
  verified boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists calls (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients (id) on delete cascade,
  scheduled_for timestamptz not null,
  completed_at timestamptz,
  duration_seconds integer,
  language text not null,
  outcome text not null check (outcome in ('scheduled', 'completed', 'unanswered', 'failed')),
  transcript jsonb not null default '[]'::jsonb,
  summary text,
  follow_up text,
  created_at timestamptz not null default now()
);

create table if not exists alerts (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients (id) on delete cascade,
  reason text not null,
  detail text,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  assigned_to uuid references caregivers (id) on delete set null,
  status text not null default 'open' check (status in ('open', 'acknowledged', 'resolved')),
  created_at timestamptz not null default now(),
  acknowledged_at timestamptz,
  resolved_at timestamptz
);

create index if not exists patients_caregiver_idx on patients (caregiver_id);
create index if not exists patients_status_idx on patients (status);
create index if not exists medications_patient_idx on medications (patient_id);
create index if not exists calls_patient_idx on calls (patient_id);
create index if not exists calls_completed_idx on calls (completed_at desc);
create index if not exists alerts_patient_idx on alerts (patient_id);
create index if not exists alerts_open_idx on alerts (status, priority);
