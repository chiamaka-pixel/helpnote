// Browser-only adapter. Fixed loopback PostgreSQL endpoint and synthetic Auth session.
import { execFileSync } from "node:child_process";
const owner = '53626148-a782-423b-bc99-94834e315125';
const tables = new Set(['projects','project_milestones','tasks','project_entries','project_activity','project_template_applications',
  'notes','categories','user_settings','capture_items','calendar_entries','calendar_task_reminders','calendar_task_acknowledgments',
  'work_shifts','organizations','professional_contacts','contact_affiliations','personal_habits','personal_habit_days','personal_goals','finance_entries',
  'task_recurrence_rules','shift_rotation_rules',
  'task_recurrence_exceptions','shift_rotation_exceptions',
    'job_categories','job_opportunities','job_applications',
    'job_application_history','job_outreach','job_interviews',
  'career_profiles','career_profile_items','career_document_drafts','career_document_versions','career_document_submissions',
  'career_events','career_event_history','career_event_members','career_event_tasks','career_event_sources',
  'education_terms','education_courses','education_activities','education_placements','education_logbook','developer_learning','developer_snippets',
  'freelance_clients','freelance_engagements','freelance_documents','freelance_activities',
  'finance_invoices','finance_invoice_payments','finance_invoice_counters']);
const fixtureTables = new Set(['recordings','transcripts']);
const rpcNames = new Set(['search_workspace_projects','project_milestone_progress','project_workspace_summary','apply_project_template',
  'process_capture_item','pending_calendar_task_reminders','finance_month_totals', 'sync_career_event_task', 'sync_education_activity_task', 'sync_freelance_activity_task', 'issue_finance_invoice', 'link_finance_invoice_payment', 'record_finance_invoice_payment', 'unlink_finance_invoice_payment', 'void_finance_invoice', 'sync_finance_invoice_reminder', 'finance_invoice_snapshot', 'finance_advanced_report', 'helpnote_integration_search', 'helpnote_integration_dates', 'helpnote_integration_summary']);
