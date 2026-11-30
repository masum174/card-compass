-- Run in the SQL Editor of your own Supabase project.
-- Auth is managed by Supabase; no passwords or payment credentials live here.
create table if not exists public.wallet_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  settings jsonb not null check (jsonb_typeof(settings) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.wallet_profiles enable row level security;
revoke all on public.wallet_profiles from anon;
grant select, insert, update, delete on public.wallet_profiles to authenticated;
create policy "Read own wallet" on public.wallet_profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy "Create own wallet" on public.wallet_profiles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own wallet" on public.wallet_profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own wallet" on public.wallet_profiles for delete to authenticated using ((select auth.uid()) = user_id);
