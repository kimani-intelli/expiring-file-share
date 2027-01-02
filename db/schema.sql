-- Safe to run again: it only adds what is missing.

-- user_id is the Clerk user ID. Clerk owns the accounts, so there is no users table.
create table if not exists files (
  id           uuid primary key default gen_random_uuid(),
  user_id      text not null,
  name         text not null check (length(trim(name)) > 0),
  storage_path text not null unique,
  size_bytes   bigint not null check (size_bytes > 0 and size_bytes <= 52428800),
  mime_type    text not null,
  created_at   timestamptz not null default now()
);

create index if not exists files_user_id_created_at_idx on files (user_id, created_at desc);

-- expires_at is required, so the database itself refuses a link that never expires.
create table if not exists share_links (
  id         uuid primary key default gen_random_uuid(),
  file_id    uuid not null references files (id) on delete cascade,
  token      text not null unique,
  expires_at timestamptz not null,
  revoked    boolean not null default false,
  created_at timestamptz not null default now(),
  -- One minute of slack covers clock differences between the app and the database.
  constraint share_links_max_lifetime
    check (expires_at <= created_at + interval '7 days 1 minute')
);

create index if not exists share_links_file_id_idx on share_links (file_id);

-- A view-only link has its own encrypted copy of the file. Without the key the
-- copy is unreadable, so clearing the key destroys it.
alter table share_links add column if not exists is_view_only boolean not null default false;
alter table share_links add column if not exists copy_path text;
alter table share_links add column if not exists copy_key text;

create index if not exists share_links_copy_path_idx
  on share_links (expires_at) where copy_path is not null;

-- Space set aside for uploads that have started but are not in files yet.
-- Without this, someone could start many uploads at once and pass the limit.
create table if not exists uploads (
  id         uuid primary key,
  user_id    text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 52428800),
  created_at timestamptz not null default now()
);

create index if not exists uploads_user_id_idx on uploads (user_id);
