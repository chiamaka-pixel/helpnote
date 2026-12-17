begin;

-- Read-only projections over the existing owner-scoped records. No data is copied.
create function public.helpnote_integration_search(p_query text,p_scope text)
returns table(group_key text,record_kind text,record_id uuid,title text,detail text)
language plpgsql stable security invoker set search_path='' as $$
declare u uuid:=public.helpnote_invoice_owner(); q text:=lower(btrim(coalesce(p_query,'')));
begin
  if char_length(q) not between 1 and 120 or p_scope is null or p_scope not in ('all','jobs','events','education','documents','business') then return; end if;
  return query
  with records as (
    select 'jobs'::text g,'opportunity'::text k,o.id,o.title,concat_ws(' · ',nullif(o.company_name,''),o.status) d,concat_ws(' ',o.title,o.company_name,o.location,o.employment_type) s,o.updated_at updated
      from public.job_opportunities o where o.user_id=u and o.archived_at is null and p_scope in ('all','jobs')
    union all select 'jobs','application',a.id,a.title,concat_ws(' · ',nullif(a.company_name,''),a.status),concat_ws(' ',a.title,a.company_name,a.status),a.updated_at
      from public.job_applications a where a.user_id=u and a.archived_at is null and p_scope in ('all','jobs')
    union all select 'events','event',e.id,e.title,concat_ws(' · ',nullif(e.organizer_name,''),nullif(e.city,''),e.event_type),concat_ws(' ',e.title,e.organizer_name,e.city,e.event_type,e.tags),e.updated_at
      from public.career_events e where e.user_id=u and e.archived_at is null and p_scope in ('all','events')
    union all select 'education','term',t.id,t.term_name,concat_ws(' · ',t.institution,t.academic_session,t.level_name),concat_ws(' ',t.term_name,t.institution,t.academic_session,t.level_name),t.updated_at
      from public.education_terms t where t.user_id=u and t.archived_at is null and p_scope in ('all','education')
    union all select 'education','course',c.id,c.title,c.code,concat_ws(' ',c.title,c.code,c.lecturer),c.updated_at
      from public.education_courses c join public.education_terms t on t.user_id=c.user_id and t.id=c.term_id and t.archived_at is null where c.user_id=u and c.archived_at is null and p_scope in ('all','education')
    union all select 'education','activity',a.id,a.title,a.kind,concat_ws(' ',a.title,a.kind),a.updated_at
      from public.education_activities a where a.user_id=u and a.archived_at is null and p_scope in ('all','education')
    union all select 'education','placement',p.id,p.title,concat_ws(' · ',nullif(p.organization_name,''),p.status),concat_ws(' ',p.title,p.organization_name,p.role_name,p.institution),p.updated_at
      from public.education_placements p where p.user_id=u and p.archived_at is null and p_scope in ('all','education')
    union all select 'education','logbook',l.id,l.title,l.kind,l.title,l.updated_at
      from public.education_logbook l join public.education_placements p on p.user_id=l.user_id and p.id=l.placement_id and p.archived_at is null where l.user_id=u and l.archived_at is null and p_scope in ('all','education')
    union all select 'education','learning',l.id,l.title,concat_ws(' · ',l.kind,nullif(l.category,'')),concat_ws(' ',l.title,l.kind,l.category),l.updated_at
      from public.developer_learning l where l.user_id=u and l.archived_at is null and p_scope in ('all','education')
    union all select 'education','snippet',s.id,s.title,concat_ws(' · ',s.kind,nullif(s.language,'')),concat_ws(' ',s.title,s.language,s.tags),s.updated_at
      from public.developer_snippets s where s.user_id=u and s.archived_at is null and p_scope in ('all','education')
    union all select 'documents','cv',d.id,d.title,d.kind,d.title,d.updated_at
      from public.career_document_drafts d where d.user_id=u and d.archived_at is null and p_scope in ('all','documents')
    union all select 'business','client',c.id,c.title,c.status,concat_ws(' ',c.title,c.industry,c.services),c.updated_at
      from public.freelance_clients c where c.user_id=u and c.archived_at is null and p_scope in ('all','business')
    union all select 'business','engagement',e.id,e.title,e.status,concat_ws(' ',e.title,e.service_type),e.updated_at
      from public.freelance_engagements e where e.user_id=u and e.archived_at is null and p_scope in ('all','business')
    union all select 'business','commercial_document',d.id,d.title,concat_ws(' · ',d.kind,d.status),concat_ws(' ',d.title,d.recipient,d.reference_label),d.updated_at
      from public.freelance_documents d where d.user_id=u and d.archived_at is null and p_scope in ('all','business')
    union all select 'business','freelance_activity',a.id,a.title,a.kind,concat_ws(' ',a.title,a.kind),a.updated_at
      from public.freelance_activities a where a.user_id=u and a.archived_at is null and p_scope in ('all','business')
    union all select 'business','invoice',i.id,i.title,concat_ws(' · ',i.invoice_number,i.recipient,i.state),concat_ws(' ',i.title,i.invoice_number,i.recipient),i.updated_at
      from public.finance_invoices i where i.user_id=u and i.archived_at is null and p_scope in ('all','business')
  ), ranked as (
    select r.*,row_number() over(partition by r.g order by r.updated desc,r.id,r.k) n
    from records r where strpos(lower(r.s),q)>0
  )
  select r.g,r.k,r.id,r.title,r.d from ranked r where r.n<=16 order by r.g,r.n;
end $$;

