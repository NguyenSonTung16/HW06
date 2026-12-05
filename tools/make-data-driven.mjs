#!/usr/bin/env node
// Sinh collection data-driven (Collection Runner) cho PUT /api/users/me.
// Mỗi dòng của postman/data/users-me-partitions.json là một iteration: đăng ký user mới, đăng nhập, rồi PUT với dữ liệu của dòng đó.
// Dùng: node tools/make-data-driven.mjs
import fs from 'node:fs';

const hdr = [
  { key: 'X-Student-Id', value: '{{studentId}}' },
  { key: 'Content-Type', value: 'application/json' },
];
const url = (p) => ({ raw: `{{baseUrl}}/api/${p}`, host: ['{{baseUrl}}'], path: ['api', ...p.split('/')] });
const test = (lines) => ({ listen: 'test', script: { type: 'text/javascript', exec: lines } });

const collection = {
  info: {
    name: 'HW06 Data-driven (PUT /api/users/me)',
    description: 'Chạy bằng Collection Runner với file postman/data/users-me-partitions.json. Mỗi dòng dữ liệu là một iteration (phân vùng/biên của name và phone). Cột expected_status là oracle lấy từ case đã audit trong testcases/A-users-me/generated.json (cột case_id).',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  variable: [{ key: 'studentId', value: '23120399' }],
  event: [{
    listen: 'prerequest',
    script: { type: 'text/javascript', exec: [
      "// Chạy trước MỖI request: in X-Student-Id ra console (bằng chứng chụp màn hình).",
      "console.log('X-Student-Id: ' + pm.collectionVariables.get('studentId') + ' | ' + pm.info.requestName);",
    ] },
  }],
  item: [{
    name: 'PUT /api/users/me - phân vùng và biên của name, phone (data-driven)',
    item: [
      {
        name: '[setup] fresh-user register',
        event: [
          { listen: 'prerequest', script: { type: 'text/javascript', exec: ["pm.collectionVariables.set('freshEmail', 'dd' + Date.now() + Math.floor(Math.random() * 1e6) + '@test.com');"] } },
          test(["pm.test('fresh-user register 200', function () { pm.response.to.have.status(200); });"]),
        ],
        request: { method: 'POST', header: hdr, url: url('register'),
          body: { mode: 'raw', raw: '{\n  "name": "Fresh User",\n  "email": "{{freshEmail}}",\n  "password": "Fresh1234!"\n}' } },
      },
      {
        name: '[setup] fresh-user login',
        event: [test([
          "pm.test('fresh-user login 200', function () { pm.response.to.have.status(200); });",
          "pm.collectionVariables.set('tokenFresh', pm.response.json().token);",
        ])],
        request: { method: 'POST', header: hdr, url: url('login'),
          body: { mode: 'raw', raw: '{\n  "email": "{{freshEmail}}",\n  "password": "Fresh1234!"\n}' } },
      },
      {
        name: 'PUT /api/users/me với dữ liệu của dòng hiện tại',
        event: [
          { listen: 'prerequest', script: { type: 'text/javascript', exec: [
            "console.log('[data-driven] ' + pm.iterationData.get('case_id') + ' | ' + pm.iterationData.get('label') + ' | phone=' + JSON.stringify(pm.iterationData.get('phone')) + ' | mong đợi ' + pm.iterationData.get('expected_status'));",
          ] } },
          test([
            "const id = pm.iterationData.get('case_id');",
            "const label = pm.iterationData.get('label');",
            "const expected = parseInt(pm.iterationData.get('expected_status'), 10);",
            "pm.test(id + ' ' + label + ': status ' + expected, function () { pm.response.to.have.status(expected); });",
          ]),
        ],
        request: { method: 'PUT',
          header: [...hdr, { key: 'Authorization', value: 'Bearer {{tokenFresh}}' }],
          url: url('users/me'),
          body: { mode: 'raw', raw: '{\n  "name": "{{name}}",\n  "shipping_address": "{{shipping_address}}",\n  "phone": "{{phone}}"\n}' } },
      },
    ],
  }],
};

const N = 'Nguyen Van B'; const A = '2 Hai Ba Trung'; const P = '0912345678';
const row = (case_id, label, o, expected_status) => ({ case_id, label, name: N, shipping_address: A, phone: P, ...o, expected_status: String(expected_status) });
const data = [
  row('A-BVA-02', 'phone 10 chữ số (biên dưới hợp lệ)', {}, 200),
  row('A-BVA-03', 'phone 11 chữ số (biên trên hợp lệ)', { phone: '09123456789' }, 200),
  row('A-BVA-01', 'phone 9 chữ số (dưới biên)', { phone: '091234567' }, 400),
  row('A-BVA-04', 'phone 12 chữ số (trên biên)', { phone: '091234567890' }, 400),
  row('A-BVA-05', 'phone 1 chữ số', { phone: '0' }, 400),
  row('A-EP-08', 'phone không bắt đầu bằng 0', { phone: '1912345678' }, 400),
  row('A-EP-09', 'phone chứa chữ cái', { phone: '09123abc78' }, 400),
  row('A-EP-10', 'phone rỗng', { phone: '' }, 400),
  row('A-EP-11', 'phone có dấu gạch ngang', { phone: '091-234-5678' }, 400),
  row('A-EP-18', 'phone có khoảng trắng hai đầu', { phone: ' 0912345678 ' }, 400),
  row('A-EP-19', 'phone dạng +84', { phone: '+84912345678' }, 400),
  row('A-BVA-06', 'name 1 ký tự (biên dưới hợp lệ)', { name: 'A' }, 200),
  row('A-EP-16', 'name tiếng Việt có dấu', { name: 'Nguyễn Văn Ánh' }, 200),
  row('A-EP-14', 'name rỗng', { name: '' }, 400),
  row('A-EP-20', 'name chỉ gồm khoảng trắng', { name: '   ' }, 400),
];

fs.mkdirSync('postman/data', { recursive: true });
fs.writeFileSync('postman/D-data-driven.collection.json', JSON.stringify(collection, null, 2));
fs.writeFileSync('postman/data/users-me-partitions.json', JSON.stringify(data, null, 2));
console.log(`Đã ghi postman/D-data-driven.collection.json và postman/data/users-me-partitions.json (${data.length} dòng).`);
