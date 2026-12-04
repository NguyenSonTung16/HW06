#!/usr/bin/env node
// Kiểm file test case theo schemas/testcase.schema.json + các luật nghiệp vụ.
// Dùng: node scripts/validate-testcases.mjs <file.json> [--min 35] [--sv-min 5]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';

const here = path.dirname(fileURLToPath(import.meta.url));
const schema = JSON.parse(fs.readFileSync(path.join(here, '..', 'schemas', 'testcase.schema.json'), 'utf8'));

export function validateTestcases(cases, { min = 0, svMin = 0 } = {}) {
  const errors = [];
  if (!Array.isArray(cases)) return ['File phải là một mảng test case'];
  const ajv = new Ajv({ allErrors: true, strict: false });
  const validate = ajv.compile(schema);
  const ids = new Set();
  cases.forEach((c, i) => {
    if (!validate(c)) for (const e of validate.errors) errors.push(`#${i} (${c?.id ?? '?'}): ${e.instancePath || '/'} ${e.message}`);
    if (c?.id) { if (ids.has(c.id)) errors.push(`#${i}: trùng id ${c.id}`); ids.add(c.id); }
    if (c?.source === 'SV' && !c.why_ai_missed) errors.push(`#${i} (${c.id}): case SV cần why_ai_missed`);
    if (c?.ai_verdict && c.ai_verdict !== 'VALID' && !c.reason) errors.push(`#${i} (${c.id}): verdict ${c.ai_verdict} cần reason`);
    if (c?.ai_verdict && c.ai_verdict !== 'VALID' && !c.fix) errors.push(`#${i} (${c.id}): verdict ${c.ai_verdict} cần fix`);
  });
  if (cases.length < min) errors.push(`Có ${cases.length} case, cần ít nhất ${min}`);
  const sv = cases.filter((c) => c.source === 'SV').length;
  if (sv < svMin) errors.push(`Có ${sv} case do SV bổ sung, cần ít nhất ${svMin}`);
  return errors;
}

if (process.argv[1]?.endsWith('validate-testcases.mjs')) {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--'));
  const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? Number(args[i + 1]) : 0; };
  if (!file) { console.error('Usage: node validate-testcases.mjs <file.json> [--min N] [--sv-min N]'); process.exit(2); }
  const errs = validateTestcases(JSON.parse(fs.readFileSync(file, 'utf8')), { min: opt('--min'), svMin: opt('--sv-min') });
  if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
  console.log('OK: test case hợp lệ');
}
