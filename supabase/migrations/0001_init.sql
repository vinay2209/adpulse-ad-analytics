-- AdPulse schema: multi-tenant ad click & lead analytics
-- Run this once against your Supabase project (SQL Editor or `supabase db push`).

create extension if not exists pgcrypto;

-- ---------- Tables ----------

create table if not exists orgs (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'My Organization',
  created_at timestamptz not null default now()
);

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  org_id uuid not null references orgs(id) on delete cascade,
  full_name text,
  role text not null default 'owner',
  created_at timestamptz not null default now()
);

create table if not exists campaigns (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  name text not null,
  platform text not null default 'other' check (platform in ('google','meta','tiktok','linkedin','other')),
  status text not null default 'active' check (status in ('active','paused','ended')),
  budget numeric,
  start_date date,
  end_date date,
  created_at timestamptz not null default now()
);

create table if not exists ads (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  campaign_id uuid not null references campaigns(id) on delete cascade,
  name text not null,
  creative_type text not null default 'image' check (creative_type in ('image','video','text','carousel')),
  headline text,
  image_url text,
  target_url text not null,
  status text not null default 'active' check (status in ('active','paused','ended')),
  created_at timestamptz not null default now()
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  ad_id uuid not null references ads(id) on delete cascade,
  campaign_id uuid not null references campaigns(id) on delete cascade,
  event_type text not null check (event_type in ('impression','click')),
  session_id text not null,
  device text,
  country text,
  occurred_at timestamptz not null default now()
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  ad_id uuid not null references ads(id) on delete cascade,
  campaign_id uuid not null references campaigns(id) on delete cascade,
  session_id text,
  name text,
  email text,
  phone text,
  value numeric,
  status text not null default 'new' check (status in ('new','qualified','converted','lost')),
  created_at timestamptz not null default now()
);

-- ---------- Indexes ----------

create index if not exists idx_campaigns_org on campaigns(org_id);
create index if not exists idx_ads_org on ads(org_id);
create index if not exists idx_ads_campaign on ads(campaign_id);
create index if not exists idx_events_org_time on events(org_id, occurred_at desc);
create index if not exists idx_events_ad_time on events(ad_id, occurred_at desc);
create index if not exists idx_events_campaign_time on events(campaign_id, occurred_at desc);
create index if not exists idx_events_session on events(session_id);
create index if not exists idx_leads_org_time on leads(org_id, created_at desc);
create index if not exists idx_leads_ad on leads(ad_id);
create index if not exists idx_leads_campaign on leads(campaign_id);

-- ---------- New user -> org + profile ----------

create or replace function public.handle_new_user()
returns trigger as $$
declare
  new_org_id uuid;
begin
  insert into public.orgs (name)
  values (coalesce(new.raw_user_meta_data->>'org_name', 'My Organization'))
  returning id into new_org_id;

  insert into public.profiles (id, org_id, full_name, role)
  values (new.id, new_org_id, new.raw_user_meta_data->>'full_name', 'owner');

  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------- RLS ----------

alter table orgs enable row level security;
alter table profiles enable row level security;
alter table campaigns enable row level security;
alter table ads enable row level security;
alter table events enable row level security;
alter table leads enable row level security;

create policy "view own profile" on profiles
  for select using (id = auth.uid());

create policy "update own profile" on profiles
  for update using (id = auth.uid());

create policy "view own org" on orgs
  for select using (id in (select org_id from profiles where id = auth.uid()));

create policy "update own org" on orgs
  for update using (id in (select org_id from profiles where id = auth.uid()))
  with check (id in (select org_id from profiles where id = auth.uid()));

create policy "manage own campaigns" on campaigns
  for all using (org_id in (select org_id from profiles where id = auth.uid()))
  with check (org_id in (select org_id from profiles where id = auth.uid()));

create policy "manage own ads" on ads
  for all using (org_id in (select org_id from profiles where id = auth.uid()))
  with check (org_id in (select org_id from profiles where id = auth.uid()));

create policy "view own events" on events
  for select using (org_id in (select org_id from profiles where id = auth.uid()));

