create schema hgc_view_privacy;
revoke all on schema hgc_view_privacy from public,anon,authenticated;
create table hgc_view_privacy.reviewers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reviewer_number bigint generated always as identity unique,
  public_name text check (length(public_name) between 1 and 70 and public_name !~ '[[:cntrl:]@]')
);
create table hgc_view_privacy.attribution (
  view_id uuid primary key references public.hgc_profile_views(id) on delete cascade,
  reviewer_id uuid not null references hgc_view_privacy.reviewers(user_id) on delete cascade
);
revoke all on all tables in schema hgc_view_privacy from public,anon,authenticated;

create function hgc_view_privacy.attribute_view() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is not null and public.hgc_is_admin() then
    insert into hgc_view_privacy.reviewers(user_id) values(auth.uid()) on conflict do nothing;
    insert into hgc_view_privacy.attribution(view_id,reviewer_id) values(new.id,auth.uid());
  end if;
  return new;
end $$;
create trigger hgc_attribute_view after insert on public.hgc_profile_views
for each row execute function hgc_view_privacy.attribute_view();

create function public.hgc_reviewer_name(new_name text default null) returns text
language plpgsql security definer set search_path='' as $$
begin
  if public.hgc_is_admin() is not true then raise exception 'Admin only'; end if;
  if new_name is not null then
    insert into hgc_view_privacy.reviewers(user_id,public_name)
    values(auth.uid(),nullif(btrim(new_name),''))
    on conflict(user_id) do update set public_name=excluded.public_name;
  end if;
  return (select public_name from hgc_view_privacy.reviewers where user_id=auth.uid());
end $$;

create function public.hgc_recent_profile_views(page_offset integer default 0)
returns jsonb language sql stable security definer set search_path='' as $$
  with mine as (
    select v.id,v.viewed_at,a.profile_verified
    from public.hgc_profile_views v join public.casting_applications a on a.id=v.applicant_id
    where a.user_id=auth.uid() and a.status='approved' and v.viewed_at>=now()-interval '30 days'
  ), page as (
    select * from mine order by viewed_at desc,id desc limit 10 offset greatest(0,page_offset)
  )
  select jsonb_build_object('count',(select count(*) from mine),'views',
    coalesce(jsonb_agg(jsonb_build_object('at',p.viewed_at,'name',
      case when p.profile_verified and r.reviewer_number is not null
        then coalesce(r.public_name,'Hollywood Global Casting · Reviewer '||r.reviewer_number)
      end) order by p.viewed_at desc,p.id desc),'[]'::jsonb))
  from page p left join hgc_view_privacy.attribution t on t.view_id=p.id
              left join hgc_view_privacy.reviewers r on r.user_id=t.reviewer_id
$$;
revoke all on function public.hgc_recent_profile_views(integer), public.hgc_reviewer_name(text) from public,anon;
grant execute on function public.hgc_recent_profile_views(integer), public.hgc_reviewer_name(text) to authenticated;
