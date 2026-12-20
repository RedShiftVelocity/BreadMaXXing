-- BreadMaXXing schema for Neon Postgres (apply when DATABASE_URL exists).
create table if not exists users (
  id text primary key, email text unique not null, created_at timestamptz default now()
);
insert into users (id, email) values ('user_admin', 'admin@manishsinha.me')
  on conflict (email) do nothing;
create table if not exists goals (
  id text primary key, owner text not null references users(email),
  title text not null, why text, parent_id text references goals(id),
  status text not null default 'active', created_at timestamptz default now()
);
create table if not exists metrics (
  id text primary key, goal_id text not null references goals(id) on delete cascade,
  role text not null check (role in ('primary','secondary')),
  name text not null, unit text default '', start_value double precision default 0,
  current_value double precision default 0, target_value double precision default 100
);
create unique index if not exists one_primary_per_goal
  on metrics (goal_id) where role = 'primary';
create table if not exists metric_logs (
  id bigserial primary key, metric_id text not null references metrics(id) on delete cascade,
  value double precision not null, note text, at timestamptz default now()
);
create table if not exists tasks (
  id text primary key, owner text not null, title text not null,
  goal_id text references goals(id), done boolean default false,
  created_at timestamptz default now()
);
create table if not exists checkins (
  id text primary key, owner text not null, goal_id text references goals(id),
  looking_for text, found text, created_at timestamptz default now()
);
create table if not exists relations (
  id text primary key, from_type text not null, from_id text not null,
  to_type text not null, to_id text not null, type text not null, note text
);
create table if not exists attachments (
  id text primary key, owner text not null, entity_type text not null,
  entity_id text not null, url text not null, name text,
  created_at timestamptz default now()
);
