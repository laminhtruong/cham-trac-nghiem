import fs from 'node:fs';
import assert from 'node:assert/strict';
import { parseAnswerCSV, grade, parseSBD, fmtP1, fmtP2 } from '../web/js/grading.js';

const csv = fs.readFileSync(new URL('../docs/DapAn_KTCKI_TinHoc11_48MaDe.csv', import.meta.url), 'utf8');
const keys = parseAnswerCSV(csv);
assert.equal(Object.keys(keys).length, 48);
const k = keys['101'];
assert.equal(k.p1.join(''), 'ABBDCBCACDCBDAADBDAADBCC');
assert.deepEqual(k.p2[0], ['D', 'S', 'D', 'S']);

// Đúng hết → 10 điểm
let g = grade(k, { p1: k.p1.slice(), p2: k.p2.map((q) => q.slice()) });
assert.equal(g.total, 10); assert.equal(g.p1Score, 6); assert.equal(g.p2Score, 4);

// Bỏ trống hết → 0
g = grade(k, { p1: Array(24).fill(null), p2: Array.from({ length: 4 }, () => Array(4).fill(null)) });
assert.equal(g.total, 0);

// P.I đúng 10 câu; P.II câu 1 đúng 1 ý, câu 2 đúng 2 ý, câu 3 đúng 3 ý, câu 4 đúng 4 ý
const p1 = k.p1.map((a, i) => (i < 10 ? a : a === 'A' ? 'B' : 'A'));
const flip = (v) => (v === 'D' ? 'S' : 'D');
const p2 = k.p2.map((q, qi) => q.map((a, i) => (i <= qi ? a : flip(a))));
g = grade(k, { p1, p2 });
assert.equal(g.p1Correct, 10);
assert.equal(g.p1Score, 2.5);
assert.deepEqual(g.p2Counts, [1, 2, 3, 4]);
assert.equal(g.p2Score, 1.85); // 0.1 + 0.25 + 0.5 + 1
assert.equal(g.total, 4.35);

assert.deepEqual(parseSBD('110305'), { khoi: '11', lop: '03', stt: '05' });
assert.ok(parseSBD('130305').error);
assert.ok(parseSBD('11?305').error);
assert.ok(parseSBD('110300').error);
assert.equal(fmtP1(['A', null, 'C']), 'A-C');
assert.equal(fmtP2([['D', 'S', null, 'D']]), 'ĐS-Đ');

// CSV lỗi
assert.throws(() => parseAnswerCSV('MaDe,I.1\n101,A'), /Thiếu cột/);
console.log('grading tests OK');
