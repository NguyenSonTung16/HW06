import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateTestcases } from '../validate-testcases.mjs';
import { buildCollection } from '../build-collection.mjs';
import { buildWorkbook } from '../export-excel.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const cases = JSON.parse(fs.readFileSync(path.join(here, 'fixtures', 'sample-cases.json'), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(cases));

test('validate: fixture hợp lệ', () => assert.deepEqual(validateTestcases(cases), []));

test('validate: bắt id trùng, thiếu why_ai_missed, verdict thiếu reason/fix, thiếu số lượng', () => {
  const c = clone(); c[1].id = c[0].id; delete c[3].why_ai_missed; c[0].ai_verdict = 'INVALID';
  const errs = validateTestcases(c, { min: 35, svMin: 5 }).join('\n');
  assert.match(errs, /trùng id/); assert.match(errs, /why_ai_missed/); assert.match(errs, /cần reason/); assert.match(errs, /cần fix/);
  assert.match(errs, /ít nhất 35/); assert.match(errs, /ít nhất 5/);
});

test('validate: bắt sai schema (technique lạ, thiếu expected.status)', () => {
  const c = clone(); c[0].technique = 'XYZ'; delete c[1].expected.status;
  assert.ok(validateTestcases(c).length >= 2);
});

function allRequests(items, acc = []) { for (const i of items) { if (i.item) allRequests(i.item, acc); else acc.push(i); } return acc; }

test('collection: mọi request có header X-Student-Id', () => {
  const col = buildCollection(cases, { studentId: '23120399' });
  const reqs = allRequests(col.item);
  assert.ok(reqs.length >= 4);
  for (const r of reqs) assert.ok(r.request.header.some((h) => h.key === 'X-Student-Id' && h.value === '{{studentId}}'), r.name);
  assert.equal(col.variable.find((v) => v.key === 'studentId').value, '23120399');
});

test('collection: pre-request in console X-Student-Id; case known_bug nằm trong folder known-bugs', () => {
  const col = buildCollection(cases);
  assert.match(col.event[0].script.exec.join('\n'), /console\.log\('X-Student-Id/);
  const folder = col.item[0];
  const kb = folder.item.find((i) => i.name === 'known-bugs');
  assert.ok(kb);
  assert.ok(allRequests(kb.item).some((r) => r.name.startsWith('B-ST-02')));
  assert.ok(!folder.item.filter((i) => !i.item).some((r) => r.name.startsWith('B-ST-02')));
});

test('collection: setup có lưu biến và kiểm status; auth none không gửi Authorization; raw_body giữ nguyên', () => {
  const reqs = allRequests(buildCollection(cases).item);
  const setup = reqs.find((r) => r.name.startsWith('[setup B-ST-01.1]'));
  assert.match(setup.event[0].script.exec.join('\n'), /collectionVariables\.set\("orderId"/);
  const noauth = reqs.find((r) => r.name.startsWith('B-SEC-01'));
  assert.ok(!noauth.request.header.some((h) => h.key === 'Authorization'));
  assert.match(noauth.event[0].script.exec.join('\n'), /jsonSchema/);
  assert.equal(reqs.find((r) => r.name.startsWith('B-SEC-02')).request.body.raw, '{bad json');
});

test('excel: 2 sheet, đủ hàng, summary đếm đúng', async () => {
  const wb = await buildWorkbook(cases);
  assert.deepEqual(wb.worksheets.map((s) => s.name), ['TestCases', 'Summary']);
  assert.equal(wb.getWorksheet('TestCases').rowCount, cases.length + 1);
  const rows = {}; wb.getWorksheet('Summary').eachRow((r) => { rows[r.getCell(1).value] = r.getCell(2).value; });
  assert.equal(rows['Tổng số test case'], 4);
  assert.equal(rows['Do SV bổ sung'], 1);
  assert.equal(rows['Case dự kiến fail (bug đã biết)'], 1);
});
