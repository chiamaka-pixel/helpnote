begin;

set local role authenticated;
set local request.jwt.claims = '{"sub":"53626148-a782-423b-bc99-94834e315125","app_metadata":{"helpnote_owner":true}}';

insert into public.personal_habits (id, title, starts_on, weekdays)
values ('af330000-0000-4000-8000-000000000001', 'Local fixture habit', current_date - 3, array[1,2,3,4,5,6,7]::smallint[]);
insert into public.personal_habit_days (habit_id, day, outcome)
values ('af330000-0000-4000-8000-000000000001', current_date - 1, 'done');
insert into public.personal_habit_days (habit_id, day, outcome)
values ('af330000-0000-4000-8000-000000000001', current_date - 1, 'skipped')
on conflict (user_id, habit_id, day) do update set outcome = excluded.outcome;

insert into public.personal_goals (id, title, task_id)
values ('af330000-0000-4000-8000-000000000002', 'Local fixture goal', '40000000-0000-4000-8000-000000000001');

do $$
begin
  if (select count(*) from public.personal_habit_days where outcome = 'skipped') <> 1 then
    raise exception 'Repeated mark should replace the outcome on that date.';
  end if;
  begin
    insert into public.personal_habit_days (habit_id, day, outcome)
    values ('af330000-0000-4000-8000-000000000001', current_date + 2, 'done');
    raise exception 'Future mark was accepted.';
  exception when check_violation then null;
  end;
  begin
    update public.personal_habits set weekdays = array[1]::smallint[] where id='af330000-0000-4000-8000-000000000001';
    raise exception 'Schedule change modified recorded history.';
  exception when check_violation then null;
  end;
end $$;

set local request.jwt.claims = '{"sub":"c2210000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":true}}';
do $$
begin
  if exists(select from public.personal_habits) or exists(select from public.personal_habit_days)
    or exists(select from public.personal_goals) then
    raise exception 'Cross-owner habit or goal read succeeded.';
  end if;
end $$;

rollback;
