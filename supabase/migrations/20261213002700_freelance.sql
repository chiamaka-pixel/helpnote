begin;

-- Client-specific workflow metadata. Contact and organization details stay in the directory.
create table public.freelance_clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check(char_length(btrim(title)) between 1 and 180),
  organization_id uuid, contact_id uuid, note_id uuid,
  status text not null default 'prospect' check(status in ('prospect','active','past','inactive')),
  source text not null default '' check(char_length(source)<=300),
  industry text not null default '' check(char_length(industry)<=140),
  services text not null default '' check(char_length(services)<=4000),
  notes text not null default '' check(char_length(notes)<=8000),
  archived_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(user_id,id),
  foreign key(user_id,organization_id) references public.organizations(user_id,id) on delete set null (organization_id),
  foreign key(user_id,contact_id) references public.professional_contacts(user_id,id) on delete set null (contact_id),
  foreign key(user_id,note_id) references public.notes(user_id,id) on delete set null (note_id)
);
create unique index freelance_client_org_identity on public.freelance_clients(user_id,organization_id) where organization_id is not null;
create unique index freelance_client_person_identity on public.freelance_clients(user_id,contact_id) where organization_id is null and contact_id is not null;

create table public.freelance_engagements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id uuid not null, project_id uuid, note_id uuid,
  title text not null check(char_length(btrim(title)) between 1 and 180),
  status text not null default 'enquiry' check(status in ('enquiry','discovery','proposal','negotiation','accepted','in_progress','delivered','completed','paused','declined','cancelled')),
  service_type text not null default 'custom_software' check(service_type in ('custom_software','website','ecommerce','automation','maintenance','consulting','software_sale','other')),
  received_on date, starts_on date, target_on date, delivered_on date,
  currency text not null default 'NGN' check(currency in ('NGN','USD','EUR','GBP')),
  estimate_minor bigint check(estimate_minor between 0 and 999999999999),
  brief text not null default '' check(char_length(brief)<=12000),
  scope text not null default '' check(char_length(scope)<=12000),
  exclusions text not null default '' check(char_length(exclusions)<=8000),
  acceptance_criteria text not null default '' check(char_length(acceptance_criteria)<=8000),
  handover text not null default '' check(char_length(handover)<=8000),
  support_terms text not null default '' check(char_length(support_terms)<=6000),
  next_steps text not null default '' check(char_length(next_steps)<=6000),
  archived_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(user_id,id), unique(user_id,client_id,id),
  foreign key(user_id,client_id) references public.freelance_clients(user_id,id) on delete restrict,
  foreign key(user_id,project_id) references public.projects(user_id,id) on delete set null (project_id),
  foreign key(user_id,note_id) references public.notes(user_id,id) on delete set null (note_id),
  check(starts_on is null or target_on is null or target_on>=starts_on),
  check(starts_on is null or delivered_on is null or delivered_on>=starts_on)
);

-- A quotation is a commercial document; it is never a payment or posted ledger entry.
create table public.freelance_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  engagement_id uuid not null,
  title text not null check(char_length(btrim(title)) between 1 and 180),
  kind text not null default 'proposal' check(kind in ('proposal','quotation','agreement')),
  status text not null default 'draft' check(status in ('draft','sent','accepted','declined','superseded')),
  reference_label text not null default '' check(char_length(reference_label)<=100),
  prepared_by text not null default '' check(char_length(prepared_by)<=180),
  recipient text not null check(char_length(btrim(recipient)) between 1 and 180),
  prepared_on date, valid_until date,
  currency text not null default 'NGN' check(currency in ('NGN','USD','EUR','GBP')),
  amount_minor bigint check(amount_minor between 0 and 999999999999),
  summary text not null default '' check(char_length(summary)<=12000),
  deliverables text not null default '' check(char_length(deliverables)<=12000),
  timeline text not null default '' check(char_length(timeline)<=6000),
  payment_terms text not null default '' check(char_length(payment_terms)<=6000),
  conditions text not null default '' check(char_length(conditions)<=10000),
  status_on date,
  status_evidence text not null default '' check(char_length(status_evidence)<=4000),
  archived_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(user_id,id),
  foreign key(user_id,engagement_id) references public.freelance_engagements(user_id,id) on delete restrict,
  check(prepared_on is null or valid_until is null or valid_until>=prepared_on),
  check(status='draft' or char_length(btrim(status_evidence))>0)
);

