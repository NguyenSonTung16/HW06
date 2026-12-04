#!/usr/bin/env node
// Test case JSON -> Excel (sheet "TestCases" + "Summary").
// Dùng: node scripts/export-excel.mjs --cases a.json [--cases b.json] --out testcases.xlsx
import fs from 'node:fs';
import ExcelJS from 'exceljs';

const COLS = [
  ['ID', 'id', 10], ['API', 'api', 28], ['Kỹ thuật', 'technique', 10], ['Yêu cầu', 'requirement', 10],
  ['Tiêu đề', 'title', 44], ['Phân vùng/Biên', 'partition', 30], ['Điều kiện tiên quyết', 'precondition', 34],
  ['Request', '_request', 44], ['Mã mong đợi', '_status', 10], ['Kết quả mong đợi', '_expected', 36],
  ['Nguồn', 'source', 8], ['Verdict', 'ai_verdict', 12], ['Lý do', 'reason', 36], ['Bản sửa', 'fix', 36],
  ['Vì sao AI sót', 'why_ai_missed', 36], ['Bug đã biết', 'known_bug', 12],
];

function cell(c, key) {
  switch (key) {
    case '_request': {
      const r = c.request; const body = r.raw_body ?? (r.body !== undefined ? JSON.stringify(r.body) : '');
      return `${r.method} ${r.path} [auth: ${r.auth ?? 'user'}]${body ? '\n' + body : ''}`;
    }
    case '_status': return c.expected.status;
    case '_expected': return [c.expected.body_match ? JSON.stringify(c.expected.body_match) : '', c.expected.schema ? '(kèm schema)' : '', c.expected.note ?? ''].filter(Boolean).join('\n');
    default: return c[key] ?? '';
  }
}

export async function buildWorkbook(cases) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('TestCases');
  ws.columns = COLS.map(([header, key, width]) => ({ header, key, width }));
  ws.getRow(1).font = { bold: true };
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  for (const c of cases) {
    const row = ws.addRow(Object.fromEntries(COLS.map(([, key]) => [key, cell(c, key)])));
    row.alignment = { vertical: 'top', wrapText: true };
  }
  ws.autoFilter = { from: 'A1', to: { row: 1, column: COLS.length } };

  const sm = wb.addWorksheet('Summary');
  const count = (f) => cases.filter(f).length;
  sm.addRow(['Chỉ số', 'Giá trị']).font = { bold: true };
  sm.addRow(['Tổng số test case', cases.length]);
  for (const t of ['EP', 'BVA', 'ST', 'SEC', 'SCHEMA', 'OTHER']) sm.addRow([`Kỹ thuật ${t}`, count((c) => c.technique === t)]);
  sm.addRow(['Do AI sinh', count((c) => c.source === 'AI')]);
  sm.addRow(['Do SV bổ sung', count((c) => c.source === 'SV')]);
  for (const v of ['VALID', 'INVALID', 'INCOMPLETE']) sm.addRow([`Verdict ${v}`, count((c) => c.ai_verdict === v)]);
  sm.addRow(['Chưa audit', count((c) => !c.ai_verdict)]);
  sm.addRow(['Case dự kiến fail (bug đã biết)', count((c) => c.known_bug)]);
  sm.addRow([]);
  sm.addRow(['Theo API', 'Số case']).font = { bold: true };
  for (const api of [...new Set(cases.map((c) => c.api))]) sm.addRow([api, count((c) => c.api === api)]);
  sm.columns = [{ width: 38 }, { width: 14 }];
  return wb;
}

if (process.argv[1]?.endsWith('export-excel.mjs')) {
  const a = process.argv.slice(2);
  const files = a.flatMap((x, i) => (x === '--cases' ? [a[i + 1]] : []));
  const oi = a.indexOf('--out'); const out = oi >= 0 ? a[oi + 1] : null;
  if (!files.length || !out) { console.error('Usage: node export-excel.mjs --cases a.json [--cases b.json] --out testcases.xlsx'); process.exit(2); }
  const cases = files.flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
  const wb = await buildWorkbook(cases);
  await wb.xlsx.writeFile(out);
  console.log(`Đã ghi ${cases.length} case vào ${out}`);
}
