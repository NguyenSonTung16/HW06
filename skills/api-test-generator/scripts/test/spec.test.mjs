import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSpec } from '../parse-spec.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const eps = parseSpec(fs.readFileSync(path.join(here, 'fixtures', 'api_specification.md'), 'utf8'));
const find = (id) => eps.find((e) => e.id === id);

test('tách đủ endpoint của 3 API được chọn', () => {
  assert.ok(find('PUT /api/users/me'));
  assert.ok(find('PUT /api/orders/:id/cancel'));
  assert.ok(find('PUT /api/admin/orders/:id/status'));
});

test('PUT /api/users/me: auth user, có body mẫu', () => {
  const e = find('PUT /api/users/me');
  assert.equal(e.auth, 'user');
  assert.deepEqual(Object.keys(e.body_example).sort(), ['name', 'phone', 'shipping_address']);
});

test('API admin: auth admin, path_params, body mẫu status', () => {
  const e = find('PUT /api/admin/orders/:id/status');
  assert.equal(e.auth, 'admin');
  assert.deepEqual(e.path_params, ['id']);
  assert.equal(e.body_example.status, 'confirmed');
});

test('endpoint công khai (đăng nhập) auth none; không trùng id', () => {
  assert.equal(find('POST /api/login')?.auth ?? 'none', 'none');
  assert.equal(new Set(eps.map((e) => e.id)).size, eps.length);
});

test('endpoint dạng inline (6.1) được tách riêng', () => {
  assert.ok(find('GET /api/admin/users'));
  assert.ok(find('DELETE /api/admin/users/:id'));
});
