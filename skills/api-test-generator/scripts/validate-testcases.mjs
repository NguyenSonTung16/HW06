#!/usr/bin/env node
// Kiểm test case theo schemas/testcase.schema.json + luật nghiệp vụ.
// Dùng: node scripts/validate-testcases.mjs <file.json> [<file2.json> ...]
//        [--min-per-api 35] [--min-tech "EP+BVA=8,SEC=8,SCHEMA=3,ST=6"] [--state-apis "PUT /a;PUT /b"]
//        [--sv-min-per-api 5] [--require-audit]
// Ngưỡng tính CHO TỪNG API, trên các case còn hiệu lực (resolution != removed).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';

const here = path.dirname(fileURLToPath(import.meta.url));
const schema = JSON.parse(fs.readFileSync(path.join(here, '..', 'schemas', 'testcase.schema.json'), 'utf8'));

export const active = (c) => c.resolution !== 'removed';

export function parseMinTech(text) {
  const out = {};
  for (const part of (text || '').split(',').map((s) => s.trim()).filter(Boolean)) {
    const [k, v] = part.split('=');
    out[k.trim()] = Number(v);
  }
  return out;
}

export function validateTestcases(cases, opts = {}) {
  const { minPerApi = 0, minTech = {}, stateApis = [], svMinPerApi = 0, requireAudit = false, idOptional = false } = opts;
  const errors = [];
  if (!Array.isArray(cases)) return ['File phải là một mảng test case'];
  const ajv = new Ajv({ allErrors: true, strict: false });
  const sch = idOptional ? { ...schema, required: schema.required.filter((r) => r !== 'id') } : schema;
  const validate = ajv.compile(sch);
  const ids = new Set();
  cases.forEach((c, i) => {
    const tag = `#${i} (${c?.id ?? '?'})`;
    if (!validate(c)) for (const e of validate.errors) errors.push(`${tag}: ${e.instancePath || '/'} ${e.message}`);
    if (c?.id) { if (ids.has(c.id)) errors.push(`${tag}: trùng id ${c.id}`); ids.add(c.id); }
    if (c?.source === 'SV' && !c.why_ai_missed) errors.push(`${tag}: case SV cần why_ai_missed`);
    if (c?.source === 'AI' && c.why_ai_missed) errors.push(`${tag}: case AI không có why_ai_missed`);
    const reqs = c?.requirements ?? [];
    if (c?.technique === 'SEC' && !reqs.some((r) => r.startsWith('SEC-'))) errors.push(`${tag}: case SEC phải truy vết tới một SEC-xx`);
    if (c?.technique === 'ST' && !reqs.includes('FR-10')) errors.push(`${tag}: case ST phải truy vết tới FR-10`);
    if (c?.ai_verdict && c.ai_verdict !== 'VALID') {
      if (!c.reason) errors.push(`${tag}: verdict ${c.ai_verdict} cần reason`);
      if (!c.fix) errors.push(`${tag}: verdict ${c.ai_verdict} cần fix`);
    }
    if (c?.resolution && (!c.ai_verdict || c.ai_verdict === 'VALID')) errors.push(`${tag}: resolution chỉ dùng cho verdict INVALID/INCOMPLETE`);
    if (c?.known_bug && c.resolution === 'removed') errors.push(`${tag}: case đã loại không thể gắn known_bug`);
    if (c?.known_bug && c.ai_verdict !== 'VALID' && !(c.resolution === 'fixed')) errors.push(`${tag}: known_bug chỉ gắn cho case đã audit hợp lệ (VALID hoặc đã fixed)`);
    if (requireAudit && active(c)) {
      if (!c.ai_verdict) errors.push(`${tag}: chưa audit (thiếu ai_verdict)`);
      else if (c.ai_verdict !== 'VALID' && !c.resolution) errors.push(`${tag}: verdict ${c.ai_verdict} chưa xử lý (thiếu resolution fixed|removed)`);
    }
  });
  const apis = [...new Set(cases.map((c) => c.api).filter(Boolean))];
  for (const api of apis) {
    const mine = cases.filter((c) => c.api === api && active(c));
    if (minPerApi && mine.length < minPerApi) errors.push(`API ${api}: có ${mine.length} case hiệu lực, cần ít nhất ${minPerApi}`);
    for (const [key, min] of Object.entries(minTech)) {
      if (key === 'ST' && !stateApis.includes(api)) continue;
      const techs = key.split('+');
      const n = mine.filter((c) => techs.includes(c.technique)).length;
      if (n < min) errors.push(`API ${api}: kỹ thuật ${key} có ${n} case, cần ít nhất ${min}`);
    }
    if (svMinPerApi) {
      const sv = mine.filter((c) => c.source === 'SV').length;
      if (sv < svMinPerApi) errors.push(`API ${api}: có ${sv} case do SV bổ sung, cần ít nhất ${svMinPerApi}`);
    }
  }
  return errors;
}

if (process.argv[1]?.endsWith('validate-testcases.mjs')) {
  const args = process.argv.slice(2);
  const val = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
  const valueFlags = ['--min-per-api', '--min-tech', '--state-apis', '--sv-min-per-api'];
  const files = args.filter((a, i) => !a.startsWith('--') && !valueFlags.includes(args[i - 1]));
  if (!files.length) { console.error('Usage: node validate-testcases.mjs <file.json>... [--min-per-api N] [--min-tech "EP+BVA=8,SEC=8"] [--state-apis "A;B"] [--sv-min-per-api N] [--require-audit]'); process.exit(2); }
  const cases = files.flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
  const errs = validateTestcases(cases, {
    minPerApi: Number(val('--min-per-api') ?? 0), minTech: parseMinTech(val('--min-tech')),
    stateApis: (val('--state-apis') ?? '').split(';').map((s) => s.trim()).filter(Boolean),
    svMinPerApi: Number(val('--sv-min-per-api') ?? 0), requireAudit: args.includes('--require-audit'),
  });
  if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
  console.log('OK: test case hợp lệ');
}
