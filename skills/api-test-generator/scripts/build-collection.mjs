#!/usr/bin/env node
// Test case JSON -> Postman Collection v2.1 (+ environment mẫu).
// CHẶN build nếu audit chưa xong (mọi case hiệu lực phải có ai_verdict; INVALID/INCOMPLETE phải có resolution). Case resolution=removed bị bỏ.
// Cờ --skip-audit-gate chỉ để chạy thử công cụ; collection sinh ra KHÔNG dùng để nộp.
// Dùng: node scripts/build-collection.mjs --cases a.json --cases b.json --out collection.json [--env-out env.json] [--student-id 23120399] [--name "HW06 API Tests"]
// Mỗi API = một folder; case có known_bug nằm trong folder con "known-bugs" (CI bỏ qua folder này).
import fs from 'node:fs';
import { validateTestcases, active } from './validate-testcases.mjs';

const AUTH_VAR = { user: '{{tokenUser}}', admin: '{{tokenAdmin}}', invalid: 'invalid.token.value', forged_admin: '{{tokenForged}}', fresh: '{{tokenFresh}}' };

const COLLECTION_PREREQUEST = `// Chạy trước MỖI request: in X-Student-Id ra console (bằng chứng chụp màn hình) và chuẩn bị token.
const studentId = pm.collectionVariables.get('studentId');
console.log('X-Student-Id: ' + studentId + ' | ' + pm.info.requestName);

function login(email, password, key, cb) {
  if (pm.collectionVariables.get(key)) return cb();
  pm.sendRequest({
    url: pm.variables.get('baseUrl') + '/api/login',
    method: 'POST',
    header: { 'Content-Type': 'application/json', 'X-Student-Id': studentId },
    body: { mode: 'raw', raw: JSON.stringify({ email: email, password: password }) }
  }, function (err, res) {
    if (!err && res.code === 200) pm.collectionVariables.set(key, res.json().token);
    cb();
  });
}

const cjs = require('crypto-js');
function b64url(wa) {
  return cjs.enc.Base64.stringify(wa).replace(/=+$/, '').replace(/\\+/g, '-').replace(/\\//g, '_');
}
function forge(payload, secret) {
  const h = b64url(cjs.enc.Utf8.parse(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const p = b64url(cjs.enc.Utf8.parse(JSON.stringify(payload)));
  const sig = b64url(cjs.HmacSHA256(h + '.' + p, secret));
  return h + '.' + p + '.' + sig;
}
if (!pm.collectionVariables.get('tokenForged')) {
  pm.collectionVariables.set('tokenForged', forge({ id: 999999, role: 'admin' }, pm.collectionVariables.get('jwtSecret')));
}
login(pm.collectionVariables.get('userEmail'), pm.collectionVariables.get('userPassword'), 'tokenUser', function () {
  login(pm.collectionVariables.get('adminEmail'), pm.collectionVariables.get('adminPassword'), 'tokenAdmin', function () {});
});
`;

function headersFor(step) {
  const h = [
    { key: 'X-Student-Id', value: '{{studentId}}' },
  ];
  const hasBody = step.raw_body !== undefined || step.body !== undefined;
  if (hasBody) h.push({ key: 'Content-Type', value: 'application/json' });
  const auth = step.auth ?? 'user';
  if (auth !== 'none') h.push({ key: 'Authorization', value: `Bearer ${AUTH_VAR[auth]}` });
  for (const [k, v] of Object.entries(step.headers ?? {})) h.push({ key: k, value: v });
  return h;
}

