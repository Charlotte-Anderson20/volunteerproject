-- VolunteerProof schema
-- Run in the Supabase SQL editor. Never put service_role keys in the browser.
create extension if not exists pgcrypto;

create type public.app_role as enum ('volunteer', 'reviewer', 'admin');
create type public.contribution_status as enum ('pending', 'approved', 'needs_changes', 'revoked');

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role public.app_role not null default 'volunteer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contributions (
  id uuid primary key default gen_random_uuid(),
  volunteer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 4 and 120),
  organization text not null check (char_length(organization) between 2 and 160),
  category text not null default 'Community',
  date date not null,
  hours numeric(7,2) not null check (hours > 0 and hours <= 1000),
  description text not null check (char_length(description) between 12 and 1200),
  evidence text,
  consent boolean not null default false,
  status public.contribution_status not null default 'pending',
  reviewer_id uuid references public.profiles(id),
  reviewer_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.verification_links (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default encode(gen_random_bytes(24), 'hex'),
  contribution_id uuid not null references public.contributions(id) on delete cascade,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  expires_at timestamptz
);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  contribution_id uuid references public.contributions(id) on delete set null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists contributions_volunteer_idx on public.contributions(volunteer_id, created_at desc);
create index if not exists contributions_status_idx on public.contributions(status, created_at desc);
create index if not exists verification_links_token_idx on public.verification_links(token);

-- Create a profile automatically for every new auth user. Role is always volunteer at signup.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, full_name, role)
  values(new.id, coalesce(new.raw_user_meta_data->>'full_name',''), 'volunteer')
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.current_app_role()
returns public.app_role language sql stable security definer set search_path=public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.write_audit_event()
returns trigger language plpgsql security definer set search_path=public as $$
declare actor uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    insert into public.audit_events(actor_id, contribution_id, action, details)
    values(actor, new.id, 'contribution_created', jsonb_build_object('status',new.status));
    return new;
  elsif tg_op = 'UPDATE' then
    if old.status is distinct from new.status then
      insert into public.audit_events(actor_id, contribution_id, action, details)
      values(actor, new.id, 'status_changed', jsonb_build_object('from',old.status,'to',new.status));
    else
      insert into public.audit_events(actor_id, contribution_id, action, details)
      values(actor, new.id, 'contribution_updated', '{}'::jsonb);
    end if;
    return new;
  end if;
  return null;
end; $$;

drop trigger if exists contribution_audit_trigger on public.contributions;
create trigger contribution_audit_trigger after insert or update on public.contributions
for each row execute procedure public.write_audit_event();

alter table public.profiles enable row level security;
alter table public.contributions enable row level security;
alter table public.verification_links enable row level security;
alter table public.audit_events enable row level security;

-- Profiles: a user can read/update their own profile; reviewers/admins can read profiles.
create policy "profile self read" on public.profiles for select to authenticated
using (id = auth.uid() or public.current_app_role() in ('reviewer','admin'));
create policy "profile self update" on public.profiles for update to authenticated
using (id = auth.uid()) with check (id = auth.uid() and role = (select p.role from public.profiles p where p.id = auth.uid()));
-- Do not allow self-promotion. Assign reviewer/admin roles from the Supabase dashboard by an administrator.

create policy "volunteers read own and reviewers read all" on public.contributions for select to authenticated
using (volunteer_id = auth.uid() or public.current_app_role() in ('reviewer','admin'));
create policy "volunteers insert own pending with consent" on public.contributions for insert to authenticated
with check (volunteer_id = auth.uid() and status = 'pending' and consent = true);
create policy "volunteers update own pending or needs changes" on public.contributions for update to authenticated
using (volunteer_id = auth.uid() and status in ('pending','needs_changes'))
with check (volunteer_id = auth.uid() and status in ('pending','needs_changes'));
create policy "reviewers approve contributions" on public.contributions for update to authenticated
using (public.current_app_role() in ('reviewer','admin'))
with check (public.current_app_role() in ('reviewer','admin'));

create policy "link owner reads links" on public.verification_links for select to authenticated
using (exists(select 1 from public.contributions c where c.id=contribution_id and (c.volunteer_id=auth.uid() or public.current_app_role() in ('reviewer','admin'))));
create policy "owner creates approved consented links" on public.verification_links for insert to authenticated
with check (created_by=auth.uid() and exists(select 1 from public.contributions c where c.id=contribution_id and c.volunteer_id=auth.uid() and c.status='approved' and c.consent=true));
create policy "owner or reviewer revokes links" on public.verification_links for update to authenticated
using (created_by=auth.uid() or public.current_app_role() in ('reviewer','admin'))
with check (created_by=auth.uid() or public.current_app_role() in ('reviewer','admin'));

create policy "users read relevant audit" on public.audit_events for select to authenticated
using (actor_id=auth.uid() or exists(select 1 from public.contributions c where c.id=contribution_id and (c.volunteer_id=auth.uid() or public.current_app_role() in ('reviewer','admin'))));

-- Public page returns a strict allow-list. No email, evidence, reviewer notes, IDs or private metadata.
create or replace function public.get_public_verification(share_token text)
returns table (
  title text, organization text, category text, date date, hours numeric,
  status public.contribution_status, description text, verified_at timestamptz
)
language sql stable security definer set search_path=public as $$
  select c.title, c.organization, c.category, c.date, c.hours, c.status,
         c.description, c.reviewed_at
  from public.verification_links vl
  join public.contributions c on c.id=vl.contribution_id
  where vl.token=share_token
    and vl.revoked_at is null
    and (vl.expires_at is null or vl.expires_at > now())
    and c.status='approved'
    and c.consent=true
  limit 1
$$;
revoke all on function public.get_public_verification(text) from public;
grant execute on function public.get_public_verification(text) to anon, authenticated;

-- Important: create a reviewer/admin role only from the trusted Supabase SQL editor.
-- Example:
-- update public.profiles set role='reviewer' where id='AUTH_USER_UUID';
