create function public.hgc_edit_own_details(changes jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  applicant uuid := auth.uid();
  current_row public.casting_applications;
  edited public.casting_applications;
  field text;
  value_text text;
begin
  if applicant is null or changes is null or jsonb_typeof(changes) <> 'object' or changes = '{}'::jsonb then
    raise exception 'Sign in and provide profile changes';
  end if;
  select * into strict current_row from public.casting_applications
    where user_id = applicant and status = 'approved' for update;
  for field, value_text in select * from jsonb_each_text(changes) loop
    if field not in ('first_name','last_name','phone','city','country','date_of_birth','gender','company',
      'production','department','job_title','experience','travel','portfolio_url')
      or (current_row.profile_verified and field in ('first_name','last_name','date_of_birth')) then
      raise exception 'Protected field';
    end if;
    if jsonb_typeof(changes->field) <> 'string'
      or (field not in ('gender','company','travel','portfolio_url') and btrim(value_text) = '')
      or length(value_text) > (case when field='portfolio_url' then 2048 else 160 end)
      or value_text ~ '[[:cntrl:]]' then
      raise exception 'Invalid profile detail';
    end if;
    if field='portfolio_url' and value_text <> '' and value_text !~* '^https?://[^[:space:]]+$' then
      raise exception 'Invalid portfolio link';
    end if;
  end loop;
  edited := jsonb_populate_record(current_row, changes);
  if changes ? 'date_of_birth' and (not isfinite(edited.date_of_birth) or edited.date_of_birth > current_date) then
    raise exception 'Invalid date of birth';
  end if;
  update public.casting_applications set
    first_name=edited.first_name, last_name=edited.last_name, phone=edited.phone,
    city=edited.city, country=edited.country, date_of_birth=edited.date_of_birth,
    gender=edited.gender, company=edited.company, production=edited.production,
    department=edited.department, job_title=edited.job_title, experience=edited.experience,
    travel=edited.travel, portfolio_url=edited.portfolio_url
    where id=current_row.id and user_id=applicant and status='approved'
    returning * into strict edited;
  return to_jsonb(edited);
end;
$$;
revoke all on function public.hgc_edit_own_details(jsonb) from public, anon;
grant execute on function public.hgc_edit_own_details(jsonb) to authenticated;
