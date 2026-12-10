/**
 * Nhận điểm từ app chấm trắc nghiệm và ghi vào Google Sheets.
 * Mỗi lớp 1 tab, tên tab = "Khối-Lớp" (vd "11-03"). Quét lại cùng SBD → ghi đè dòng cũ.
 *
 * Cài đặt: xem HUONG_DAN.md. Nhớ đổi MA_BI_MAT bên dưới và nhập đúng mã này trong app.
 */
const MA_BI_MAT = 'doi-ma-nay';

const HEADER = [
  'SBD', 'Khối', 'Lớp', 'STT', 'Mã đề',
  'Điểm P.I', 'Điểm P.II', 'Tổng điểm', 'Số câu đúng P.I',
  'Bài làm P.I', 'Bài làm P.II', 'Thời gian chấm',
];

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.key !== MA_BI_MAT) return json_({ ok: false, error: 'Sai mã bí mật' });
    if (body.action === 'ping') {
      return json_({ ok: true, sheet: SpreadsheetApp.getActiveSpreadsheet().getName() });
    }
    if (body.action === 'save') {
      const lock = LockService.getScriptLock();
      lock.waitLock(20000);
      try {
        const res = saveRecord_(body.record);
        return json_({ ok: true, ...res });
      } finally {
        lock.releaseLock();
      }
    }
    return json_({ ok: false, error: 'Không rõ yêu cầu' });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doGet() {
  return json_({ ok: true, message: 'App chấm trắc nghiệm: Apps Script đang chạy' });
}

function saveRecord_(r) {
  if (!/^\d{6}$/.test(r.sbd)) throw new Error('SBD không hợp lệ: ' + r.sbd);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const name = r.khoi + '-' + r.lop;
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, HEADER.length).setValues([HEADER]).setFontWeight('bold').setBackground('#e8f0fe');
    sh.setFrozenRows(1);
    // Cột SBD, Khối, Lớp, STT, Mã đề, bài làm: dạng chữ để giữ số 0 ở đầu
    sh.getRange('A:E').setNumberFormat('@');
    sh.getRange('J:K').setNumberFormat('@');
    sh.getRange('F:H').setNumberFormat('0.00');
  }
  const row = [
    r.sbd, r.khoi, r.lop, r.stt, r.made,
    r.p1Score, r.p2Score, r.total, r.p1Correct,
    r.p1Answers, r.p2Answers, new Date(r.time || Date.now()),
  ];
  const last = sh.getLastRow();
  let target = -1;
  if (last >= 2) {
    const sbds = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (let i = 0; i < sbds.length; i++) {
      if (sbds[i][0] === r.sbd) { target = i + 2; break; }
    }
  }
  const updated = target > 0;
  if (!updated) target = last + 1;
  sh.getRange(target, 1, 1, row.length).setValues([row]);
  sh.getRange(target, 12).setNumberFormat('dd/MM/yyyy HH:mm:ss');
  // sắp xếp theo STT
  const n = sh.getLastRow() - 1;
  if (n > 1) sh.getRange(2, 1, n, HEADER.length).sort({ column: 4, ascending: true });
  return { tab: name, updated };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
