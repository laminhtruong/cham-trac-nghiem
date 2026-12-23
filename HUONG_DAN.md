# Hướng dẫn sử dụng app Chấm trắc nghiệm

App dùng camera điện thoại để chụp phiếu trả lời (trang 1 của đề), tự chấm điểm, rồi lưu điểm. Có 2 cách lưu, chọn trong **Cài đặt → Nơi lưu điểm**:

- **Chỉ lưu trên máy này** (mặc định): không cần cài đặt gì, tải điểm về bằng file Excel. **Bỏ qua Bước 1.**
- **Google Sheets**: điểm tự gửi lên file Sheets của thầy/cô. Cần làm Bước 1.

Ở cả 2 cách, mỗi lớp là 1 tab riêng.

---

## Bước 1. Tạo Google Sheets và Apps Script (làm 1 lần, chỉ khi dùng Google Sheets)

1. Tạo một file Google Sheets mới, ví dụ đặt tên là "Điểm KTCKI Tin 11".
2. Trên thanh menu, chọn **Tiện ích mở rộng → Apps Script**.
3. Xoá hết nội dung có sẵn, rồi dán toàn bộ nội dung file `apps-script/Code.gs` vào.
4. Ở dòng đầu tiên, đổi `MA_BI_MAT` thành một mã riêng mà chỉ thầy/cô biết, ví dụ:
   ```js
   const MA_BI_MAT = 'tin11-thuthiem-2026';
   ```
5. Bấm 💾 để **Lưu**.
6. Bấm **Triển khai (Deploy) → Tùy chọn triển khai mới (New deployment)**:
   - Bấm biểu tượng ⚙ và chọn loại **Ứng dụng web (Web app)**.
   - **Thực thi với tư cách (Execute as):** *Tôi (Me)*.
   - **Ai có quyền truy cập (Who has access):** *Bất kỳ ai (Anyone)*.
   - Bấm **Triển khai**, rồi bấm **Cấp quyền truy cập** và chọn tài khoản Google của thầy/cô.
     Nếu thấy cảnh báo "Google chưa xác minh ứng dụng này", bấm **Nâng cao → Đi tới … (không an toàn)**. Script này do chính thầy/cô tạo nên dùng được bình thường.
7. Sao chép **URL ứng dụng web**. URL có dạng `https://script.google.com/macros/s/…/exec`.

> Nếu sau này sửa `Code.gs`, cần vào **Triển khai → Quản lý các bản triển khai**, bấm ✏ rồi chọn **Phiên bản mới** để cập nhật.
> Làm cách này thì URL giữ nguyên.

## Bước 2. Cài đặt app trên điện thoại

1. Mở app bằng Chrome (Android) hoặc Safari (iPhone), rồi cho phép app dùng camera.
2. Bấm biểu tượng ⚙ **Cài đặt**:
   - **File đáp án (CSV):** chọn file đáp án, ví dụ `DapAn_KTCKI_TinHoc11_48MaDe.csv`. Cần chép file vào điện thoại trước.
   - **Nơi lưu điểm:** chọn *Chỉ lưu trên máy này* hoặc *Google Sheets*. Các mục dưới đây chỉ cần khi dùng Google Sheets.
   - **URL Apps Script:** dán URL đã sao chép ở Bước 1.
   - **Mã bí mật:** nhập đúng mã `MA_BI_MAT` đã đặt ở Bước 1.
   - Bấm **Lưu**, rồi bấm **Kiểm tra kết nối**. App sẽ báo ✔ nếu kết nối thành công.
3. (Nên làm) Trong menu trình duyệt, chọn **Thêm vào màn hình chính**. App sẽ mở như một ứng dụng bình thường và vẫn mở được khi mất mạng.

File đáp án chỉ lưu trên điện thoại, không đưa lên mạng. Với kỳ thi khác, thầy/cô chỉ cần tải file CSV mới lên.
File CSV cần có các cột `MaDe, I.1 … I.24, II.1a … II.4d`, đáp án Phần II ghi là `D` (Đúng) hoặc `S` (Sai).