function toRequest(step) {
  const req = {
    method: step.method,
    header: headersFor(step),
    url: { raw: `{{baseUrl}}${step.path}`, host: ['{{baseUrl}}'], path: step.path.replace(/^\//, '').split('/') },
  };
  if (step.raw_body !== undefined) req.body = { mode: 'raw', raw: step.raw_body };
  else if (step.body !== undefined) req.body = { mode: 'raw', raw: JSON.stringify(step.body, null, 2) };
  return req;
}

function lines(...ls) { return ls.filter((l) => l !== null); }

function saveScript(save) {
  if (!save) return [];
  const out = ['const body = pm.response.json();'];
  for (const [name, p] of Object.entries(save)) {
    out.push(`pm.collectionVariables.set(${JSON.stringify(name)}, String(${p.split('.').map((k) => `[${JSON.stringify(k)}]`).reduce((a, k) => a + k, 'body')}));`);
  }
  return out;
}

function setupItem(c, step, n) {
  const script = lines(
    step.expect_status ? `pm.test('setup ${n}: status ${step.expect_status}', function () { pm.response.to.have.status(${step.expect_status}); });` : null,
    ...saveScript(step.save),
  );
  return {
    name: `[setup ${c.id}.${n}] ${step.method} ${step.path}`,
    request: toRequest(step),
    event: script.length ? [{ listen: 'test', script: { type: 'text/javascript', exec: script } }] : [],
  };
}

const FRESH_SETUP = [
  { name: 'fresh-user register', request: { method: 'POST', header: [{ key: 'X-Student-Id', value: '{{studentId}}' }, { key: 'Content-Type', value: 'application/json' }],
      body: { mode: 'raw', raw: JSON.stringify({ name: 'Fresh User', email: '{{freshEmail}}', password: 'Fresh1234!' }, null, 2) },
      url: { raw: '{{baseUrl}}/api/register', host: ['{{baseUrl}}'], path: ['api', 'register'] } },
    pre: ["pm.collectionVariables.set('freshEmail', 'fresh' + Date.now() + Math.floor(Math.random() * 1e6) + '@test.com');"],
    test: ["pm.test('fresh-user register 200', function () { pm.response.to.have.status(200); });"] },
  { name: 'fresh-user login', request: { method: 'POST', header: [{ key: 'X-Student-Id', value: '{{studentId}}' }, { key: 'Content-Type', value: 'application/json' }],
      body: { mode: 'raw', raw: JSON.stringify({ email: '{{freshEmail}}', password: 'Fresh1234!' }, null, 2) },
      url: { raw: '{{baseUrl}}/api/login', host: ['{{baseUrl}}'], path: ['api', 'login'] } },
    test: ["pm.test('fresh-user login 200', function () { pm.response.to.have.status(200); });", "pm.collectionVariables.set('tokenFresh', pm.response.json().token);"] },
];

function freshItems(c) {
  return FRESH_SETUP.map((f, i) => ({
    name: `[setup ${c.id}.fresh${i + 1}] ${f.name}`,
    request: f.request,
    event: [
      ...(f.pre ? [{ listen: 'prerequest', script: { type: 'text/javascript', exec: f.pre } }] : []),
      { listen: 'test', script: { type: 'text/javascript', exec: f.test } },
    ],
  }));
}

function teardownItem(c, step, n) {
  return { name: `[teardown ${c.id}.${n}] ${step.method} ${step.path}`, request: toRequest(step), event: [] };
}

function caseItem(c) {
  const e = c.expected;
  const t = [e.status !== undefined
    ? `pm.test('${c.id}: status ${e.status}', function () { pm.response.to.have.status(${e.status}); });`
    : `pm.test('${c.id}: status < ${e.status_max}', function () { pm.expect(pm.response.code).to.be.below(${e.status_max}); });`];
  if (e.body_match) {
    t.push(`pm.test('${c.id}: body khớp', function () {`, '  const j = pm.response.json();');
    for (const [k, v] of Object.entries(e.body_match)) t.push(`  pm.expect(j[${JSON.stringify(k)}]).to.eql(${JSON.stringify(v)});`);
    t.push('});');
  }
  if (e.schema) t.push(`pm.test('${c.id}: schema phản hồi', function () { pm.response.to.have.jsonSchema(${JSON.stringify(e.schema)}); });`);
  return {
    name: `${c.id} ${c.title}`,
    request: toRequest(c.request),
    event: [{ listen: 'test', script: { type: 'text/javascript', exec: t } }],
  };
}

export function buildCollection(allCases, { studentId = '23120399', name = 'HW06 API Tests' } = {}) {
  const cases = allCases.filter(active);
  const byApi = new Map();
  for (const c of cases) { if (!byApi.has(c.api)) byApi.set(c.api, []); byApi.get(c.api).push(c); }
  const folders = [];
  for (const [api, list] of byApi) {
    const normal = [], bugs = [];
    for (const c of list) {
      const items = [
        ...(c.fixture === 'fresh_user' ? freshItems(c) : []),
        ...(c.setup ?? []).map((s, i) => setupItem(c, s, i + 1)),
        caseItem(c),
        ...(c.teardown ?? []).map((s, i) => teardownItem(c, s, i + 1)),
      ];
      (c.known_bug ? bugs : normal).push(...items);
    }
    const item = [...normal];
    if (bugs.length) item.push({ name: 'known-bugs', item: bugs });
    folders.push({ name: api, item });
  }
  return {
    info: { name, schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
    event: [{ listen: 'prerequest', script: { type: 'text/javascript', exec: COLLECTION_PREREQUEST.split('\n') } }],
    variable: [
      { key: 'studentId', value: studentId },
      { key: 'userEmail', value: 'test@eshop.com' },
      { key: 'userPassword', value: 'Test1234!' },
      { key: 'adminEmail', value: 'admin@eshop.com' },
      { key: 'adminPassword', value: 'Admin123!' },
      { key: 'jwtSecret', value: 'super_secret_key_that_should_not_be_here' },
    ],
    item: folders,
  };
}

export function buildEnvironment(name, baseUrl) {
  return { name, values: [{ key: 'baseUrl', value: baseUrl, type: 'default', enabled: true }], _postman_variable_scope: 'environment' };
}

if (process.argv[1]?.endsWith('build-collection.mjs')) {
  const a = process.argv.slice(2);
  const get = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
  const files = a.flatMap((x, i) => (x === '--cases' ? [a[i + 1]] : []));
  const out = get('--out');
  if (!files.length || !out) { console.error('Usage: node build-collection.mjs --cases a.json [--cases b.json] --out collection.json [--env-out env.json] [--student-id ID] [--name NAME] [--skip-audit-gate]'); process.exit(2); }
  const cases = files.flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
  const skip = a.includes('--skip-audit-gate');
  const errs = validateTestcases(cases, { requireAudit: !skip });
  if (skip) console.warn('! --skip-audit-gate: bỏ qua kiểm audit. Collection này CHỈ để thử công cụ, không dùng để nộp.');
  if (errs.length) { console.error('Test case không hợp lệ hoặc chưa audit xong:\n' + errs.join('\n')); process.exit(1); }
  fs.writeFileSync(out, JSON.stringify(buildCollection(cases, { studentId: get('--student-id', '23120399'), name: get('--name', 'HW06 API Tests') }), null, 2) + '\n');
  console.log(`Đã ghi collection (${cases.filter(active).length} case hiệu lực) vào ${out}`);
  const envOut = get('--env-out');
  if (envOut) { fs.writeFileSync(envOut, JSON.stringify(buildEnvironment(get('--env-name', 'local'), get('--base-url', 'http://localhost:3000')), null, 2) + '\n'); console.log(`Đã ghi environment vào ${envOut}`); }
}
