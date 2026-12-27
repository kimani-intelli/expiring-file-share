-- user_id is the Clerk user ID. Clerk owns the accounts, so there is no users table.
create table files (
  id           uuid primary key default gen_random_uuid(),
  user_id      text not null,
  name         text not null check (length(trim(name)) > 0),
  storage_path text not null unique,
  size_bytes   bigint not null check (size_bytes > 0 and size_bytes <= 52428800),
  mime_type    text not null,
  created_at   timestamptz not null default now()
);

create index files_user_id_created_at_idx on files (user_id, created_at desc);

-- expires_at is required, so the database itself refuses a link that never expires.
create table share_links (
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

create index share_links_file_id_idx on share_links (file_id);