## Bước 3. Chấm bài

1. Đặt phiếu trên mặt bàn phẳng, đủ sáng và không có bóng đổ đè lên phiếu.
2. Giữ điện thoại dọc, phía trên phiếu, sao cho **cả 4 ô vuông đen ở 4 góc** phiếu trả lời đều nằm trong khung hình.
3. Khi khung viền chuyển sang **màu xanh**, giữ yên khoảng nửa giây để app **tự chụp**. Thầy/cô cũng có thể bấm nút tròn để chụp tay.
4. Màn hình **Kiểm tra phiếu** hiện ra:
   - Phía trên là **SBD**, **mã đề** và **tổng điểm**.
   - Trên ảnh phiếu: vòng **xanh** là học sinh chọn đúng, vòng **đỏ** là chọn sai, vòng **xanh nét đứt** là đáp án đúng.
   - Câu nền **vàng** là câu cần xem lại: học sinh bỏ trống, tô 2 ô, tô quá mờ, hoặc có vết tẩy.
   - Nếu app đọc sai, bấm vào đáp án ở danh sách bên dưới để sửa, hoặc sửa trực tiếp ô SBD và Mã đề.
   - Chạm vào ảnh để phóng to.
5. Bấm **Lưu & chụp tiếp**. Điểm được lưu (và gửi lên Google Sheets nếu đã chọn), app quay lại camera để chụp phiếu tiếp theo.

App sẽ cảnh báo trong các trường hợp sau:
- **SBD sai định dạng.** SBD phải gồm 6 số: 2 số đầu là khối (10, 11 hoặc 12), 2 số giữa là lớp, 2 số cuối là số thứ tự.
  Khi SBD sai, app không cho lưu cho đến khi sửa xong.
- **Mã đề không có trong file đáp án.** App cũng không cho lưu.
- **Cột KHỐI tô khác với khối trong SBD.**
- **SBD đã được chấm trước đó.** Nếu lưu lại, điểm mới sẽ ghi đè điểm cũ.

**Khi mất mạng (chế độ Google Sheets):** điểm vẫn được lưu trên điện thoại và tự gửi lên khi có mạng trở lại.
Biểu tượng ☰ có số màu đỏ cho biết số phiếu chưa gửi. Vào **Lịch sử** và bấm **Gửi phiếu chưa gửi** để gửi ngay.

## Tải điểm về bằng file Excel

1. Bấm ☰ để mở **Đã chấm**, rồi bấm **Tải file Excel**. Nút này có ở cả 2 cách lưu.
2. File `Diem_<tên đợt>_<ngày>_<giờ>.xlsx` gồm mọi phiếu của đợt đang chọn. Mỗi lớp là 1 tab, các cột giống bảng ở mục Google Sheets bên dưới.
   SBD chấm nhiều lần chỉ lấy lần mới nhất.

Lưu ý khi **chỉ lưu trên máy**:
- Điểm nằm trong trình duyệt của điện thoại đó. Xoá dữ liệu trình duyệt, dùng tab ẩn danh hoặc đổi máy là mất điểm.
  Safari trên iPhone còn có thể tự xoá dữ liệu nếu lâu không mở app, nên hãy thêm app vào màn hình chính và **tải file Excel sau mỗi buổi chấm**.
- Trước khi chấm **kỳ thi khác**, hãy tạo đợt kiểm tra mới (xem bên dưới). Chấm chung một đợt thì học sinh có cùng SBD sẽ bị ghi đè điểm.
- Nếu sau này chuyển sang Google Sheets, chỉ phiếu của đợt mặc định (ban đầu tên là "Đợt 1") được gửi, khi bấm **Gửi phiếu chưa gửi**.
  Các đợt khác vẫn nằm trên máy, chuyển lại chế độ lưu trên máy là thấy.

## Nhiều đợt kiểm tra (chỉ khi lưu trên máy)