create table public.freelance_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id uuid not null, engagement_id uuid, task_id uuid, note_id uuid,
  title text not null check(char_length(btrim(title)) between 1 and 180),
  kind text not null default 'follow_up' check(kind in ('enquiry','call','email','meeting','follow_up','change_request','delivery','support','feedback')),
  status text not null default 'planned' check(status in ('planned','done','cancelled')),
  occurred_on date, due_on date,
  details text not null default '' check(char_length(details)<=10000),
  outcome text not null default '' check(char_length(outcome)<=8000),
  archived_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(user_id,id), unique(user_id,task_id),
  foreign key(user_id,client_id) references public.freelance_clients(user_id,id) on delete restrict,
  foreign key(user_id,client_id,engagement_id) references public.freelance_engagements(user_id,client_id,id) on delete restrict,
  foreign key(user_id,task_id) references public.tasks(user_id,id) on delete set null (task_id),
  foreign key(user_id,note_id) references public.notes(user_id,id) on delete set null (note_id)
);

create index freelance_clients_owner on public.freelance_clients(user_id,archived_at,status,title);
create index freelance_engagements_owner on public.freelance_engagements(user_id,archived_at,status,target_on);
create index freelance_engagements_client on public.freelance_engagements(user_id,client_id,archived_at);
create index freelance_documents_owner on public.freelance_documents(user_id,engagement_id,archived_at,status);
create index freelance_activities_owner on public.freelance_activities(user_id,client_id,archived_at,due_on);

do $$
declare t text;
begin
  foreach t in array array['freelance_clients','freelance_engagements','freelance_documents','freelance_activities'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant select, insert, update on public.%I to authenticated',t);
    execute format('create policy freelance_owner on public.%I for all to authenticated using (user_id=(select auth.uid()) and (select auth.jwt()->''app_metadata''->''helpnote_owner'')=''true''::jsonb) with check (user_id=(select auth.uid()) and (select auth.jwt()->''app_metadata''->''helpnote_owner'')=''true''::jsonb)',t);
    execute format('create trigger freelance_touch before update on public.%I for each row execute function public.helpnote_touch_updated_at()',t);
  end loop;
end $$;

-- Preserve the content of a document after its owner marks it sent or decided.
create function public.freelance_protect_document() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if tg_op='INSERT' then
    if new.status<>'draft' then raise exception 'Create a draft first'; end if;
    return new;
  end if;
  if old.status<>'draft' or new.status<>'draft' then
    if (to_jsonb(old)-array['status','status_on','status_evidence','archived_at','updated_at']) is distinct from
       (to_jsonb(new)-array['status','status_on','status_evidence','archived_at','updated_at']) then
      raise exception 'Issued document content is read only; create a revision';
    end if;
  end if;
  if new.status is distinct from old.status and not (
    (old.status='draft' and new.status in ('sent','accepted','declined','superseded')) or
    (old.status='sent' and new.status in ('accepted','declined','superseded')) or
    (old.status in ('accepted','declined') and new.status='superseded')
  ) then raise exception 'Invalid document status transition'; end if;
  return new;
end $$;
revoke all on function public.freelance_protect_document() from public,anon;
create trigger freelance_document_protection before insert or update on public.freelance_documents
for each row execute function public.freelance_protect_document();

create function public.sync_freelance_activity_task(p_activity uuid) returns uuid
language plpgsql security invoker set search_path='' as $$
declare a public.freelance_activities%rowtype; target_task uuid; related_project uuid;
begin
  select * into a from public.freelance_activities where id=p_activity and user_id=(select auth.uid()) and archived_at is null for update;
  if not found then raise exception 'Freelance activity unavailable'; end if;
  if a.due_on is null or a.status<>'planned' then raise exception 'Select a planned dated activity'; end if;
  if a.task_id is not null then
    update public.tasks set due_date=a.due_on where id=a.task_id and user_id=a.user_id and status='open' and due_date is distinct from a.due_on;
    insert into public.calendar_task_reminders(user_id,task_id,enabled) values(a.user_id,a.task_id,true) on conflict(user_id,task_id) do nothing;
    return a.task_id;
  end if;
  select project_id into related_project from public.freelance_engagements where id=a.engagement_id and user_id=a.user_id;
  insert into public.tasks(user_id,title,description,due_date,priority,status,project_id)
    values(a.user_id,left(a.title,180),'Created explicitly from Freelance in HelpNote.',a.due_on,'Normal','open',related_project) returning id into target_task;
  update public.freelance_activities set task_id=target_task where id=a.id and user_id=a.user_id;
  insert into public.calendar_task_reminders(user_id,task_id,enabled) values(a.user_id,target_task,true) on conflict(user_id,task_id) do nothing;
  return target_task;
end $$;
revoke all on function public.sync_freelance_activity_task(uuid) from public,anon;
grant execute on function public.sync_freelance_activity_task(uuid) to authenticated;

commit;
