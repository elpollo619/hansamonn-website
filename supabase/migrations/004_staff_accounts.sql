-- 004_staff_accounts.sql
--
-- The admin panel signs in with Supabase accounts (src/data/staffAuth.js) instead of a
-- password written in the website's code. This script lets only those accounts read the
-- requests and change content; the public key the website carries keeps only what visitors
-- need: send the forms and read published content. Replaces parts A to C of 003.
--
-- The website with the new admin login is published: run this script now. Step 4 (roles) can
-- be run again later, once the office accounts exist (Authentication > Users > Add user).
-- It can be run again safely.

-- 1. Who counts as office staff: an account whose app_metadata.role is admin or staff.
--    (app_metadata can only be set here or with the secret key, never by the account itself.)
create or replace function public.is_staff() returns boolean
language sql stable
set search_path = ''
as $$ select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in ('admin', 'staff') $$;

-- 2. Staff may read and change everything the admin panel shows
do $$
declare t text;
begin
  foreach t in array array['kontakt_anfragen', 'termine', 'casa_reto_anfragen', 'mietanfragen',
    'blog_posts', 'testimonials', 'faqs', 'property_documents', 'activity_log',
    'newsletter_subscribers', 'property_views']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists "staff all" on public.%I', t);
      execute format('create policy "staff all" on public.%I for all to authenticated using (public.is_staff()) with check (public.is_staff())', t);
    end if;
  end loop;
end $$;

-- Files: team photos and property documents stay in the public bucket "bewerber-dokumente"
drop policy if exists "staff all bewerber-dokumente" on storage.objects;
create policy "staff all bewerber-dokumente" on storage.objects for all to authenticated
  using (bucket_id = 'bewerber-dokumente' and public.is_staff())
  with check (bucket_id = 'bewerber-dokumente' and public.is_staff());

-- Application documents (ID copies, salary slips) go to the private bucket "bewerbungen":
-- visitors can only upload, the office opens them with links that expire after 5 minutes
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bewerbungen', 'bewerbungen', false, 15728640,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/gif', 'image/heic', 'image/heif', 'image/webp'])
on conflict (id) do update set public = false;
drop policy if exists "Visitors upload applications" on storage.objects;
create policy "Visitors upload applications" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'bewerbungen');
drop policy if exists "staff all bewerbungen" on storage.objects;
create policy "staff all bewerbungen" on storage.objects for all to authenticated
  using (bucket_id = 'bewerbungen' and public.is_staff())
  with check (bucket_id = 'bewerbungen' and public.is_staff());

-- 3. Everyone else: no reading or changing of personal data (whatever the old rules were called)
do $$
declare p record;
begin
  for p in
    select tablename, policyname from pg_policies
    where schemaname = 'public'
      and policyname <> 'staff all'
      and (
        -- requests and sign-ups: visitors may only add new ones
        (tablename in ('kontakt_anfragen', 'termine', 'casa_reto_anfragen', 'mietanfragen', 'newsletter_subscribers')
          and cmd in ('SELECT', 'UPDATE', 'DELETE', 'ALL'))
        -- published content: visitors may only read it
        or (tablename in ('blog_posts', 'testimonials', 'faqs', 'property_documents')
          and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL'))
        -- the admin panel's activity log: staff only
        or tablename = 'activity_log'
      )
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- Forms keep working: visitors may add requests (re-created here in case they are missing)
do $$
declare t text;
begin
  foreach t in array array['kontakt_anfragen', 'termine', 'casa_reto_anfragen', 'mietanfragen', 'newsletter_subscribers']
  loop
    if to_regclass('public.' || t) is not null and not exists (
      select 1 from pg_policies where schemaname = 'public' and tablename = t and cmd = 'INSERT'
    ) then
      execute format('create policy "Visitors insert" on public.%I for insert with check (true)', t);
    end if;
  end loop;
end $$;

-- 4. The office accounts and their role. Replace the example addresses, keep the quotes.
--    admin = can also delete; staff = can read and edit.
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
where email in ('ERSETZEN@reto-amonn.ch');

-- Check: the accounts with a role (they sign in again after a change)
select email, raw_app_meta_data ->> 'role' as role from auth.users order by email;
