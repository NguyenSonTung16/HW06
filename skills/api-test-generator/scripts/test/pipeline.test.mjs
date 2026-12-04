import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateTestcases, parseMinTech } from '../validate-testcases.mjs';
import { mergeTestcases } from '../merge-testcases.mjs';
import { buildCollection } from '../build-collection.mjs';
import { buildWorkbook, parseNewmanResults, triageOf } from '../export-excel.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => JSON.parse(fs.readFileSync(path.join(here, 'fixtures', f), 'utf8'));
const cases = read('sample-cases.json');
const clone = () => JSON.parse(JSON.stringify(cases));
const API_B = 'PUT /api/orders/:id/cancel';

test('validate: fixture đã audit hợp lệ, qua cả cổng audit', () => {
  assert.deepEqual(validateTestcases(cases), []);
  assert.deepEqual(validateTestcases(cases, { requireAudit: true }), []);
});

test('validate: bắt id trùng, thiếu why_ai_missed, verdict thiếu reason/fix', () => {
  const c = clone(); c[1].id = c[0].id; delete c[3].why_ai_missed; c[0].ai_verdict = 'INVALID';
  const errs = validateTestcases(c).join('\n');
  assert.match(errs, /trùng id/); assert.match(errs, /why_ai_missed/); assert.match(errs, /cần reason/); assert.match(errs, /cần fix/);
});

test('validate: bắt sai schema (technique lạ, thiếu expected.status, thiếu requirements)', () => {
  const c = clone(); c[0].technique = 'XYZ'; delete c[1].expected.status; delete c[2].requirements;
  assert.ok(validateTestcases(c).length >= 3);
});

test('validate: truy vết — SEC phải có SEC-xx, ST phải có FR-10', () => {
  const c = clone(); c[2].requirements = ['FR-04']; c[0].requirements = ['SPEC'];
  const errs = validateTestcases(c).join('\n');
  assert.match(errs, /SEC phải truy vết tới một SEC-xx/); assert.match(errs, /ST phải truy vết tới FR-10/);
});

test('cổng audit: case chưa audit hoặc INVALID chưa xử lý bị chặn', () => {
  const c = clone(); c[0].ai_verdict = null; c[2].resolution = undefined; c[4].resolution = undefined;
  const errs = validateTestcases(c, { requireAudit: true }).join('\n');
  assert.match(errs, /chưa audit/); assert.match(errs, /chưa xử lý/);
});

test('cổng audit: case removed không bị đòi audit lại và không tính vào ngưỡng', () => {
  const errs = validateTestcases(cases, { minPerApi: 5 }).join('\n');
  assert.match(errs, new RegExp(`API ${API_B.replace(/[/:]/g, '.')}: có 4 case hiệu lực`));
});

test('ngưỡng tính cho từng API và từng kỹ thuật; ST chỉ áp cho API có trạng thái', () => {
  const opts = { minPerApi: 3, minTech: parseMinTech('EP+BVA=1,SEC=2,ST=2'), stateApis: [API_B] };
  const errs = validateTestcases(cases, opts).join('\n');
  assert.match(errs, /API PUT \/api\/users\/me: có 1 case hiệu lực, cần ít nhất 3/);
  assert.match(errs, /API PUT \/api\/users\/me: kỹ thuật SEC có 0 case/);
  assert.doesNotMatch(errs, /users\/me: kỹ thuật ST/);
  assert.doesNotMatch(errs, /orders.*: kỹ thuật ST có/);
  assert.match(errs, /orders.*: kỹ thuật EP\+BVA có 0 case/);
});

test('ngưỡng SV tính cho từng API', () => {
  const errs = validateTestcases(cases, { svMinPerApi: 1 }).join('\n');
  assert.doesNotMatch(errs, /orders.*case do SV/); assert.match(errs, /users\/me: có 0 case do SV/);
});

test('known_bug cần bug_triage (và ngược lại); case removed không gắn known_bug', () => {
  const c = clone(); delete c[1].bug_triage; c[4].known_bug = 'BUG-09';
  const errs = validateTestcases(c).join('\n');
  assert.match(errs, /bug_triage/); assert.match(errs, /đã loại không thể gắn known_bug/);
});

test('merge: cấp id tự động theo kỹ thuật, bỏ case trùng, cấp lại id sai', () => {
  const { cases: out, warnings } = mergeTestcases([], [read('batch-ep.json'), read('batch-sec.json')], 'B');
  assert.deepEqual(out.map((c) => c.id), ['B-EP-01', 'B-EP-02', 'B-SEC-01']);
  assert.equal(new Set(out.map((c) => c.id)).size, out.length);
  assert.ok(warnings.some((w) => /trùng/.test(w)));
  assert.ok(warnings.some((w) => /Cấp lại id/.test(w)));
});

test('merge: chạy tiếp trên file có sẵn thì id tiếp nối, không trùng', () => {
  const first = mergeTestcases([], [read('batch-ep.json')], 'B').cases;
  const second = mergeTestcases(first, [read('batch-ep.json')], 'B');
  assert.equal(second.cases.length, first.length);
  const extra = [{ ...read('batch-ep.json')[0], title: 'khác', request: { method: 'PUT', path: '/api/orders/0/cancel', auth: 'user' } }];
  assert.equal(mergeTestcases(first, [extra], 'B').cases.at(-1).id, 'B-EP-03');
});

