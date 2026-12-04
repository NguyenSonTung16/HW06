#!/usr/bin/env node
// Tách api_specification.md thành endpoints.json.
// Dùng: node scripts/parse-spec.mjs <api_specification.md> [out.json]
import fs from 'node:fs';

const ENDPOINT_RE = /`(GET|POST|PUT|DELETE|PATCH)\s+(\/[^`\s]*)`/g;

export function parseSpec(markdown) {
  const lines = markdown.split(/\r?\n/);
  const endpoints = [];
  let h2 = '';
  let h2Text = [];
  let h3 = '';
  let h3Lines = [];
  const flush = () => {
    if (!h3) return;
    extractFromSection(h3, h3Lines, h2, h2Text, endpoints);
  };
  for (const line of lines) {
    if (/^## /.test(line)) { flush(); h3 = ''; h3Lines = []; h2 = line.replace(/^##\s+/, ''); h2Text = []; continue; }
    if (/^### /.test(line)) { flush(); h3 = line.replace(/^###\s+/, ''); h3Lines = []; continue; }
    if (h3) h3Lines.push(line); else h2Text.push(line);
  }
  flush();
  return endpoints;
}

function extractFromSection(title, sectionLines, h2, h2Text, out) {
  const hits = [];
  sectionLines.forEach((l, i) => {
    ENDPOINT_RE.lastIndex = 0;
    let m;
    while ((m = ENDPOINT_RE.exec(l))) hits.push({ idx: i, method: m[1], path: m[2], line: l });
  });
  hits.forEach((h, n) => {
    const end = n + 1 < hits.length ? hits[n + 1].idx : sectionLines.length;
    const chunk = sectionLines.slice(h.idx, end).join('\n');
    const body = firstJsonBlock(chunk);
    const sectionText = sectionLines.join('\n');
    const inlineLabel = h.line.match(/\*\*([^*]+?):\*\*\s*`/);
    const desc = (chunk.match(/\*\*Mô tả:\*\*\s*(.+)/) || [])[1] || '';
    out.push({
      id: `${h.method} ${h.path}`,
      section: title,
      group: h2,
      label: inlineLabel && !/Endpoint/i.test(inlineLabel[1]) ? inlineLabel[1].trim() : title,
      method: h.method,
      path: h.path,
      path_params: [...h.path.matchAll(/:(\w+)/g)].map((m) => m[1]),
      auth: detectAuth(h.path, title, sectionText, h2Text.join('\n')),
      description: desc.trim(),
      body_example: body,
    });
  });
}

function firstJsonBlock(text) {
  const m = text.match(/```json\s*([\s\S]*?)```/) || text.match(/\*\*Body[^*]*\*\*\s*`(\{[^`]*\})`/);
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch { return { _unparsed: m[1].trim() }; }
}

function detectAuth(path, title, sectionText, groupText) {
  if (path.startsWith('/api/admin')) return 'admin';
  if (/Dành cho Admin/i.test(title)) return 'admin';
  if (/Bearer/.test(sectionText) || /Bearer/.test(groupText)) return 'user';
  return 'none';
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('parse-spec.mjs')) {
  const [src, dst] = process.argv.slice(2);
  if (!src) { console.error('Usage: node parse-spec.mjs <api_specification.md> [endpoints.json]'); process.exit(2); }
  const eps = parseSpec(fs.readFileSync(src, 'utf8'));
  const json = JSON.stringify(eps, null, 2);
  if (dst) { fs.writeFileSync(dst, json + '\n'); console.log(`Đã ghi ${eps.length} endpoint vào ${dst}`); } else console.log(json);
}
