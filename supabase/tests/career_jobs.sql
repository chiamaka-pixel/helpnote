begin;

insert into auth.users(id) values
  ('cb000000-0000-4000-8000-000000000001'),
  ('cb000000-0000-4000-8000-000000000002');

set local role authenticated;

select set_config(
  'request.jwt.claims',
  '{"sub":"cb000000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":true}}',
  true
);

insert into public.organizations(id,name)
values (
  'cb010000-0000-4000-8000-000000000001',
  'Fixture employer'
);

insert into public.job_categories(id,name)
values (
  'cb020000-0000-4000-8000-000000000001',
  'Software Development'
);

insert into public.job_opportunities(
  id,organization_id,category_id,title,
  salary_min,salary_max
) values (
  'cb030000-0000-4000-8000-000000000001',
  'cb010000-0000-4000-8000-000000000001',
  'cb020000-0000-4000-8000-000000000001',
  'Junior Software Developer',
  100000,200000
);

insert into public.job_applications(
  id,opportunity_id,title,status
) values (
  'cb040000-0000-4000-8000-000000000001',
  'cb030000-0000-4000-8000-000000000001',
  'Junior Software Developer',
  'preparing'
);

update public.job_applications
set status='applied'
where id='cb040000-0000-4000-8000-000000000001';

update public.job_applications
set notes='Updated preparation notes'
where id='cb040000-0000-4000-8000-000000000001';

insert into public.job_outreach(
  application_id,subject,channel,occurred_on
) values (
  'cb040000-0000-4000-8000-000000000001',
  'Application follow-up',
  'LinkedIn',
  current_date
);

insert into public.job_interviews(
  application_id,title,kind,scheduled_at
) values (
  'cb040000-0000-4000-8000-000000000001',
  'Technical interview',
  'interview',
  now() + interval '2 days'
);

do $$
begin
  if (select count(*) from public.job_application_history) <> 2 then
    raise exception 'Application status history failed';
  end if;

  if not exists (
    select from public.job_application_history
    where previous_status='preparing'
      and new_status='applied'
  ) then
    raise exception 'Status transition was not recorded';
  end if;

  if not exists (
    select from public.job_opportunities
    where search_document @@ to_tsquery('simple','developer')
  ) then
    raise exception 'Opportunity search failed';
  end if;

  begin
    update public.job_applications set status='invalid';
    raise exception 'Invalid status accepted';
  exception when check_violation then null;
  end;

  begin
    update public.job_opportunities
    set salary_min=300000,salary_max=100000;
    raise exception 'Invalid salary range accepted';
  exception when check_violation then null;
  end;

  begin
    delete from public.job_application_history;
    raise exception 'History deletion allowed';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.job_application_history(
      application_id,new_status
    ) values (
      'cb040000-0000-4000-8000-000000000001',
      'accepted'
    );
    raise exception 'Fabricated history accepted';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.job_application_history
    set new_status='accepted';
    raise exception 'History modification allowed';
  exception when insufficient_privilege then null;
  end;

  update public.job_applications set archived_at=now();

  if (select count(*) from public.job_outreach) <> 1
    or (select count(*) from public.job_interviews) <> 1
    or (select count(*) from public.job_application_history) <> 2
  then
    raise exception 'Archive damaged related records';
  end if;

  update public.job_applications set archived_at=null;

  if exists (
    select from public.job_applications
    where archived_at is not null
  ) then
    raise exception 'Restore failed';
  end if;
end $$;

select set_config(
  'request.jwt.claims',
  '{"sub":"cb000000-0000-4000-8000-000000000002","app_metadata":{"helpnote_owner":true}}',
  true
);

do $$
begin
  if exists(select from public.job_categories)
    or exists(select from public.job_opportunities)
    or exists(select from public.job_applications)
    or exists(select from public.job_application_history)
    or exists(select from public.job_outreach)
    or exists(select from public.job_interviews)
  then
    raise exception 'Cross-owner data exposure';
  end if;

  update public.job_applications set status='accepted';

  if found then
    raise exception 'Cross-owner update allowed';
  end if;

  begin
    insert into public.job_applications(
      opportunity_id,title
    ) values (
      'cb030000-0000-4000-8000-000000000001',
      'Invalid cross-owner application'
    );
    raise exception 'Cross-owner relationship accepted';
  exception when foreign_key_violation
    or insufficient_privilege then null;
  end;
end $$;

select set_config(
  'request.jwt.claims',
  '{"sub":"cb000000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":false}}',
  true
);

do $$
begin
  if exists(select from public.job_categories)
    or exists(select from public.job_opportunities)
    or exists(select from public.job_applications)
    or exists(select from public.job_application_history)
    or exists(select from public.job_outreach)
    or exists(select from public.job_interviews)
  then
    raise exception 'Non-owner account accessed career data';
  end if;
end $$;

set local role anon;

do $$
begin
  begin
    perform id from public.job_applications;
    raise exception 'Anonymous access allowed';
  exception when insufficient_privilege then null;
  end;
end $$;

rollback;