create policy "manage own leads" on leads
  for all using (org_id in (select org_id from profiles where id = auth.uid()))
  with check (org_id in (select org_id from profiles where id = auth.uid()));

-- Note: /r/[adId] click tracking and lead capture API routes write via the
-- Supabase service-role key (server-only), which bypasses RLS by design so
-- anonymous visitors can be tracked without an authenticated session.

-- ---------- Aggregation RPCs ----------
-- Declared without SECURITY DEFINER so they run as the calling (authenticated)
-- role and respect the RLS policies above.

create or replace function public.get_overview_stats(p_start date, p_end date)
returns table (
  impressions bigint,
  clicks bigint,
  leads bigint,
  converted_leads bigint,
  lead_value numeric
) language sql stable as $$
  select
    coalesce((select count(*) from events e where e.event_type = 'impression'
      and e.occurred_at::date between p_start and p_end), 0),
    coalesce((select count(*) from events e where e.event_type = 'click'
      and e.occurred_at::date between p_start and p_end), 0),
    coalesce((select count(*) from leads l where l.created_at::date between p_start and p_end), 0),
    coalesce((select count(*) from leads l where l.status = 'converted'
      and l.created_at::date between p_start and p_end), 0),
    coalesce((select sum(l.value) from leads l where l.status = 'converted'
      and l.created_at::date between p_start and p_end), 0);
$$;

create or replace function public.get_daily_series(p_start date, p_end date)
returns table (
  day date,
  impressions bigint,
  clicks bigint,
  leads bigint
) language sql stable as $$
  with days as (
    select generate_series(p_start, p_end, interval '1 day')::date as day
  ),
  ev as (
    select occurred_at::date as day,
      count(*) filter (where event_type = 'impression') as impressions,
      count(*) filter (where event_type = 'click') as clicks
    from events
    where occurred_at::date between p_start and p_end
    group by 1
  ),
  ld as (
    select created_at::date as day, count(*) as leads
    from leads
    where created_at::date between p_start and p_end
    group by 1
  )
  select d.day,
    coalesce(ev.impressions, 0),
    coalesce(ev.clicks, 0),
    coalesce(ld.leads, 0)
  from days d
  left join ev on ev.day = d.day
  left join ld on ld.day = d.day
  order by d.day;
$$;

create or replace function public.get_campaign_performance(p_start date, p_end date)
returns table (
  campaign_id uuid,
  name text,
  platform text,
  status text,
  impressions bigint,
  clicks bigint,
  leads bigint
) language sql stable as $$
  select c.id as campaign_id, c.name, c.platform, c.status,
    coalesce((select count(*) from events e where e.campaign_id = c.id and e.event_type = 'impression'
      and e.occurred_at::date between p_start and p_end), 0) as impressions,
    coalesce((select count(*) from events e where e.campaign_id = c.id and e.event_type = 'click'
      and e.occurred_at::date between p_start and p_end), 0) as clicks,
    coalesce((select count(*) from leads l where l.campaign_id = c.id
      and l.created_at::date between p_start and p_end), 0) as leads
  from campaigns c
  order by clicks desc nulls last;
$$;

create or replace function public.get_ad_performance(p_campaign_id uuid, p_start date, p_end date)
returns table (
  ad_id uuid,
  name text,
  creative_type text,
  status text,
  target_url text,
  impressions bigint,
  clicks bigint,
  leads bigint
) language sql stable as $$
  select a.id as ad_id, a.name, a.creative_type, a.status, a.target_url,
    coalesce((select count(*) from events e where e.ad_id = a.id and e.event_type = 'impression'
      and e.occurred_at::date between p_start and p_end), 0) as impressions,
    coalesce((select count(*) from events e where e.ad_id = a.id and e.event_type = 'click'
      and e.occurred_at::date between p_start and p_end), 0) as clicks,
    coalesce((select count(*) from leads l where l.ad_id = a.id
      and l.created_at::date between p_start and p_end), 0) as leads
  from ads a
  where a.campaign_id = p_campaign_id
  order by clicks desc nulls last;
$$;