const defaultConflict = {
  calendar_task_reminders: ['user_id','task_id'],
  calendar_task_acknowledgments: ['user_id','task_id','due_date'],
  contact_affiliations: ['user_id','contact_id','organization_id'],
  task_recurrence_exceptions: ['user_id','rule_id','occurrence_on'],
  shift_rotation_exceptions: ['user_id','rule_id','occurrence_at'],
};
const literal = value => value === null ? 'null' : "'" + (typeof value === 'object' ? JSON.stringify(value) : String(value)).replaceAll("'", "''") + "'";
function columnLiteral(key, value) {
  if (key === "weekdays" && Array.isArray(value)) {
    if (!value.every((day) => Number.isInteger(day) && day >= 1 && day <= 7)) throw Error("Invalid fixture weekday array");
    return literal("{" + value.join(",") + "}");
  }
  return literal(value);
}
const identifier = value => {
  if (!/^[a-z_][a-z0-9_]*$/.test(value)) throw Error('Invalid fixture identifier');
  return '"' + value + '"';
};
function query(statement) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.toUpperCase().startsWith('PG')));
  env.PGCLIENTENCODING = 'UTF8';
  const claims = literal(JSON.stringify({ sub: owner, app_metadata: { helpnote_owner: true } }));
  const out = execFileSync('psql', ['-X','-qAt','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-p','55442',
    '-U','postgres','-d','helpnote_projects_fixture','-c','set role authenticated; set request.jwt.claims = '+claims+'; '+statement],
    { encoding:'utf8', env, windowsHide:true, timeout:10000 }).trim();
  return out ? JSON.parse(out) : null;
}
const array = statement => query("select coalesce(json_agg(t), '[]') from (" + statement + ") t");
const fixtureRows = table => {
  if (!fixtureTables.has(table)) throw Error('Invalid fixture seed table');
  return array('select * from public.' + identifier(table));
};
async function route(req, res, url, request, json) {
  const table = url.pathname.split('/').at(-1);
  if (url.pathname.includes('/rpc/')) {
    const body = await request().json();
    if (table === 'search_workspace_projects') return json(res, 200, array('select * from public.search_workspace_projects('+literal(body.p_query)+')'));
    if (table === 'project_milestone_progress') return json(res, 200, array('select * from public.project_milestone_progress('+literal(body.p_project)+')'));
    if (table === 'project_workspace_summary') return json(res, 200, query('select public.project_workspace_summary('+literal(body.p_project)+')'));
    if (table === 'apply_project_template') return json(res, 200, query('select to_json(public.apply_project_template('+literal(body.p_project)+','+literal(body.p_template)+'))'));
    if (table === 'process_capture_item') return json(res, 200, query('select to_json(public.process_capture_item('
      +literal(body.p_capture)+','+literal(body.p_kind)+','+literal(body.p_existing ?? null)+'))'));
    if (table === 'pending_calendar_task_reminders') return json(res, 200, array('select * from public.pending_calendar_task_reminders('+literal(body.p_through)+')'));
    if (table === 'finance_month_totals') return json(res, 200, array('select * from public.finance_month_totals('+
      literal(body.p_scope)+','+literal(body.p_from)+','+literal(body.p_through)+')'));
    if (table === 'sync_career_event_task') return json(res, 200, query('select to_json(public.sync_career_event_task('+literal(body.p_event)+','+literal(body.p_purpose)+'))'));
    if (table === 'sync_education_activity_task') return json(res, 200, query('select to_json(public.sync_education_activity_task('+literal(body.p_activity)+'))'));
    if (table === 'sync_freelance_activity_task') return json(res, 200, query('select to_json(public.sync_freelance_activity_task('+literal(body.p_activity)+'))'));
    if (table === 'issue_finance_invoice') return json(res, 200, query('select to_json(public.issue_finance_invoice('+literal(body.p_invoice) + ',' + literal(body.p_version) + ',' + literal(body.p_issued)+'))'));
    if (table === 'link_finance_invoice_payment') return json(res, 200, query('select to_json(public.link_finance_invoice_payment('+literal(body.p_invoice) + ',' + literal(body.p_entry)+'))'));
    if (table === 'record_finance_invoice_payment') return json(res, 200, query('select to_json(public.record_finance_invoice_payment('+literal(body.p_invoice) + ',' + literal(body.p_request) + ',' + literal(body.p_amount) + ',' + literal(body.p_received) + ',' + literal(body.p_reference)+'))'));
    if (table === 'unlink_finance_invoice_payment') return json(res, 200, query('select to_json(public.unlink_finance_invoice_payment('+literal(body.p_invoice) + ',' + literal(body.p_payment)+'))'));
    if (table === 'void_finance_invoice') return json(res, 200, query('select to_json(public.void_finance_invoice('+literal(body.p_invoice) + ',' + literal(body.p_version) + ',' + literal(body.p_reason)+'))'));
    if (table === 'sync_finance_invoice_reminder') return json(res, 200, query('select to_json(public.sync_finance_invoice_reminder('+literal(body.p_invoice)+'))'));
    if (table === 'finance_invoice_snapshot') return json(res, 200, query('select to_json(public.finance_invoice_snapshot('+literal(body.p_invoice)+'))'));
    if (table === 'finance_advanced_report') return json(res, 200, query('select to_json(public.finance_advanced_report('+literal(body.p_from) + ',' + literal(body.p_through) + ',' + literal(body.p_today)+'))'));
    if (table === 'helpnote_integration_search') return json(res,200,array('select * from public.helpnote_integration_search('+literal(body.p_query)+','+literal(body.p_scope)+')'));
    if (table === 'helpnote_integration_dates') return json(res,200,array('select * from public.helpnote_integration_dates('+literal(body.p_from)+','+literal(body.p_through)+','+literal(body.p_zone)+')'));
    if (table === 'helpnote_integration_summary') return json(res,200,array('select * from public.helpnote_integration_summary()'));
    return json(res, 404, { code:'unknown_rpc' });
  }
  if (!tables.has(table)) return json(res, 404);
  const params = url.searchParams;
  const where = [];
  for (const [key,value] of params) {
    if (['select','order','on_conflict','offset','limit','columns'].includes(key)) continue;
    if (key === 'or') {
      const match = /^\(board_status\.eq\.(backlog|done),and\(board_status\.is\.null,status\.eq\.(open|completed)\)\)$/.exec(value);
      if (!match) throw Error('Unsupported fixture OR');
      where.push('(board_status = '+literal(match[1])+' or (board_status is null and status = '+literal(match[2])+'))');
      continue;
    }
    const col = identifier(key);
    if (value.startsWith('eq.')) where.push(col+' = '+literal(value.slice(3)));
    else if (value.startsWith('neq.')) where.push(col+' <> '+literal(value.slice(4)));
    else if (value.startsWith('gte.')) where.push(col+' >= '+literal(value.slice(4)));
    else if (value.startsWith('lte.')) where.push(col+' <= '+literal(value.slice(4)));
    else if (value.startsWith('gt.')) where.push(col+' > '+literal(value.slice(3)));
    else if (value.startsWith('lt.')) where.push(col+' < '+literal(value.slice(3)));
    else if (value.startsWith('ilike.')) where.push(col+' ilike '+literal(value.slice(6)));
    else if (value === 'not.is.null') where.push(col+' is not null');
    else if (value === 'is.null') where.push(col+' is null');
    else if (value.startsWith('in.(')) where.push(col+' in ('+value.slice(4,-1).split(',').map(literal).join(',')+')');
    else if (value.startsWith('fts(simple).')) where.push(col+" @@ to_tsquery('simple', "+literal(value.slice(12))+')');
    else throw Error('Unsupported fixture filter '+key);
  }
  const filter = where.length ? ' where '+where.join(' and ') : '';
  const selected = params.get('select') ?? '*';
  const fields = selected === '*' ? '*' : selected.split(',').map(identifier).join(',');
  const order = params.get('order')?.split(',').map(value => {
    const [name,direction,nulls] = value.split('.');
    return identifier(name)+(direction==='desc'?' desc':' asc')+(nulls==='nullslast'?' nulls last':'');
  }).join(',');
  const relation = 'public.'+identifier(table);
  if (req.method === 'GET' || req.method === 'HEAD') {
    const offset = Number(params.get('offset') ?? 0);
    const limit = Number(params.get('limit') ?? 1000);
    if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(limit)) throw Error('Invalid fixture range');
    if (req.headers.prefer?.includes('count=exact')) res.setHeader('content-range','*/'+query('select count(*) from '+relation+filter));
    if (req.method === 'HEAD') return json(res, 200);
    const rows = array('select '+fields+' from '+relation+filter+(order?' order by '+order:'')+' limit '+limit+' offset '+offset);
    return json(res, 200, req.headers.accept?.startsWith('application/vnd.pgrst.object') ? rows[0] : rows);
  }
  let sql;
  if (req.method === 'DELETE') {
    if (!where.length) throw Error('Missing row filter');
    sql = 'delete from '+relation+filter;
  } else {
    const input = await request().json();
    const body = Object.entries(Array.isArray(input) ? input[0] ?? {} : input);

    if (req.method === 'POST') {
      const preference = req.headers.prefer ?? '';
      const records = Array.isArray(input) ? input : [input];

      if (!records.length || records.length > 1000) {
        throw Error('Invalid fixture batch size');
      }

      const columns = body.map(([key]) => key);

      if (!columns.length || !records.every(record =>
        record && typeof record === 'object' &&
        !Array.isArray(record) &&
        Object.keys(record).length === columns.length &&
        columns.every(key => Object.hasOwn(record, key))
      )) {
        throw Error('Invalid fixture batch columns');
      }

      const values = records.map(record =>
        '(' + columns.map(key => columnLiteral(key, record[key])).join(',') + ')'
      );

      sql = 'insert into '+relation+' ('+
        columns.map(identifier).join(',')+') values '+values.join(',');
      if (preference.includes('resolution=')) {
        const conflict = params.get('on_conflict')?.split(',') ?? defaultConflict[table] ?? ['id'];
        const changes = body.filter(([key])=>!conflict.includes(key)).map(([key])=>identifier(key)+'=excluded.'+identifier(key));
        sql += ' on conflict ('+conflict.map(identifier).join(',')+') ';
        sql += preference.includes('resolution=merge-duplicates') && changes.length
          ? 'do update set '+changes.join(',') : 'do nothing';
      }
    }
    else if (req.method === 'PATCH' && where.length) sql='update '+relation+' set '+body.map(([key,value])=>identifier(key)+'='+columnLiteral(key,value)).join(',')+filter;
    else return json(res,405);
  }
  const rows = query("with t as ("+sql+" returning "+fields+") select coalesce(json_agg(t), '[]') from t");
  return req.headers.prefer?.includes('return=representation')
    ? json(res,200,req.headers.accept?.startsWith('application/vnd.pgrst.object') ? rows[0] : rows) : json(res,204);
}
export { route, fixtureRows, tables, rpcNames };
