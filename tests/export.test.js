import assert from 'node:assert/strict';

// store.js dùng localStorage của trình duyệt
const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
const store = await import('../web/js/store.js');
const { groupByClass, buildXlsx, fileName } = await import('../web/js/export.js');

const rec = (sbd, total = 5) => ({
  sbd, khoi: sbd.slice(0, 2), lop: sbd.slice(2, 4), stt: sbd.slice(4), made: '101',
  p1Score: 2.5, p2Score: 1.85, total, p1Correct: 10, p1Answers: 'A-C', p2Answers: 'ĐS-Đ', time: '2026-12-23T02:00:00.000Z',
});

// Chế độ mặc định: có URL sẵn (người dùng cũ) → sheets, còn lại → local
assert.equal(store.getSettings().mode, 'local');
store.setSettings({ url: 'https://x', key: '', autoCapture: true });
assert.equal(store.getSettings().mode, 'sheets');

// local: không có gì chờ gửi, chấm lại cùng SBD thì thay bản cũ
store.setSettings({ ...store.getSettings(), mode: 'local' });
store.addRecord(rec('110305', 4));
store.addRecord(rec('110305', 7));
assert.deepEqual(store.getHistory().map((r) => [r.total, r.status]), [[7, 'local']]);
assert.equal(store.pendingCount(), 0);
assert.deepEqual(await store.flushQueue(), { sent: 0, failed: 0 });

// phiếu chưa gửi không bao giờ bị cắt khỏi lịch sử, chỉ cắt phiếu đã gửi
const many = Array.from({ length: 1500 }, (_, i) => ({ ...rec('110101'), id: `${i}`, status: i % 2 ? 'sent' : 'local' }));
mem.set('omr.history', JSON.stringify(many));
store.addRecord(rec('120101'));
const h = store.getHistory();
assert.equal(h.filter((r) => r.status === 'sent' && +r.id >= 1000).length, 0);

// chuyển sang sheets: phiếu local chỉ vào hàng đợi khi người dùng yêu cầu
mem.set('omr.history', JSON.stringify([{ ...rec('110101'), id: 'a', status: 'local' }]));
store.setSettings({ ...store.getSettings(), mode: 'sheets' });
assert.equal(store.pendingCount(), 0);
store.queueLocal();
assert.equal(store.pendingCount(), 1);

// đợt kiểm tra: dữ liệu bản cũ nằm trong đợt mặc định, các đợt không ảnh hưởng nhau
mem.clear();
mem.set('omr.history', JSON.stringify([{ ...rec('110305', 4), id: 'old', status: 'local' }]));
mem.set('omr.answerKeys', JSON.stringify({ name: 'cu.csv', keys: {} }));
assert.deepEqual(store.getExams().map((e) => e.name), ['Đợt 1']);
assert.equal(store.getHistory().length, 1);
assert.equal(store.getAnswerKeys().name, 'cu.csv');
const ck = store.addExam('  Cuối  kỳ ');
assert.equal(store.currentExam().name, 'Cuối kỳ');
assert.equal(store.getAnswerKeys(), null);
assert.equal(store.findBySBD('110305'), undefined);
store.setAnswerKeys({ name: 'moi.csv', keys: {} });
store.addRecord(rec('110305', 9));
store.addRecord(rec('110305', 8));
assert.deepEqual(store.getHistory().map((r) => r.total), [8]);
assert.throws(() => store.addExam('cuối kỳ'), /Đã có đợt/);
assert.throws(() => store.addExam(' '), /Chưa nhập/);
store.renameExam('default', 'Giữa kỳ');
store.selectExam('default');
assert.deepEqual([store.getHistory()[0].total, store.getAnswerKeys().name, store.currentExam().name], [4, 'cu.csv', 'Giữa kỳ']);
// Google Sheets chỉ thấy và chỉ gửi đợt mặc định
store.selectExam(ck.id);
store.setSettings({ ...store.getSettings(), mode: 'sheets' });
assert.deepEqual(store.getHistory().map((r) => r.total), [4]);
store.queueLocal();
assert.equal(store.pendingCount(), 1);
store.setSettings({ ...store.getSettings(), mode: 'local' });
// xoá phiếu / xoá đợt chỉ đụng tới đợt đó
store.clearAll();
assert.deepEqual([store.countRecords(ck.id), store.countRecords('default')], [0, 1]);
store.deleteExam(ck.id);
assert.equal(mem.has(`omr.answerKeys.${ck.id}`), false);
assert.equal(store.currentExam().id, 'default');
assert.throws(() => store.deleteExam('default'), /ít nhất 1/);
assert.equal(store.getHistory().length, 1);
assert.equal(fileName('Giữa kỳ 1 / Đề A', new Date(2026, 11, 3, 9, 5)), 'Diem_Giua_ky_1_De_A_2026-12-03_0905.xlsx');

// gom lớp: mới nhất thắng, sắp theo lớp rồi STT
const g = groupByClass([rec('110305', 9), rec('110301'), rec('110305', 1), rec('100201')]);
assert.deepEqual(g.map((s) => [s.name, s.records.map((r) => r.sbd)]), [['10-02', ['100201']], ['11-03', ['110301', '110305']]]);
assert.equal(g[1].records[1].total, 9);
assert.throws(() => buildXlsx([]), /Chưa có phiếu/);
assert.equal(new TextDecoder().decode(buildXlsx([rec('110305')]).slice(0, 2)), 'PK');
console.log('export tests OK');