Mỗi đợt có file đáp án và danh sách điểm riêng, nên điểm các đợt không ghi đè nhau.

1. Ở màn hình chụp, bấm nút **Đợt: …** ở góc trên.
2. Nhập tên, ví dụ "Giữa kỳ 1", rồi bấm **Tạo**. App mở Cài đặt để tải file đáp án của đợt đó.
3. Muốn chấm tiếp hoặc tải điểm của đợt cũ, bấm **Đợt: …** rồi chạm vào đợt đó.

Trước khi chấm, hãy nhìn tên đợt trên màn hình chụp để chắc chắn đang chấm đúng đợt.
**Xoá đợt** sẽ xoá luôn file đáp án và mọi phiếu của đợt, nên hãy tải file Excel về trước.

## Cách tính điểm (chuẩn Bộ GD 2025)

- **Phần I:** mỗi câu đúng được 0,25 điểm. 24 câu, tối đa 6 điểm.
  Câu bỏ trống hoặc tô từ 2 ô trở lên tính là sai.
- **Phần II:** mỗi câu có 4 ý, tính điểm theo số ý đúng:
  - đúng 1 ý: 0,1 điểm;
  - đúng 2 ý: 0,25 điểm;
  - đúng 3 ý: 0,5 điểm;
  - đúng cả 4 ý: 1 điểm.

  4 câu, tối đa 4 điểm.

## Google Sheets

Mỗi lớp là một tab, đặt tên theo `Khối-Lớp` (ví dụ `11-03`). Mỗi tab gồm các cột:

| SBD | Khối | Lớp | STT | Mã đề | Điểm P.I | Điểm P.II | Tổng điểm | Số câu đúng P.I | Bài làm P.I | Bài làm P.II | Thời gian chấm |
|---|---|---|---|---|---|---|---|---|---|---|---|

- Các dòng được sắp xếp theo STT.
- Ở cột "Bài làm":
  - `-` là câu bỏ trống (hoặc tô từ 2 ô trở lên);
  - `Đ`/`S` là lựa chọn Đúng/Sai của Phần II.

---

## Đưa app lên mạng (GitHub Pages)

App đang chạy tại **https://laminhtruong.github.io/cham-trac-nghiem/**.
File của app nằm trong thư mục `cham-trac-nghiem/` của repo `laminhtruong.github.io` (máy này: `E:\Nodejs\laminhtruong.github.io`).

Cập nhật app:
1. Chép toàn bộ nội dung `web/` vào `E:\Nodejs\laminhtruong.github.io\cham-trac-nghiem\`.
2. Commit và push repo `laminhtruong.github.io` (nhánh `master`).

Lưu ý:
- **Không** chép thư mục `docs/` lên, vì trong đó có đáp án.
- Mỗi khi cập nhật, hãy tăng `VERSION` trong `web/sw.js` để điện thoại tải bản mới.

## Dành cho người phát triển

- `web/`: mã nguồn app (HTML/CSS/JS thuần, không cần build).
  - `js/omr.js`: nhận diện phiếu.
  - `js/grading.js`: chấm điểm.
  - `js/store.js`: lưu dữ liệu và gửi điểm lên Sheets.
  - `js/export.js`: xuất file Excel.
  - `js/app.js`: giao diện.
- `js/template.js`: toạ độ các ô trên phiếu, sinh bằng `python tools/build_template.py` từ `tools/template_sheet.png` (ảnh phiếu trích từ PDF đề).
  **Nếu đổi mẫu phiếu**, thay ảnh này và chạy lại script.
- Test:
  - `npm run gen`: sinh ảnh chụp giả lập vào `tests/data/` (cần `pip install pymupdf opencv-python-headless`).
  - `npm test`: chạy test chấm điểm và test nhận diện phiếu.
- Chạy thử trên máy tính, không cần camera:
  1. Chạy `python -m http.server 8765` tại thư mục gốc.
  2. Mở `http://localhost:8765/web/?testimg=/tests/data/case_003.jpg`.
