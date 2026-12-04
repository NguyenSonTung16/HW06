#!/usr/bin/env node
// Gộp các batch test case (mỗi kỹ thuật một batch) và CẤP id tự động, bỏ case trùng.
// Dùng: node scripts/merge-testcases.mjs --api-letter B --out generated.json [--base existing.json] batch1.json batch2.json ...
// - Case chưa có id hoặc id trùng/không đúng chữ cái API -> cấp id mới <chữ cái>-<kỹ thuật>-<nn> (nn tiếp theo số lớn nhất hiện có).
// - Case trùng chữ ký (api, kỹ thuật, request, setup, mã mong đợi) bị bỏ và báo cảnh báo.
import fs from 'node:fs';
import { validateTestcases } from './validate-testcases.mjs';

const sigOf = (c) => JSON.stringify([c.api, c.technique, c.request, c.setup ?? [], c.expected?.status]);

export function mergeTestcases(base, batches, letter) {
  const out = [...base];
  const warnings = [];
  const seenSig = new Map(out.map((c) => [sigOf(c), c.id]));
  const used = new Set(out.map((c) => c.id));
  const maxN = {};
  for (const c of out) { const m = c.id?.match(/^[A-C]-([A-Z]+)-(\d+)$/); if (m) maxN[m[1]] = Math.max(maxN[m[1]] ?? 0, Number(m[2])); }
  for (const raw of batches.flat()) {
    const c = { ...raw };
    const sig = sigOf(c);
    if (seenSig.has(sig)) { warnings.push(`Bỏ case trùng "${c.title}" (giống ${seenSig.get(sig)})`); continue; }
    const valid = c.id && c.id.startsWith(`${letter}-`) && !used.has(c.id);
    if (!valid) {
      if (c.id) warnings.push(`Cấp lại id cho "${c.title}" (id cũ ${c.id} trùng hoặc sai chữ cái API)`);
      const n = (maxN[c.technique] ?? 0) + 1; maxN[c.technique] = n;
      c.id = `${letter}-${c.technique}-${String(n).padStart(2, '0')}`;
    } else {
      const m = c.id.match(/^[A-C]-([A-Z]+)-(\d+)$/); if (m) maxN[m[1]] = Math.max(maxN[m[1]] ?? 0, Number(m[2]));
    }
    used.add(c.id); seenSig.set(sig, c.id); out.push(c);
  }
  return { cases: out, warnings };
}

if (process.argv[1]?.endsWith('merge-testcases.mjs')) {
  const a = process.argv.slice(2);
  const val = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  const letter = val('--api-letter'); const out = val('--out'); const baseFile = val('--base');
  const files = a.filter((x, i) => !x.startsWith('--') && !['--api-letter', '--out', '--base'].includes(a[i - 1]));
  if (!letter || !/^[A-C]$/.test(letter) || !out || !files.length) { console.error('Usage: node merge-testcases.mjs --api-letter A|B|C --out file.json [--base existing.json] batch1.json batch2.json ...'); process.exit(2); }
  const base = baseFile && fs.existsSync(baseFile) ? JSON.parse(fs.readFileSync(baseFile, 'utf8')) : [];
  const batches = files.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
  const pre = validateTestcases(batches.flat(), { idOptional: true });
  if (pre.length) { console.error('Batch không hợp lệ:\n' + pre.join('\n')); process.exit(1); }
  const { cases, warnings } = mergeTestcases(base, batches, letter);
  warnings.forEach((w) => console.warn('! ' + w));
  const errs = validateTestcases(cases);
  if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
  fs.writeFileSync(out, JSON.stringify(cases, null, 2) + '\n');
  console.log(`Đã ghi ${cases.length} case vào ${out} (${cases.length - base.length} mới)`);
}
