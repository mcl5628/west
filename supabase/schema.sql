-- West Consultants site: database, photo storage and who may edit.
-- Run this once: Supabase dashboard > SQL Editor > New query > paste > Run.
--
-- BEFORE YOU RUN IT: use find and replace to change michealkyomuhendo2@gmail.com to the email
-- of the one account that is allowed to edit the site (it appears 6 times below).

-- 1. One row holds everything the website shows (projects, before/after pairs, contact details).
create table if not exists public.site_content (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.site_content enable row level security;

-- Everyone (the public website) can read it.
drop policy if exists "Anyone can read site content" on public.site_content;
create policy "Anyone can read site content"
  on public.site_content for select
  to anon, authenticated
  using (true);

-- Only the owner can write it.
drop policy if exists "Owner can add site content" on public.site_content;
create policy "Owner can add site content"
  on public.site_content for insert
  to authenticated
  with check (lower(auth.jwt() ->> 'email') = lower('michealkyomuhendo2@gmail.com'));

drop policy if exists "Owner can change site content" on public.site_content;
create policy "Owner can change site content"
  on public.site_content for update
  to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('michealkyomuhendo2@gmail.com'))
  with check (lower(auth.jwt() ->> 'email') = lower('michealkyomuhendo2@gmail.com'));

-- The empty starting row. An empty row means "show the content written in config.js".
insert into public.site_content (id, data) values (1, '{}'::jsonb)
  on conflict (id) do nothing;

-- 2. A public bucket for project photos. Anyone can view; only the owner can add, replace or delete.
insert into storage.buckets (id, name, public)
  values ('site-images', 'site-images', true)
  on conflict (id) do nothing;

drop policy if exists "Anyone can view site images" on storage.objects;
create policy "Anyone can view site images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'site-images');

drop policy if exists "Owner can add site images" on storage.objects;
create policy "Owner can add site images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'site-images' and lower(auth.jwt() ->> 'email') = lower('michealkyomuhendo2@gmail.com'));

drop policy if exists "Owner can change site images" on storage.objects;
create policy "Owner can change site images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'site-images' and lower(auth.jwt() ->> 'email') = lower('michealkyomuhendo2@gmail.com'));

drop policy if exists "Owner can delete site images" on storage.objects;
create policy "Owner can delete site images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'site-images' and lower(auth.jwt() ->> 'email') = lower('michealkyomuhendo2@gmail.com'));