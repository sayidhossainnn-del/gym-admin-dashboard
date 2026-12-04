-- Additive owner-editable gym contact and hours settings. Not applied automatically.
create table if not exists public.gym_settings (
  setting_key text primary key check (setting_key = 'primary'),
  owner_phone text not null default '+91 93805 38621',
  whatsapp_number text not null default '+91 93805 38621',
  weekday_hours text not null default '6:00-10:00 AM and 3:00-10:00 PM',
  sunday_hours text not null default 'Closed',
  started_year integer not null default 2020,
  updated_at timestamptz not null default now()
);

alter table public.gym_settings enable row level security;
grant select, insert, update on public.gym_settings to authenticated;
create policy "Admins manage gym settings" on public.gym_settings
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

insert into public.gym_settings (setting_key)
values ('primary')
on conflict (setting_key) do nothing;
