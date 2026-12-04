#!/usr/bin/env node
// Test case JSON (+ kết quả Newman) -> Excel: sheet TestCases, Summary, Traceability.
// Dùng: node scripts/export-excel.mjs --cases a.json [--cases b.json] --out testcases.xlsx [--results newman.json]
// --results là file xuất từ: newman run ... -r json --reporter-json-export newman.json
import fs from 'node:fs';
import ExcelJS from 'exceljs';

const COLS = [
  ['ID', 'id', 10], ['API', 'api', 28], ['Kỹ thuật', 'technique', 10], ['FR/SEC', '_reqs', 14], ['Mục spec', 'spec_ref', 9],
  ['Tiêu đề', 'title', 44], ['Phân vùng/Biên', 'partition', 30], ['Điều kiện tiên quyết', 'precondition', 34],
  ['Request', '_request', 44], ['Mã mong đợi', '_status', 10], ['Kết quả mong đợi', '_expected', 36],
  ['Nguồn', 'source', 8], ['Verdict', 'ai_verdict', 12], ['Xử lý', 'resolution', 10], ['Lý do', 'reason', 36], ['Bản sửa', 'fix', 36],
  ['Vì sao AI sót', 'why_ai_missed', 36], ['Bug đã biết', 'known_bug', 12],
  ['Mã thực tế', '_actual', 10], ['Kết quả chạy', '_result', 12], ['Phân loại', '_triage', 28],
];

// Trích kết quả từng case từ báo cáo JSON của Newman (khớp theo tên request bắt đầu bằng "<id> ").
export function parseNewmanResults(report) {
  const out = new Map();
  const execs = report?.run?.executions ?? [];
  for (const ex of execs) {
    const name = ex.item?.name ?? '';
    const m = name.match(/^([A-C]-[A-Z]+-\d+) /);
    if (!m) continue;
    const failed = (ex.assertions ?? []).some((a) => a.error);
    out.set(m[1], { actual: ex.response?.code ?? null, result: failed ? 'FAIL' : 'PASS' });
  }
  return out;
}

export function triageOf(c, run) {
  if (!run) return '';
  if (c.known_bug) return run.result === 'FAIL' ? `Bug đã xác nhận (${c.known_bug})` : `LỆCH: ${c.known_bug} nhưng chạy PASS`;
  return run.result === 'FAIL' ? 'FAIL chưa phân loại: cần triage' : 'OK';
}

function cell(c, key, run) {
  switch (key) {
    case '_reqs': return (c.requirements ?? []).join(', ');
    case '_request': {
      const r = c.request; const body = r.raw_body ?? (r.body !== undefined ? JSON.stringify(r.body) : '');
      return `${r.method} ${r.path} [auth: ${r.auth ?? 'user'}]${body ? '\n' + body : ''}`;
    }
    case '_status': return c.expected.status ?? `< ${c.expected.status_max}`;
    case '_expected': return [c.expected.body_match ? JSON.stringify(c.expected.body_match) : '', c.expected.schema ? '(kèm schema)' : '', c.expected.note ?? ''].filter(Boolean).join('\n');
    case '_actual': return run?.actual ?? '';
    case '_result': return run?.result ?? '';
    case '_triage': return triageOf(c, run);
    default: return c[key] ?? '';
  }
}