function allRequests(items, acc = []) { for (const i of items) { if (i.item) allRequests(i.item, acc); else acc.push(i); } return acc; }

test('collection: mọi request (kể cả setup/teardown/fresh) có header X-Student-Id', () => {
  const col = buildCollection(cases, { studentId: '23120399' });
  const reqs = allRequests(col.item);
  assert.ok(reqs.length >= 8);
  for (const r of reqs) assert.ok(r.request.header.some((h) => h.key === 'X-Student-Id' && h.value === '{{studentId}}'), r.name);
  assert.equal(col.variable.find((v) => v.key === 'studentId').value, '23120399');
});

test('collection: case removed bị bỏ; known_bug vào folder known-bugs', () => {
  const col = buildCollection(cases);
  const names = allRequests(col.item).map((r) => r.name);
  assert.ok(!names.some((n) => n.startsWith('B-SEC-03')));
  const kb = col.item.find((f) => f.name === API_B).item.find((i) => i.name === 'known-bugs');
  assert.ok(allRequests(kb.item).some((r) => r.name.startsWith('B-ST-02')));
});

test('collection: setup lưu biến; auth none không gửi Authorization; raw_body giữ nguyên; pre-request in X-Student-Id', () => {
  const col = buildCollection(cases);
  assert.match(col.event[0].script.exec.join('\n'), /console\.log\('X-Student-Id/);
  const reqs = allRequests(col.item);
  assert.match(reqs.find((r) => r.name.startsWith('[setup B-ST-01.1]')).event[0].script.exec.join('\n'), /collectionVariables\.set\("orderId"/);
  assert.ok(!reqs.find((r) => r.name.startsWith('B-SEC-01')).request.header.some((h) => h.key === 'Authorization'));
  assert.equal(reqs.find((r) => r.name.startsWith('B-SEC-02')).request.body.raw, '{bad json');
});

test('collection: fixture fresh_user thêm register+login trước case, teardown chạy sau case', () => {
  const folder = buildCollection(cases).item.find((f) => f.name === 'PUT /api/users/me');
  const names = folder.item.map((i) => i.name);
  assert.match(names[0], /fresh1/); assert.match(names[1], /fresh2/);
  assert.match(names[2], /^A-EP-01/); assert.match(names[3], /^\[teardown A-EP-01\.1\]/);
  const caseReq = folder.item[2].request;
  assert.ok(caseReq.header.some((h) => h.key === 'Authorization' && h.value === 'Bearer {{tokenFresh}}'));
});

const fakeReport = { run: { executions: [
  { item: { name: 'B-ST-01 x' }, response: { code: 200 }, assertions: [{ assertion: 'a' }] },
  { item: { name: 'B-ST-02 y' }, response: { code: 200 }, assertions: [{ assertion: 'a', error: { message: 'bad' } }] },
  { item: { name: '[setup B-ST-02.1] POST' }, response: { code: 200 }, assertions: [] },
  { item: { name: 'B-SEC-01 z' }, response: { code: 500 }, assertions: [{ assertion: 'a', error: { message: 'bad' } }] },
] } };

test('excel: đọc kết quả Newman, phân loại đúng', () => {
  const res = parseNewmanResults(fakeReport);
  assert.equal(res.size, 3);
  assert.equal(triageOf(cases[0], res.get('B-ST-01')), 'OK');
  assert.match(triageOf(cases[1], res.get('B-ST-02')), /Bug đã xác nhận \(BUG-01\)/);
  assert.match(triageOf(cases[2], res.get('B-SEC-01')), /FAIL chưa phân loại/);
  const lech = { ...cases[1] }; assert.match(triageOf(lech, { result: 'PASS' }), /LỆCH/);
});

test('excel: 3 sheet, Summary đếm đúng, cột kết quả và Traceability', async () => {
  const res = parseNewmanResults(fakeReport);
  const wb = await buildWorkbook(cases, res);
  assert.deepEqual(wb.worksheets.map((s) => s.name), ['TestCases', 'Summary', 'Traceability']);
  assert.equal(wb.getWorksheet('TestCases').rowCount, cases.length + 1);
  const rows = {}; wb.getWorksheet('Summary').eachRow((r) => { rows[r.getCell(1).value] = r.getCell(2).value; });
  assert.equal(rows['Case hiệu lực (chạy được)'], 5);
  assert.equal(rows['Case đã loại sau audit (removed)'], 1);
  assert.equal(rows['Bug đã xác nhận (known_bug)'], 1);
  assert.equal(rows['FAIL chưa phân loại (cần triage)'], 1);
  assert.equal(rows['Case hiệu lực chưa có kết quả chạy'], 2);
  const trace = []; wb.getWorksheet('Traceability').eachRow((r) => trace.push(r.values.slice(1).join('|')));
  assert.ok(trace.some((t) => t.startsWith(`${API_B}|FR-10|2|`)));
});

test('rerun-check: phát hiện case đổi kết quả giữa hai lần chạy', async () => {
  const { diffRuns } = await import('../rerun-check.mjs');
  const r1 = parseNewmanResults(fakeReport);
  const r2 = new Map(r1); r2.set('B-ST-01', { actual: 400, result: 'FAIL' });
  assert.deepEqual(diffRuns(r1, r1), []);
  assert.deepEqual(diffRuns(r1, r2), ['B-ST-01: lần 1 PASS, lần 2 FAIL']);
});
