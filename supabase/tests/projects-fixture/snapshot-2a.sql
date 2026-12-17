update public.projects set project_type='personal', development_status='completed',
  working_name='Reading Room catalogue', industry='Library', target_date='2026-11-30'
where id='20000000-0000-4000-8000-000000000002';

create table fixture.projects_2a_snapshot as
select (select jsonb_agg(to_jsonb(p) order by id) from public.projects p) as projects,
  (select jsonb_agg(to_jsonb(t) order by id) from public.tasks t) as tasks,
  (select jsonb_agg(to_jsonb(n) order by id) from public.notes n) as notes,
  (select jsonb_agg(to_jsonb(r) order by id) from public.recordings r) as recordings,
  (select jsonb_agg(to_jsonb(t) order by id) from public.transcripts t) as transcripts;
