-- ============================================================================
-- SAMIR EHAB — THE EDITING UNIVERSE
-- Supabase Database Schema, Row-Level Security (RLS) & Storage Bucket Setup
-- Run this script once in your Supabase SQL Editor (Free Tier Compatible).
-- ============================================================================

-- 1. Admin allowlist table (prevents arbitrary signed-up users from editing)
create table if not exists public.admin_users (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- Helper function checking whether the signed-in user's email is allowlisted
create or replace function public.is_portfolio_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- IMPORTANT: Replace with your own Supabase Auth email after creating your user:
insert into public.admin_users (email)
values ('samirehab96@gmail.com')
on conflict (email) do nothing;

-- 2. Portfolio projects table
create table if not exists public.projects (
  id text primary key,
  title text not null check (char_length(title) between 2 and 160),
  category text not null check (category in (
    'Graphic Design',
    'Video Editing',
    'Film Content',
    'Thumbnails',
    'Creative Experiments'
  )),
  short_description text not null default '',
  details text not null default '',
  thumbnail_url text not null default '',
  media_url text not null default '',
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  external_url text not null default '',
  display_order integer not null default 1,
  published boolean not null default false,
  is_placeholder boolean not null default false,
  art_style text not null default 'cinema-frame',
  accent_tone text not null default 'silver' check (accent_tone in ('silver', 'amber', 'slate')),
  duration_label text,
  aspect_ratio text check (aspect_ratio in ('16:9', '4:3', '3:4')),
  tools_used jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.projects enable row level security;

drop policy if exists "Public can read published projects" on public.projects;
create policy "Public can read published projects"
  on public.projects
  for select
  using (published = true or public.is_portfolio_admin());

drop policy if exists "Admins can insert projects" on public.projects;
create policy "Admins can insert projects"
  on public.projects
  for insert
  with check (public.is_portfolio_admin());

drop policy if exists "Admins can update projects" on public.projects;
create policy "Admins can update projects"
  on public.projects
  for update
  using (public.is_portfolio_admin())
  with check (public.is_portfolio_admin());

drop policy if exists "Admins can delete projects" on public.projects;
create policy "Admins can delete projects"
  on public.projects
  for delete
  using (public.is_portfolio_admin());

-- 3. Singleton site settings table (profile, about, showreel, skills, contact)
create table if not exists public.site_settings (
  id integer primary key check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
  on public.site_settings
  for select
  using (true);

drop policy if exists "Admins can update site settings" on public.site_settings;
create policy "Admins can update site settings"
  on public.site_settings
  for all
  using (public.is_portfolio_admin())
  with check (public.is_portfolio_admin());

-- 4. Contact messages table (public submit, admin-only read/delete)
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) between 5 and 200),
  project_type text not null,
  budget_range text not null,
  message text not null check (char_length(message) between 15 and 3000),
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;

drop policy if exists "Anyone can submit contact inquiry" on public.contact_messages;
create policy "Anyone can submit contact inquiry"
  on public.contact_messages
  for insert
  with check (true);

drop policy if exists "Admins can read contact inquiries" on public.contact_messages;
create policy "Admins can read contact inquiries"
  on public.contact_messages
  for select
  using (public.is_portfolio_admin());

drop policy if exists "Admins can delete contact inquiries" on public.contact_messages;
create policy "Admins can delete contact inquiries"
  on public.contact_messages
  for delete
  using (public.is_portfolio_admin());

-- 5. Storage bucket for portfolio thumbnails, images, and showreel videos
insert into storage.buckets (id, name, public)
values ('portfolio-media', 'portfolio-media', true)
on conflict (id) do nothing;

drop policy if exists "Public read portfolio media" on storage.objects;
create policy "Public read portfolio media"
  on storage.objects
  for select
  using (bucket_id = 'portfolio-media');

drop policy if exists "Admins upload portfolio media" on storage.objects;
create policy "Admins upload portfolio media"
  on storage.objects
  for insert
  with check (bucket_id = 'portfolio-media' and public.is_portfolio_admin());

drop policy if exists "Admins update portfolio media" on storage.objects;
create policy "Admins update portfolio media"
  on storage.objects
  for update
  using (bucket_id = 'portfolio-media' and public.is_portfolio_admin());

drop policy if exists "Admins delete portfolio media" on storage.objects;
create policy "Admins delete portfolio media"
  on storage.objects
  for delete
  using (bucket_id = 'portfolio-media' and public.is_portfolio_admin());
