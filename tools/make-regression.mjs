#!/usr/bin/env node
// Tạo bản "regression" của collection: bỏ mọi folder tên `known-bugs` (case xác nhận bug thật, luôn FAIL trên SUT hiện tại).
// Dùng: node tools/make-regression.mjs <vào.collection.json> <ra.collection.json>
import fs from 'node:fs';
const [inp, out] = process.argv.slice(2);
if (!inp || !out) { console.error('Usage: node make-regression.mjs <in> <out>'); process.exit(2); }
const col = JSON.parse(fs.readFileSync(inp, 'utf8'));
let removedFolders = 0; let removedRequests = 0;
const count = (items) => items.reduce((n, it) => n + (it.item ? count(it.item) : 1), 0);
const strip = (items) => items.filter((it) => {
  if (it.item) {
    if (it.name === 'known-bugs') { removedFolders++; removedRequests += count(it.item); return false; }
    it.item = strip(it.item);
  }
  return true;
});
col.item = strip(col.item);
col.info.name = `${col.info.name} (regression)`;
fs.writeFileSync(out, JSON.stringify(col, null, 2));
console.log(`${inp}: bỏ ${removedFolders} folder known-bugs (${removedRequests} request), còn ${count(col.item)} request -> ${out}`);
