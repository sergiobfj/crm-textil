-- Disposable empty PostgreSQL only. Reproduce the documented FIO prerequisites.
begin;
create role anon nologin;
create role authenticated nologin;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$
    select current_setting('request.jwt.claim.sub', true)::uuid
$$;
grant usage on schema auth to authenticated;
create table public.organizations(id uuid primary key);
create table public.profiles(id uuid primary key, organization_id uuid references public.organizations, role text);
grant all on public.profiles to anon, authenticated;
insert into public.organizations values
    ('00000000-0000-0000-0000-000000000001'),
    ('00000000-0000-0000-0000-000000000002');
insert into public.profiles values
    ('00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000001','owner'),
    ('00000000-0000-0000-0000-000000000022','00000000-0000-0000-0000-000000000002','owner'),
    ('00000000-0000-0000-0000-000000000033','00000000-0000-0000-0000-000000000002','staff');
