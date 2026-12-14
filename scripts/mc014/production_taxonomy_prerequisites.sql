-- Existing taxonomy definitions, provisioned for inactive proposals only.
create table if not exists portal_private.taxonomy_terms (
  id text primary key check(id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(id)<=80),
  kind text not null check(kind in ('area','theme','keyword')),
  label text not null check(length(trim(label)) between 1 and 200),
  description text not null check(length(trim(description)) between 1 and 4000),
  status text not null default 'proposed' check(status in ('proposed','under_review','approved','active','retired')),
  original_status text,
  evidence_locator text,
  replaced_by text references portal_private.taxonomy_terms(id),
  revision integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  modified_by uuid references auth.users(id),
  first_activated_at timestamptz,
  approved_at timestamptz,
  approved_by uuid references auth.users(id),
  check(replaced_by is null or (status='retired' and replaced_by<>id))
);
create unique index if not exists taxonomy_unique_label on portal_private.taxonomy_terms(kind,lower(trim(label))) where status<>'retired';
create table if not exists portal_private.taxonomy_term_sources (
  term_id text not null references portal_private.taxonomy_terms(id),
  source_id text not null references portal_private.taxonomy_sources(id),
  primary key(term_id,source_id)
);
create table if not exists portal_private.taxonomy_active_versions (
  term_id text primary key references portal_private.taxonomy_terms(id),
  snapshot jsonb not null,
  activated_at timestamptz not null default now(),
  activated_by uuid references auth.users(id)
);

alter table portal_private.taxonomy_terms enable row level security;
alter table portal_private.taxonomy_term_sources enable row level security;
alter table portal_private.taxonomy_active_versions enable row level security;
revoke all on portal_private.taxonomy_terms,portal_private.taxonomy_term_sources,
  portal_private.taxonomy_active_versions from public,anon,authenticated;
