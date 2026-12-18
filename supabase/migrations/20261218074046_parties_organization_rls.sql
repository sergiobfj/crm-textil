-- Requires the FIO profiles and organizations baseline. Fail on schema drift.
create table public.parties (
    id uuid primary key default gen_random_uuid(),
    organization_id uuid not null references public.organizations(id) on delete restrict,
    name text not null check (name ~ '[^[:space:]]'),
    phone text null,
    city text null,
    document text null check (document ~ '^([0-9]{11}|[A-Z0-9]{12}[0-9]{2})$'),
    credit_limit numeric not null default 0
        check (credit_limit >= 0 and credit_limit < 1000000000000
               and credit_limit = round(credit_limit, 2)),
    notes text null,
    is_customer boolean not null default false,
    is_supplier boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    check (is_customer or is_supplier),
    unique (organization_id, document)
);
create index parties_org_name_idx on public.parties (organization_id, name, id);

create function public.parties_touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
    new.updated_at := statement_timestamp();
    return new;
end;
$$;
create trigger parties_updated_at before update on public.parties
for each row execute function public.parties_touch_updated_at();

-- Membership is provisioned by the existing server registration flow.
alter table public.profiles enable row level security;
revoke insert, update, delete, truncate on public.profiles from public, anon, authenticated;
revoke insert (id, organization_id, role), update (id, organization_id, role)
    on public.profiles from public, anon, authenticated;
grant select (id, organization_id, role) on public.profiles to authenticated;
create policy parties_profile_self on public.profiles for select to authenticated
    using (id = (select auth.uid()));
create policy parties_profile_self_only on public.profiles as restrictive for select to authenticated
    using (id = (select auth.uid()));

alter table public.parties enable row level security;
revoke all on public.parties from public, anon, authenticated;
-- /health/database uses HEAD select=id with limit zero. No anon row policy.
grant select (id) on public.parties to anon;
grant select, delete on public.parties to authenticated;
grant insert (organization_id, name, phone, city, document, credit_limit, notes, is_customer, is_supplier),
      update (name, phone, city, document, credit_limit, notes, is_customer, is_supplier)
    on public.parties to authenticated;

create policy parties_owner on public.parties for all to authenticated
    using (organization_id in (
        select organization_id from public.profiles
        where id = (select auth.uid()) and role = 'owner'
    ))
    with check (organization_id in (
        select organization_id from public.profiles
        where id = (select auth.uid()) and role = 'owner'
    ));
