-- PulseDesk PostgreSQL Schema & Row-Level Security for Supabase
create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  role text not null default 'reader' check (role in ('reader', 'editor', 'admin')),
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id text primary key,
  name text not null,
  description text,
  image text,
  meta_title text,
  meta_description text,
  ads_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.posts (
  id text primary key,
  title text not null,
  category text references public.categories(id) on update cascade,
  author text not null,
  date date not null default current_date,
  updated date not null default current_date,
  status text not null default 'draft' check (status in ('draft', 'published', 'scheduled')),
  featured boolean not null default false,
  editors_pick boolean not null default false,
  recommended boolean not null default false,
  exclude_ads boolean not null default false,
  image text,
  image_alt text,
  image_caption text,
  description text,
  body text not null,
  tags text[] not null default '{}',
  meta_title text,
  meta_description text,
  focus_keyword text,
  canonical text,
  og_title text,
  og_description text,
  og_image text,
  created_at timestamptz not null default now()
);

create table if not exists public.tags (
  id text primary key,
  name text not null unique,
  description text
);

create table if not exists public.comments (
  id text primary key,
  article text not null references public.posts(id) on delete cascade,
  author_name text not null,
  email text,
  text text not null check (char_length(text) <= 1500),
  approved boolean not null default false,
  date timestamptz not null default now()
);

create table if not exists public.bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id text not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create table if not exists public.advertisements (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.website_settings (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.newsletter_subscribers (
  id text primary key,
  email text not null unique,
  status text not null default 'active',
  date timestamptz not null default now()
);

-- Enable Row-Level Security
alter table public.users enable row level security;
alter table public.categories enable row level security;
alter table public.posts enable row level security;
alter table public.tags enable row level security;
alter table public.comments enable row level security;
alter table public.bookmarks enable row level security;
alter table public.advertisements enable row level security;
alter table public.website_settings enable row level security;
alter table public.newsletter_subscribers enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.users where id = auth.uid() and role in ('admin', 'editor')
  );
$$;

-- Public Read Policies
create policy "Public read published posts" on public.posts for select using (status = 'published' or public.is_admin());
create policy "Admin write posts" on public.posts for all using (public.is_admin()) with check (public.is_admin());

create policy "Public read categories" on public.categories for select using (true);
create policy "Admin write categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());

create policy "Public read tags" on public.tags for select using (true);
create policy "Admin write tags" on public.tags for all using (public.is_admin()) with check (public.is_admin());

create policy "Public read approved comments" on public.comments for select using (approved = true or public.is_admin());
create policy "Public insert pending comments" on public.comments for insert with check (approved = false);
create policy "Admin moderate comments" on public.comments for update using (public.is_admin());
create policy "Admin delete comments" on public.comments for delete using (public.is_admin());

create policy "Own bookmarks" on public.bookmarks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Public read ads" on public.advertisements for select using (true);
create policy "Admin write ads" on public.advertisements for all using (public.is_admin()) with check (public.is_admin());

create policy "Public read settings" on public.website_settings for select using (true);
create policy "Admin write settings" on public.website_settings for all using (public.is_admin()) with check (public.is_admin());

create policy "Public subscribe newsletter" on public.newsletter_subscribers for insert with check (true);
create policy "Admin manage newsletter" on public.newsletter_subscribers for select using (public.is_admin());
create policy "Admin delete newsletter" on public.newsletter_subscribers for delete using (public.is_admin());