create function public.helpnote_integration_dates(p_from date,p_through date,p_zone text)
returns table(record_kind text,record_id uuid,title text,day date,label text)
language plpgsql stable security invoker set search_path='' as $$
declare u uuid:=public.helpnote_invoice_owner();
begin
 if p_from is null or p_through is null or p_from>p_through or p_through-p_from>62 or p_zone is null or not exists(select 1 from pg_catalog.pg_timezone_names z where z.name=p_zone) then
   raise exception 'Invalid shared agenda period';
 end if;
 return query
 with candidates as (
   select 'opportunity'::text k,o.id,o.title,o.deadline d,'Job application deadline'::text label,null::uuid task_id
   from public.job_opportunities o where o.user_id=u and o.archived_at is null and o.status in ('saved','interested')
   union all select 'application',a.id,a.title,a.follow_up_on,'Application follow-up',null::uuid
   from public.job_applications a where a.user_id=u and a.archived_at is null and a.status in ('preparing','applied','awaiting_response','shortlisted','interview','assessment','offer_received')
   union all select 'outreach',a.id,a.subject,a.follow_up_on,'Outreach follow-up',null::uuid
   from public.job_outreach a where a.user_id=u and a.archived_at is null
   union all select 'interview',i.id,i.title,(i.scheduled_at at time zone p_zone)::date,'Interview / assessment',null::uuid
   from public.job_interviews i join public.job_applications a on a.user_id=i.user_id and a.id=i.application_id and a.archived_at is null
   where i.user_id=u and i.archived_at is null and i.status in ('scheduled','rescheduled')
   union all select 'event',e.id,e.title,v.d,v.label || case when e.verification='unverified' then ' (unverified)' else '' end,t.task_id
   from public.career_events e
   cross join lateral (values
     ('registration',e.registration_deadline,'Event registration'),
     ('attendance',e.starts_on,'Tech event'),
     ('submission',e.submission_deadline,'Event submission')
   ) v(purpose,d,label)
   left join public.career_event_tasks t on t.user_id=e.user_id and t.event_id=e.id and t.purpose=v.purpose
   where e.user_id=u and e.archived_at is null and e.organizer_status not in ('cancelled','postponed','ended')
     and e.participation not in ('attended','not_attended','rejected','cancelled')
     and (v.purpose<>'registration' or (e.registration_status<>'closed' and e.participation in ('discovered','interested','preparing','applied','waitlisted')))
   union all select 'activity',a.id,a.title,v.d,v.label,a.task_id
   from public.education_activities a
   cross join lateral (values (a.scheduled_on,'Academic '||a.kind), (case when a.due_on is distinct from a.scheduled_on then a.due_on end,'Academic deadline')) v(d,label)
   where a.user_id=u and a.archived_at is null and a.status in ('planned','in_progress')
   union all select 'learning',a.id,a.title,a.target_on,'Learning target',null::uuid
   from public.developer_learning a where a.user_id=u and a.archived_at is null and a.status in ('planned','in_progress')
   union all select 'engagement',e.id,e.title,e.target_on,'Client project target',null::uuid
   from public.freelance_engagements e where e.user_id=u and e.archived_at is null and e.status in ('accepted','in_progress','paused')
   union all select 'freelance_activity',a.id,a.title,a.due_on,'Client follow-up',a.task_id
   from public.freelance_activities a where a.user_id=u and a.archived_at is null and a.status='planned'
   union all select 'invoice',i.id,i.title,i.due_on,'Outstanding invoice due',i.reminder_task_id
   from public.finance_invoices i where i.user_id=u and i.archived_at is null and i.state='issued'
     and i.due_on between p_from and p_through and public.helpnote_invoice_paid(u,i.id)<i.total_minor
 )
 select c.k,c.id,c.title,c.d,c.label from candidates c
 where c.d between p_from and p_through and not exists(
   select 1 from public.tasks t where t.user_id=u and t.id=c.task_id and t.due_date=c.d
 )
 order by c.d,c.title,c.k,c.id,c.label limit 501;
end $$;

create function public.helpnote_integration_summary()
returns table(metric text,value bigint)
language plpgsql stable security invoker set search_path='' as $$
declare u uuid:=public.helpnote_invoice_owner();
begin
 return query
 select 'opportunities'::text,count(*) from public.job_opportunities o where o.user_id=u and o.archived_at is null and o.status in ('saved','interested')
 union all select 'applications',count(*) from public.job_applications a where a.user_id=u and a.archived_at is null and a.status in ('preparing','applied','awaiting_response','shortlisted','interview','assessment','offer_received')
 union all select 'events',count(*) from public.career_events e where e.user_id=u and e.archived_at is null and e.organizer_status not in ('cancelled','ended') and e.participation not in ('attended','not_attended','rejected','cancelled')
 union all select 'documents',count(*) from public.career_document_drafts d where d.user_id=u and d.archived_at is null
 union all select 'courses',count(*) from public.education_courses c join public.education_terms t on t.user_id=c.user_id and t.id=c.term_id where c.user_id=u and c.archived_at is null and t.archived_at is null
 union all select 'clients',count(*) from public.freelance_clients c where c.user_id=u and c.archived_at is null and c.status='active'
 union all select 'engagements',count(*) from public.freelance_engagements e where e.user_id=u and e.archived_at is null and e.status in ('accepted','in_progress','paused')
 union all select 'invoices',count(*) from public.finance_invoices i where i.user_id=u and i.archived_at is null and i.state='issued' and public.helpnote_invoice_paid(u,i.id)<i.total_minor;
end $$;

revoke all on function public.helpnote_integration_search(text,text),public.helpnote_integration_dates(date,date,text),public.helpnote_integration_summary() from public,anon;
grant execute on function public.helpnote_integration_search(text,text),public.helpnote_integration_dates(date,date,text),public.helpnote_integration_summary() to authenticated;
commit;
