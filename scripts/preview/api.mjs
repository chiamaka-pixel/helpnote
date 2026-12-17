import { createHmac, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { Readable } from "node:stream";
import { route, fixtureRows, tables, rpcNames } from "./database-fixture.mjs";
const base = 'http://127.0.0.1:8198';
const owner = { id: '53626148-a782-423b-bc99-94834e315125', role: 'authenticated', aud: 'authenticated', email: 'review@example.test',
  app_metadata: { helpnote_owner: true }, user_metadata: { display_name: 'Review' }, created_at: new Date().toISOString() };
const member = { ...owner, id: '25afaaf5-d017-4a43-848c-9ed9d8cd627c', email: 'member@example.test', app_metadata: {} };
const tokens = new Map();
const refreshTokens = new Map();
const signatures = new Map();
const audio = new Map();
let failUpload = true;
let readMode = "normal";
let signingMode = "normal";
const rows = Object.fromEntries(['notes', 'categories', 'tasks', 'projects', 'recordings', 'transcripts', 'user_settings'].map((name) => [name, []]));
rows.notes.push({
  id: '9433ee43-e493-41cb-aa34-b4524f4aab2e', user_id: owner.id, title: 'Fixture damaged formatting',
  plain_text: 'Preserved fixture text', document: { type: 'doc', content: [{ type: 'unknownFixtureNode' }] },
  category_id: null, project_id: null, pinned: false, revision: 0, save_token: null,
  updated_at: new Date(0).toISOString(), created_at: new Date(0).toISOString(),
});
for (const table of ['recordings','transcripts']) rows[table].push(...fixtureRows(table));
const defaults = {
  notes: { title: '', plain_text: '', document: null, category_id: null, project_id: null, pinned: false, revision: 0, save_token: null },
  tasks: { description: '', status: 'open', priority: 'Normal', due_date: null, project_id: null },
  projects: { description: '', status: 'Active' }, recordings: { status: 'uploading', transcription_status: 'idle', transcription_languages: [] },
};
function json(res, status, data) {
  res.writeHead(status, { 'content-type': 'application/json', 'x-supabase-api-version': '2024-01-01' });
  res.end(data === undefined ? undefined : JSON.stringify(data));
}
function auth(res, user = owner) {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const parts = [{ alg: 'HS256', typ: 'JWT' }, { exp, sub: user.id, role: user.role, app_metadata: user.app_metadata, jti: randomUUID() }]
    .map((item) => Buffer.from(JSON.stringify(item)).toString('base64url')).join('.');
  const access_token = parts + '.' + createHmac('sha256', 'luminous-local-fixture').update(parts).digest('base64url');
  tokens.set(access_token, user);
  const refresh_token = randomUUID();
  refreshTokens.set(refresh_token, user);
  return json(res, 200, { access_token, refresh_token, token_type: 'bearer', expires_in: 3600, user });
}
async function handle(req, res) {
  const url = new URL(req.url, base);
  const path = decodeURIComponent(url.pathname);
  const request = () => new Request(url, { method: req.method, headers: req.headers, body: Readable.toWeb(req), duplex: 'half' });
  if (path === '/local-test-mode' && req.method === "POST") {
    const controls = await request().json();
    readMode = controls.readMode ?? 'normal';
    signingMode = controls.signingMode ?? 'normal';
    return json(res, 200, {});
  }
  if (/^http:\/\/127\.0\.0\.1:319[89]$/.test(req.headers.origin ?? '')) res.setHeader('access-control-allow-origin', req.headers.origin);
  res.setHeader('access-control-allow-headers', '*');
  res.setHeader('access-control-allow-methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return json(res, 204);
  if (path === '/auth/v1/token') {
    const body = await request().json();
    if (url.searchParams.get('grant_type') === 'pkce' && body.auth_code === 'fixture-recovery-code' && body.code_verifier) return auth(res);
    if (url.searchParams.get('grant_type') === 'refresh_token' && refreshTokens.has(body.refresh_token)) return auth(res, refreshTokens.get(body.refresh_token));
    if (body.password !== 'fixture-only' || ![owner.email, member.email].includes(body.email)) return json(res, 400, { code: 'invalid_credentials' });
    return auth(res, body.email === member.email ? member : owner);
  }
  if (path === '/auth/v1/recover') return json(res, 200, {});
  const object = path.match(/^\/storage\/v1\/object(?:\/(sign|info|authenticated))?\/voice-recordings(?:\/(.+))?$/);
  if (object?.[1] === 'sign' && req.method === 'GET' && signatures.get(url.searchParams.get('token')) === object[2]) {
    const saved = audio.get(object[2]);
    if (!saved) return json(res, 404, { code: 'NoSuchKey' });
    const start = Number(/^bytes=(\d+)-/.exec(req.headers.range)?.[1] ?? 0);
    const remaining = saved.bytes.subarray(start);
    if (req.headers.range) res.setHeader('content-range', 'bytes ' + start + '-' + (saved.bytes.length - 1) + '/' + saved.bytes.length);
    res.writeHead(req.headers.range ? 206 : 200, { 'content-type': saved.type, 'content-length': remaining.length, 'accept-ranges': 'bytes' });
    return res.end(remaining);
  }
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  const user = tokens.get(token);
  if (!user) return json(res, 401, { code: 'bad_jwt' });
  if (path === '/auth/v1/user') return json(res, 200, user);
  if (path === '/auth/v1/logout') { tokens.delete(token); return json(res, 204); }
  if (user !== owner) return json(res, 403, { code: '42501' });
  const relation = path.split('/').at(-1);
  if ((path.startsWith('/rest/v1/rpc/') && rpcNames.has(relation)) ||
      (path.startsWith('/rest/v1/') && tables.has(relation) && (relation !== 'notes' || readMode === 'normal'))) {
    return route(req, res, url, request, json);
  }
  if (path.startsWith('/rest/v1/rpc/')) {
    const args = await request().json();
    const recording = rows.recordings.find(({ id }) => id === args.p_recording_id);
    if (path.endsWith('/claim_recording_transcription')) {
      if (!recording || recording.transcription_status === 'processing') return json(res, 200, null);
      recording.transcription_status = 'processing';
      recording.transcription_lease_until = new Date(Date.now() + 300000).toISOString();
      return json(res, 200, recording.transcription_lease_until);
    }
    if (path.endsWith('/finish_recording_transcription')) {
      if (recording?.transcription_lease_until !== args.p_lease_until) return json(res, 200, false);
      recording.transcription_lease_until = null;
      recording.transcription_status = args.p_content ? 'completed' : 'failed';
      recording.transcription_languages = args.p_languages;
      if (args.p_content) rows.transcripts.unshift({ id: randomUUID(), user_id: user.id, recording_id: recording.id, content: args.p_content });
      return json(res, 200, true);
    }
  }
  if (object) {
    const [, mode, id] = object;
    if (mode === 'sign') {
      if (signingMode === 'error') return json(res, 503, { code: 'fixture_signing_error' });
      if (!audio.has(id)) return json(res, 404, { code: 'NoSuchKey' });
      const signature = randomUUID();
      signatures.set(signature, id);
      return json(res, 200, { signedURL: '/object/sign/voice-recordings/' + id + '?token=' + signature });
    }
    if (mode === 'info') return json(res, audio.has(id) ? 200 : 404, audio.has(id) ? { name: id } : { code: 'NoSuchKey' });
    if (req.method === 'GET') {
      const stored = audio.get(id);
      if (!stored) return json(res, 404, { code: 'NoSuchKey' });
      res.writeHead(200, { 'content-type': stored.type, 'content-length': stored.bytes.length });
      return res.end(stored.bytes);
    }
    if (req.method === 'POST') {
      const file = [...(await request().formData()).values()].find((value) => typeof value !== 'string');
      if (failUpload) {
        failUpload = false;
        return json(res, 503, { error: 'Temporary upload failure' });
      }
      if (!file || !rows.recordings.some((item) => item.storage_path === id && item.status === 'uploading')) return json(res, 400, { code: 'InvalidMimeType' });
      audio.set(id, { bytes: Buffer.from(await file.arrayBuffer()), type: file.type });
      return json(res, 200, { Id: randomUUID(), Key: 'voice-recordings/' + id });
    }
    if (req.method === 'DELETE') {
      for (const key of (await request().json()).prefixes) audio.delete(key);
      return json(res, 200, []);
    }
  }
  const table = path.split('/').at(-1);
  if (!path.startsWith('/rest/v1/') || !(table in rows)) return json(res, 404, { code: 'missing' });
  if (table === 'notes' && req.method === 'GET') {
    if (readMode === 'error') return json(res, 503, { code: 'fixture_workspace_unavailable' });
    if (readMode === 'slow') await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  const selected = (row) => [...url.searchParams].every(([key, value]) =>
    value.startsWith('eq.') ? String(row[key]) === value.slice(3)
      : value.startsWith('in.') ? value.slice(4, -1).split(',').includes(String(row[key])) : true);
  const represent = req.headers.prefer?.includes('return=representation');
  let result;
  if (req.method === 'GET') {
    result = rows[table].filter(selected);
  } else if (req.method === 'POST') {
    const input = await request().json();
    const conflict = url.searchParams.get('on_conflict')?.split(',') ?? ['id'];
    const existing = rows[table].find((row) => conflict.every((key) => row[key] === input[key]));
    const time = new Date().toISOString();
    if (existing) {
      if (!req.headers.prefer?.includes('ignore-duplicates')) Object.assign(existing, input, { updated_at: time });
      result = [existing];
    } else {
      const item = { id: randomUUID(), user_id: owner.id, created_at: time, updated_at: time, ...defaults[table], ...input };
      if (table === 'recordings') item.storage_path = owner.id + '/' + item.id;
      rows[table].unshift(item);
      result = [item];
    }
  } else if (req.method === 'PATCH') {
    const updates = await request().json();
    result = rows[table].filter(selected);
    for (const item of result) {
      Object.assign(item, updates, { updated_at: new Date().toISOString() });
      if (table === 'notes') item.revision++;
    }
  } else if (req.method === 'DELETE') {
    rows[table] = rows[table].filter((row) => !selected(row));
    result = [];
  } else return json(res, 405);
  if (req.method !== 'GET' && !represent) return json(res, 204);
  return json(res, 200, req.headers.accept?.startsWith('application/vnd.pgrst.object') ? result[0] : result);
}
createServer((req, res) => handle(req, res).catch((error) => {
  console.error('Fixture error:', error.message);
  json(res, 500, { code: 'fixture_error' });
})).listen(8198, '127.0.0.1', () => console.log('Synthetic HelpNote API available on 127.0.0.1:8198'));
