# Kế hoạch: App chấm phiếu trắc nghiệm (Tin học 11 – KTCKI)

## Dữ liệu đầu vào (docs/)
- `De_KTCKI_TinHoc11_MaDe101.pdf`: trang 1 chứa phiếu trả lời.
  - 4 ô vuông đen ở 4 góc phiếu, dùng để căn chỉnh ảnh.
  - Số báo danh: 6 cột × 10 số (0–9). Mã đề: 3 cột × 10 số. Khối: 1 cột (0→10, 1→11, 2→12).
  - Phần I: câu 1–24, mỗi câu A/B/C/D. Phần II: câu 1–4, mỗi câu 4 ý a–d, chọn Đ/S.
- `DapAn_KTCKI_TinHoc11_48MaDe.csv`: 48 mã đề, các cột `MaDe, DeGoc, I.1..I.24, II.1a..II.4d`.

## Quyết định đã chốt
| Mục | Lựa chọn |
|---|---|
| Nền tảng | Web app chụp từng phiếu bằng camera (dùng trên điện thoại; máy tính có webcam cũng chạy được). Không có chế độ chấm hàng loạt |
| Tính điểm | Chuẩn Bộ GD 2025: P.I 0,25đ/câu; P.II mỗi câu: 1 ý 0,1 · 2 ý 0,25 · 3 ý 0,5 · 4 ý 1đ. Tổng 10đ |
| Nơi lưu điểm | Chọn trong Cài đặt: chỉ lưu trên máy (mặc định, xuất `.xlsx`) hoặc gửi lên Google Sheets |
| Đợt kiểm tra | Chỉ khi lưu trên máy: mỗi đợt có đáp án, danh sách phiếu và file Excel riêng. Google Sheets chỉ dùng đợt mặc định |
| Google Sheets | 1 file, mỗi lớp 1 tab (vd `11-03`) |
| Danh sách HS | Không có, chỉ lưu SBD |

## SBD
`KKLLSS`: KK = khối (10/11/12), LL = lớp, SS = số thứ tự trong lớp. Ví dụ `110305` là khối 11, lớp 03, học sinh số 05.

## Kiến trúc
- **Frontend**: một trang web tĩnh (HTML + JS), không cần server. Xử lý ảnh bằng JavaScript thuần (không cần OpenCV.js), chạy được cả trong Node để test tự động.
  Có thể host trên GitHub Pages; camera điện thoại bắt buộc phải chạy qua HTTPS.
- **Backend**: Google Apps Script gắn vào file Google Sheets, deploy dạng Web App. App gửi POST JSON tới đó.
  Không cần OAuth hay Google Cloud project, thầy/cô chỉ cần dán script và bấm Deploy.
- **Đáp án**: tải file CSV lên app, lưu trong localStorage. Có thể thay CSV khác cho kỳ thi khác.

## Quy trình nhận diện (OMR)
1. Tìm 4 ô đen ở góc phiếu, kiểm tra tỉ lệ khung và vị trí vạch đen trên-trái để xác định chiều phiếu.
2. Dùng phép biến đổi phối cảnh để đưa phiếu về ảnh chuẩn có kích thước cố định.
3. Lấy toạ độ tâm của từng ô tròn từ dữ liệu vector trong PDF, nên toạ độ là chính xác.
4. Đo tỉ lệ điểm tối trong mỗi ô sau khi đã nhị phân hoá thích nghi.
   - Một ô được tính là đã tô khi đủ đậm và vượt hẳn các ô khác cùng hàng.
   - Hàng bỏ trống hoặc tô nhiều ô được đánh dấu cảnh báo.
5. Kiểm tra:
   - SBD phải đủ 6 số, 2 số đầu thuộc {10, 11, 12} và khớp với cột Khối.
   - Mã đề phải có trong file đáp án.

## Màn hình
1. **Cài đặt**: nhập URL Apps Script, tải file đáp án CSV.
2. **Quét**: mở camera sau, có khung ngắm. App tự chụp khi thấy đủ 4 ô góc và ảnh đủ nét; có thêm nút chụp tay.
3. **Xác nhận** từng phiếu, lưu xong thì quay lại camera để chụp phiếu tiếp theo:
   - Ảnh phiếu đã căn thẳng, vẽ đè kết quả nhận diện (xanh = đúng, đỏ = sai, vàng = cảnh báo).
   - Hiện SBD, mã đề và điểm. Bấm vào ô để sửa nếu đọc sai, sau đó bấm **Lưu**.
4. **Lịch sử**: danh sách phiếu đã chấm, trạng thái gửi lên Sheets. Phiếu gửi lỗi được giữ trong hàng đợi và gửi lại khi có mạng.

## Google Sheets
- Tab `KK-LL` gồm các cột: SBD | Khối | Lớp | STT | Mã đề | Điểm P.I | Điểm P.II | Tổng | Số câu đúng P.I | Bài làm P.I | Bài làm P.II | Thời gian chấm.
- Nếu quét lại cùng SBD thì ghi đè dòng cũ. Dòng được sắp xếp theo STT.

## Các bước thực hiện
1. Trích toạ độ phiếu từ PDF, lưu thành `template.json`.
2. Viết module chấm điểm và test với file CSV.
3. Viết module OMR: tạo ảnh test bằng cách tô giả lên phiếu, xoay, làm mờ, thay đổi ánh sáng, đo độ chính xác.
4. Làm giao diện web: màn hình camera, màn hình xác nhận và sửa.
5. Viết Apps Script và hướng dẫn cài đặt (`HUONG_DAN.md`).
6. Test toàn bộ trên trình duyệt: đưa ảnh phiếu test vào làm nguồn camera giả, sau đó test trên điện thoại thật và deploy.
