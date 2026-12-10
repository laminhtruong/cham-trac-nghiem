// Chạy OMR trên ảnh giả lập trong tests/data và so với đáp án thật.
import fs from 'node:fs';
import path from 'node:path';
import { scanImage } from '../web/js/omr.js';

const DIR = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), 'data');

function readPGM(file) {
  const buf = fs.readFileSync(file);
  let pos = 0;
  const tok = () => {
    while (/\s/.test(String.fromCharCode(buf[pos]))) pos++;
    let s = '';
    while (!/\s/.test(String.fromCharCode(buf[pos]))) s += String.fromCharCode(buf[pos++]);
    return s;
  };
  if (tok() !== 'P5') throw new Error('not P5');
  const width = +tok(), height = +tok(); tok(); pos++;
  return { data: new Uint8ClampedArray(buf.subarray(pos, pos + width * height)), width, height };
}

const verbose = process.argv.includes('-v');

// Ảnh không phải phiếu → phải từ chối
{
  const W = 1080, H = 1920;
  const white = { data: new Uint8ClampedArray(W * H).fill(230), width: W, height: H };
  const noise = { data: new Uint8ClampedArray(W * H).map(() => Math.random() * 255), width: W, height: H };
  for (const [name, img] of [['trắng', white], ['nhiễu', noise]]) {
    const r = scanImage(img);
    if (r.ok) { console.log('LỖI: ảnh ' + name + ' bị nhận là phiếu'); process.exit(1); }
  }
  console.log('negative tests OK');
}
const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.pgm')).sort();
let fails = 0, bubbleErr = 0, bubbleTotal = 0, totalMs = 0, warnings = 0;
for (const f of files) {
  const truth = JSON.parse(fs.readFileSync(path.join(DIR, f.replace('.pgm', '.json')), 'utf8'));
  const gray = readPGM(path.join(DIR, f));
  const t0 = performance.now();
  const res = scanImage(gray);
  const ms = performance.now() - t0; totalMs += ms;
  const errs = [];
  if (!res.ok) {
    errs.push('SCAN FAIL: ' + res.reason + (res.read ? ` align=${res.read.alignment}` : ''));
  } else {
    const r = res.read;
    if (r.sbd.value !== truth.sbd) errs.push(`sbd ${r.sbd.value} != ${truth.sbd}`);
    if (r.made.value !== truth.made) errs.push(`made ${r.made.value} != ${truth.made}`);
    if (r.khoi.value !== truth.khoi) errs.push(`khoi ${r.khoi.value} != ${truth.khoi}`);
    truth.p1.forEach((t, q) => {
      const g = r.part1[q];
      const got = g.status === 'multi' ? '*' : g.sel >= 0 ? 'ABCD'[g.sel] : null;
      bubbleTotal++;
      if (got !== t) { bubbleErr++; errs.push(`I.${q + 1} got ${got} (${g.status} ${g.marks}) want ${t}`); }
      else if (g.status === 'uncertain') { warnings++; if (verbose) errs.push(`(warn) I.${q + 1} uncertain ${g.marks}`); }
    });
    truth.p2.forEach((row, q) => row.forEach((t, i) => {
      const g = r.part2[q][i];
      const got = g.status === 'multi' ? '*' : g.sel >= 0 ? 'DS'[g.sel] : null;
      bubbleTotal++;
      if (got !== t) { bubbleErr++; errs.push(`II.${q + 1}${'abcd'[i]} got ${got} (${g.status} ${g.marks}) want ${t}`); }
      else if (g.status === 'uncertain') { warnings++; if (verbose) errs.push(`(warn) II.${q + 1}${'abcd'[i]} uncertain ${g.marks}`); }
    }));
  }
  const meta = `${truth.style} blur=${truth.blur} jpeg=${truth.jpeg} w=${truth.sheetWidth} rot180=${truth.rot180} ${Math.round(ms)}ms` +
    (res.read ? ` base=${res.read.base} align=${res.read.alignment}` : '');
  if (errs.some((e) => !e.startsWith('(warn)'))) fails++;
  if (errs.length || verbose) console.log(`${f}: ${errs.length ? errs.join('; ') : 'OK'}  [${meta}]`);
}
console.log(`\n${files.length - fails}/${files.length} phiếu đúng hoàn toàn; lỗi ô: ${bubbleErr}/${bubbleTotal}; cảnh báo: ${warnings}; TB ${Math.round(totalMs / files.length)}ms/phiếu`);
process.exit(fails ? 1 : 0);
