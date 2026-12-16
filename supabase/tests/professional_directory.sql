begin;
insert into auth.users (id) values ('ca000000-0000-4000-8000-000000000001'), ('ca000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"ca000000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":true}}', true);
insert into public.organizations (id, name, category) values
  ('ca010000-0000-4000-8000-000000000001','Fixture institute','Education'),
  ('ca010000-0000-4000-8000-000000000002','Fixture employer','Work');
insert into public.professional_contacts (id, name, email) values
  ('ca020000-0000-4000-8000-000000000001','Fixture contact','Review@Example.test'),
  ('ca020000-0000-4000-8000-000000000002','Fixture contact','review@example.test');
insert into public.contact_affiliations (contact_id, organization_id) values
  ('ca020000-0000-4000-8000-000000000001','ca010000-0000-4000-8000-000000000001'),
  ('ca020000-0000-4000-8000-000000000001','ca010000-0000-4000-8000-000000000002');
insert into public.contact_affiliations (contact_id, organization_id) values
  ('ca020000-0000-4000-8000-000000000001','ca010000-0000-4000-8000-000000000001') on conflict do nothing;

do $$ begin
  if (select count(*) from public.professional_contacts where normalized_email='review@example.test') <> 2
    or (select count(*) from public.contact_affiliations) <> 2
    or (select count(*) from public.organizations where search_document @@ to_tsquery('simple', 'educ:*')) <> 1 then
    raise exception 'Expected separate duplicate identities, exactly two affiliations, and indexed search data';
  end if;
  update public.organizations set archived_at=now() where id='ca010000-0000-4000-8000-000000000001';
  if (select count(*) from public.contact_affiliations) <> 2 then
    raise exception 'Archiving broke an existing affiliation';
  end if;
  begin
    insert into public.contact_affiliations (contact_id, organization_id) values
      ('ca020000-0000-4000-8000-000000000002','ca010000-0000-4000-8000-000000000001');
    raise exception 'Archived organization accepted a new affiliation';
  exception when insufficient_privilege then null;
  end;
  update public.organizations set archived_at=null where id='ca010000-0000-4000-8000-000000000001';
  if not found then raise exception 'Owner could not restore organization'; end if;
end $$;

select set_config('request.jwt.claims', '{"sub":"ca000000-0000-4000-8000-000000000002","app_metadata":{"helpnote_owner":true}}', true);
insert into public.professional_contacts (id,name) values ('ca020000-0000-4000-8000-000000000003','Second owner contact');
do $$ begin
  if exists(select from public.organizations) or exists(select from public.contact_affiliations)
    or (select count(*) from public.professional_contacts) <> 1 then
    raise exception 'Another owner can read directory records';
  end if;
  update public.organizations set name='Unexpected' where id='ca010000-0000-4000-8000-000000000001';
  if found then raise exception 'Another owner can edit an organization'; end if;
  begin
    insert into public.contact_affiliations (contact_id, organization_id) values
      ('ca020000-0000-4000-8000-000000000003','ca010000-0000-4000-8000-000000000001');
    raise exception 'Another owner linked an organization';
  exception when insufficient_privilege or foreign_key_violation then null;
  end;
end $$;

select set_config('request.jwt.claims', '{"sub":"ca000000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":false}}', true);
do $$ begin
  if exists(select from public.organizations) or exists(select from public.professional_contacts)
    or exists(select from public.contact_affiliations) then
    raise exception 'Account without owner claim can read directory records';
  end if;
end $$;
set local role anon;
do $$ begin
  begin
    perform id from public.organizations;
    raise exception 'Anonymous directory query succeeded';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
