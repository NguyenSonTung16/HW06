#!/usr/bin/env node
// Kiểm tính độc lập dữ liệu: chạy Newman HAI LẦN liên tiếp trên CÙNG một backend (không reset DB) rồi so kết quả từng case.
// Case nào đổi kết quả giữa hai lần = phụ thuộc/làm hỏng dữ liệu -> phải bổ sung setup riêng (fixture fresh_user, tạo đơn mới) hoặc teardown.
// Dùng: node scripts/rerun-check.mjs --collection collection.json --env env.json [--out-dir reports/rerun]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseNewmanResults } from './export-excel.mjs';

export function diffRuns(r1, r2) {
  const diffs = [];
  for (const id of new Set([...r1.keys(), ...r2.keys()])) {
    const a = r1.get(id)?.result ?? 'MISSING', b = r2.get(id)?.result ?? 'MISSING';
    if (a !== b) diffs.push(`${id}: lần 1 ${a}, lần 2 ${b}`);
  }
  return diffs;
}

if (process.argv[1]?.endsWith('rerun-check.mjs')) {
  const a = process.argv.slice(2);
  const val = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
  const col = val('--collection'), env = val('--env'), dir = val('--out-dir', 'reports/rerun');
  if (!col || !env) { console.error('Usage: node rerun-check.mjs --collection collection.json --env env.json [--out-dir dir]'); process.exit(2); }
  fs.mkdirSync(dir, { recursive: true });
  const results = [1, 2].map((n) => {
    const out = path.join(dir, `run${n}.json`);
    const r = spawnSync('newman', ['run', col, '-e', env, '-r', 'json', '--reporter-json-export', out, '--silent'], { encoding: 'utf8', shell: process.platform === 'win32' });
    if (!fs.existsSync(out)) { console.error(`Newman không tạo được báo cáo lần ${n}:\n${r.stderr || r.stdout}`); process.exit(2); }
    return parseNewmanResults(JSON.parse(fs.readFileSync(out, 'utf8')));
  });
  const diffs = diffRuns(...results);
  if (diffs.length) { console.error('KHÔNG ỔN ĐỊNH giữa hai lần chạy:\n' + diffs.join('\n')); process.exit(1); }
  console.log(`OK: ${results[0].size} case cho kết quả giống nhau ở cả hai lần chạy.`);
}