export async function buildWorkbook(cases, results = new Map()) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('TestCases');
  ws.columns = COLS.map(([header, key, width]) => ({ header, key, width }));
  ws.getRow(1).font = { bold: true };
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  for (const c of cases) {
    const row = ws.addRow(Object.fromEntries(COLS.map(([, key]) => [key, cell(c, key, results.get(c.id))])));
    row.alignment = { vertical: 'top', wrapText: true };
  }
  ws.autoFilter = { from: 'A1', to: { row: 1, column: COLS.length } };

  const sm = wb.addWorksheet('Summary');
  const act = cases.filter((c) => c.resolution !== 'removed');
  const count = (f, list = cases) => list.filter(f).length;
  sm.addRow(['Chỉ số', 'Giá trị']).font = { bold: true };
  sm.addRow(['Tổng số test case (cả case đã loại)', cases.length]);
  sm.addRow(['Case hiệu lực (chạy được)', act.length]);
  sm.addRow(['Case đã loại sau audit (removed)', cases.length - act.length]);
  for (const t of ['EP', 'BVA', 'ST', 'SEC', 'SCHEMA', 'OTHER']) sm.addRow([`Kỹ thuật ${t} (hiệu lực)`, count((c) => c.technique === t, act)]);
  sm.addRow(['Do AI sinh', count((c) => c.source === 'AI')]);
  sm.addRow(['Do SV bổ sung', count((c) => c.source === 'SV')]);
  for (const v of ['VALID', 'INVALID', 'INCOMPLETE']) sm.addRow([`Verdict ${v}`, count((c) => c.ai_verdict === v)]);
  sm.addRow(['Chưa audit', count((c) => !c.ai_verdict)]);
  sm.addRow(['Bug đã xác nhận (known_bug)', count((c) => c.known_bug)]);
  if (results.size) {
    sm.addRow(['Có kết quả chạy', results.size]);
    sm.addRow(['PASS', [...results.values()].filter((r) => r.result === 'PASS').length]);
    sm.addRow(['FAIL', [...results.values()].filter((r) => r.result === 'FAIL').length]);
    sm.addRow(['FAIL chưa phân loại (cần triage)', count((c) => triageOf(c, results.get(c.id)).startsWith('FAIL chưa'), act)]);
    sm.addRow(['Lệch known_bug nhưng chạy PASS', count((c) => triageOf(c, results.get(c.id)).startsWith('LỆCH'), act)]);
    sm.addRow(['Case hiệu lực chưa có kết quả chạy', count((c) => !results.has(c.id), act)]);
  }
  sm.addRow([]);
  sm.addRow(['Theo API (hiệu lực)', 'Số case']).font = { bold: true };
  for (const api of [...new Set(cases.map((c) => c.api))]) sm.addRow([api, count((c) => c.api === api, act)]);
  sm.columns = [{ width: 40 }, { width: 14 }];

  const tr = wb.addWorksheet('Traceability');
  tr.addRow(['API', 'Yêu cầu', 'Số case hiệu lực', 'Mã case']).font = { bold: true };
  const apis = [...new Set(cases.map((c) => c.api))];
  for (const api of apis) {
    const reqs = [...new Set(act.filter((c) => c.api === api).flatMap((c) => c.requirements ?? []))].sort();
    for (const r of reqs) {
      const ids = act.filter((c) => c.api === api && (c.requirements ?? []).includes(r)).map((c) => c.id);
      tr.addRow([api, r, ids.length, ids.join(', ')]);
    }
  }
  tr.columns = [{ width: 30 }, { width: 12 }, { width: 16 }, { width: 90 }];
  return wb;
}

if (process.argv[1]?.endsWith('export-excel.mjs')) {
  const a = process.argv.slice(2);
  const files = a.flatMap((x, i) => (x === '--cases' ? [a[i + 1]] : []));
  const val = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  const out = val('--out'); const resFile = val('--results');
  if (!files.length || !out) { console.error('Usage: node export-excel.mjs --cases a.json [--cases b.json] --out testcases.xlsx [--results newman.json]'); process.exit(2); }
  const cases = files.flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
  const results = resFile ? parseNewmanResults(JSON.parse(fs.readFileSync(resFile, 'utf8'))) : new Map();
  const wb = await buildWorkbook(cases, results);
  await wb.xlsx.writeFile(out);
  console.log(`Đã ghi ${cases.length} case vào ${out}${resFile ? ` (kèm kết quả chạy của ${results.size} case)` : ''}`);
}
