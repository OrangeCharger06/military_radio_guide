-- Radio guides: readable by logged-in users only. Rows are added in the
-- Supabase dashboard, never in this repository.
create table public.radio_guides (
  id bigint generated always as identity primary key,
  radio_name text not null,
  overview text,
  problem text,
  cause text,
  fix text,
  source text
);
alter table public.radio_guides enable row level security;

revoke all on table public.radio_guides from public, anon, authenticated;
grant select on table public.radio_guides to authenticated;

create policy "Logged-in users can read radio guides"
on public.radio_guides
for select
to authenticated
using (true);

-- Login tracking
create table public.login_events (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  email text,
  logged_in_at timestamptz not null default now()
);
alter table public.login_events enable row level security;

create function public.record_login() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.login_events (user_id, email, logged_in_at)
  values (new.id, new.email, new.last_sign_in_at);
  return new;
end; $$;

create trigger on_user_login
after update of last_sign_in_at on auth.users
for each row
when (new.last_sign_in_at is distinct from old.last_sign_in_at)
execute function public.record_login();

-- No website access to the login log: no grants, and no RLS policies.
revoke all on table public.login_events from public, anon, authenticated;
revoke all on function public.record_login() from public, anon, authenticated;
