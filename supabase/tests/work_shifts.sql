begin;
insert into auth.users (id) values ('53626148-a782-423b-bc99-94834e315126');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"53626148-a782-423b-bc99-94834e315125","app_metadata":{"helpnote_owner":true}}', true);

do $$
declare shift uuid;
begin
  insert into public.work_shifts (title,time_zone,starts_at,ends_at)
    values ('Night shift','Africa/Lagos','2026-12-16T20:00Z','2026-12-17T05:00Z') returning id into shift;
  if not exists(select from public.work_shifts where id=shift and starts_on='2026-12-16' and ends_on='2026-12-17') then
    raise exception 'Overnight shift did not span both source dates';
  end if;
  update public.work_shifts set ends_at='2026-12-16T23:00Z' where id=shift;
  if not exists(select from public.work_shifts where id=shift and ends_on='2026-12-16') then
    raise exception 'Shift ending at local midnight occupies the next day';
  end if;
  begin
    update public.work_shifts set ends_at=starts_at where id=shift;
    raise exception 'Accepted zero shift duration';
  exception when check_violation then null;
  end;
  begin
    update public.work_shifts set ends_at=starts_at+interval '49 hours' where id=shift;
    raise exception 'Accepted shift beyond 48 hours';
  exception when check_violation then null;
  end;
end $$;

select set_config('request.jwt.claims', '{"sub":"53626148-a782-423b-bc99-94834e315126","app_metadata":{"helpnote_owner":true}}', true);
do $$
begin
  if exists(select from public.work_shifts) then raise exception 'Cross-owner shift read'; end if;
  update public.work_shifts set title='Changed by a different owner';
  if found then raise exception 'Cross-owner update'; end if;
  delete from public.work_shifts;
  if found then raise exception 'Cross-owner delete'; end if;
end $$;

select set_config('request.jwt.claims', '{"sub":"53626148-a782-423b-bc99-94834e315125","app_metadata":{"helpnote_owner":true}}', true);
do $$ begin
  delete from public.work_shifts where title='Night shift';
  if not found or exists(select from public.work_shifts) then raise exception 'Owner delete failed'; end if;
end $$;

set local role anon;
do $$ begin
  begin
    perform 1 from public.work_shifts;
    raise exception 'Anonymous shift read succeeded';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
