-- Additive only. The previous site can run with these tables left in place.
create table public.hgc_calls (
 id uuid primary key default gen_random_uuid(),
 title text not null check (length(trim(title)) between 1 and 160),
 company text not null, role_name text not null, department text not null,
 location text not null, compensation text not null, description text not null,
 experience text not null default '', production text not null default '',
 deadline date not null, featured boolean not null default false,
 artwork text check (length(artwork)<240000 and artwork like 'data:image/webp;base64,%'),
 is_open boolean not null default true, created_at timestamptz not null default now()
);
create table public.hgc_submissions (
 call_id uuid references public.hgc_calls not null,
 applicant_id uuid references public.casting_applications on delete cascade not null,
 stage text not null default 'Submitted' check(stage in ('Submitted','Shortlisted','Invited','Not selected','Selected')),
 message text not null default '',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 primary key(call_id,applicant_id)
);
create index hgc_by_applicant on public.hgc_submissions(applicant_id,updated_at desc);
create table public.hgc_profile_views (
 id uuid primary key default gen_random_uuid(),
 applicant_id uuid not null references public.casting_applications on delete cascade,
 viewed_at timestamptz not null default now()
);
create index hgc_recent_views on public.hgc_profile_views(applicant_id,viewed_at desc);
alter table public.hgc_calls enable row level security;
alter table public.hgc_submissions enable row level security;
alter table public.hgc_profile_views enable row level security;
revoke all on public.hgc_calls,public.hgc_submissions,public.hgc_profile_views from public,anon,authenticated;
grant select,insert,update on public.hgc_calls to authenticated;
grant select,insert(call_id,applicant_id),update(stage,message,updated_at) on public.hgc_submissions to authenticated;
grant select,insert(applicant_id) on public.hgc_profile_views to authenticated;
create policy manage_calls on public.hgc_calls for all to authenticated using(public.hgc_is_admin()) with check(public.hgc_is_admin());
create policy browse_calls on public.hgc_calls for select to authenticated using(
 exists(select from public.casting_applications a where a.user_id=(select auth.uid()) and a.status='approved')
);
create policy own_submissions on public.hgc_submissions for select to authenticated using(
 public.hgc_is_admin() or exists(select from public.casting_applications a where a.id=applicant_id and a.user_id=(select auth.uid()) and a.status='approved')
);
create policy submit_to_call on public.hgc_submissions for insert to authenticated with check(
 exists(select from public.casting_applications a join public.hgc_calls c on c.id=call_id
 where a.id=applicant_id and a.user_id=(select auth.uid()) and a.status='approved'
 and c.is_open and c.deadline >= (now() at time zone 'utc')::date
 and (c.department='All' or c.department=a.department))
);
create policy manage_submissions on public.hgc_submissions for update to authenticated using(public.hgc_is_admin()) with check(public.hgc_is_admin());
create policy log_profile_view on public.hgc_profile_views for insert to authenticated with check(public.hgc_is_admin());
create policy own_profile_views on public.hgc_profile_views for select to authenticated using(
 exists(select from public.casting_applications a where a.id=applicant_id and a.user_id=(select auth.uid()) and a.status='approved')
);
create function public.hgc_my_auditions()
returns table(audition_date date,audition_time time,audition_type text,location_instructions text,status text,created_at timestamptz)
language sql stable security definer set search_path='' as $$
 select d.audition_date,d.audition_time,d.audition_type,d.location_instructions,d.status,d.created_at
 from public.auditions d join public.casting_applications a on a.id=d.application_id
 where a.user_id=auth.uid() and a.status='approved' order by d.audition_date desc;
$$;
revoke all on function public.hgc_my_auditions() from public,anon;
grant execute on function public.hgc_my_auditions() to authenticated;
