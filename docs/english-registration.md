# Đăng ký ôn / thi tiếng Anh đầu vào

- Website: `/vi/admissions/tieng-anh-dau-vao`, có liên kết trong trang tuyển sinh.
- CMS: `/admin/english-registrations`, yêu cầu quyền quản trị nội dung. Danh sách phân trang, xem đầy đủ thông tin, ảnh thẻ và minh chứng, tải tệp gốc qua API có xác thực; không công khai tệp ứng viên.
- Ba bước: thông tin cá nhân và ảnh thẻ → chọn chỉ ôn / chỉ thi / ôn và thi → QR, minh chứng và xác nhận.
- Phí ôn 1.000.000đ, phí thi 1.000.000đ. Máy chủ tính lại phí và nội dung chuyển khoản từ dữ liệu đã kiểm tra, không nhận số tiền do trình duyệt tự gửi.

## Lưu bản nháp

IndexedDB `vgg-english-registration`, store `drafts`, record `current` lưu nguyên Blob của ảnh thẻ và minh chứng, các trường nhập, lựa chọn, bước hiện tại và UUID gửi hồ sơ. Ghi ngay sau thay đổi, theo thứ tự; chỉ báo đã lưu khi transaction hoàn tất. Không dùng chuỗi base64 trong localStorage hoặc object URL làm dữ liệu lâu dài. Khôi phục xong mới cho chỉnh sửa. Khi không lưu được, hiển thị lỗi và nút thử lại; chưa cho chuyển sang thanh toán nếu chưa lưu được.

Bản nháp thuộc cùng origin, trình duyệt/profile và thiết bị. Không đồng bộ sang thiết bị khác. Xóa dữ liệu trình duyệt, chế độ riêng tư kết thúc hoặc trình duyệt tự thu hồi dung lượng có thể xóa bản nháp. Nút xóa bản nháp yêu cầu xác nhận. Khi API xác nhận tiếp nhận thành công mới xóa bản nháp; lỗi mạng/timeout giữ lại. UUID cùng nội dung trả lại mã hồ sơ cũ; UUID cùng nội dung khác bị từ chối, tránh tạo trùng khi mất phản hồi.

## Kiểm tra dữ liệu

Client và API dùng chung `backend/src/modules/english/validation.ts`:

- Họ tên đầy đủ có chữ Unicode, khoảng trắng, nháy hoặc gạch nối; không nhận chữ số.
- CCCD/số định danh: 12 chữ số, không dãy lặp, không mã `000`; đối chiếu năm sinh và giới tính mã hóa với thông tin nhập. Đây là kiểm tra cấu trúc, không truy vấn cơ sở dữ liệu định danh hay xác minh chủ sở hữu. Chọn hộ chiếu riêng: 6–12 ký tự chữ/số.
- Điện thoại di động Việt Nam 10 số, đầu 03/05/07/08/09; chuẩn hóa `+84`, khoảng trắng, dấu chấm/gạch và ngoặc.
- Ngày thật theo dd/mm/yyyy; không tương lai; ngày cấp không trước ngày sinh. Email đúng cấu trúc. Tất cả trường yêu cầu đều được kiểm tra lại khi gửi.
- Ảnh thẻ JPG/PNG; minh chứng JPG/PNG/PDF; tối đa 5 MB/tệp. Kiểm tra chữ ký dữ liệu và giải mã ảnh, giới hạn 40 megapixel. Kiểm tra tỷ lệ/nền ảnh thẻ và nội dung biên lai là bước kiểm duyệt hồ sơ của Viện.
- Rate limit API, giới hạn multipart/body, kiểm tra origin ở proxy. Tệp lưu riêng trong PostgreSQL, không lưu vào public. Lỗi multipart không ghi nội dung hồ sơ vào log.

## QR

`frontend/public/images/english-payment-qr.png` là vùng cắt nguyên pixel x=185, y=377, rộng/cao 226px từ ảnh người dùng cung cấp `codex-clipboard-d02efacb-04c9-4cdc-aff6-977d1d26a55b.png`. Không tạo lại QR, không dùng nền đỏ. Agribank, số tài khoản 1602201363522, tên TRUONG DAI HOC VAN LANG.

Nội dung riêng `SDH-AVDV-HOTEN-CCCD` tự lấy họ tên không dấu và số giấy tờ. QR gốc được giữ nguyên, không nhúng động nội dung/số tiền. Người chuyển khoản sao chép nội dung và điền số tiền vào ứng dụng ngân hàng. Hồ sơ mới luôn ở trạng thái chờ đối soát.

## Đưa lên môi trường chạy

Migration: `20261215090000_english_registrations`. Chạy `npm run db:deploy` với cấu hình database đúng môi trường trước khi chạy backend mới. Compose đã có service migrate. Migration đã được áp dụng lên database VGG local tại `127.0.0.1:5433/vgg`; chưa áp dụng lên môi trường production.

Bản chạy thử website `http://127.0.0.1:3100` và CMS `http://localhost:3001` dùng `BACKEND_INTERNAL_URL=http://127.0.0.1:4000`. Đã kiểm tra gửi hồ sơ giả qua proxy website nhận HTTP 201, lưu đủ hai tệp nguyên byte vào database, gửi lại cùng UUID nhận HTTP 200 và cùng mã hồ sơ; hồ sơ thử được xóa ngay sau kiểm tra. Không thay đổi bản nháp của người dùng.

Frontend/CMS cần `BACKEND_INTERNAL_URL`; `PUBLIC_APP_URL` và `CMS_APP_URL` phải khớp origin thực tế. Không cần cấu hình tài khoản ngân hàng qua dịch vụ bên ngoài.

## Kiểm tra

### Xuất Excel trong CMS

Chọn từng hồ sơ (có thể chọn qua nhiều trang), chọn cả trang hiện tại hoặc bấm **Xuất tất cả kèm ảnh**. File XLSX giữ đủ thông tin cá nhân, loại và số giấy tờ, thông tin liên hệ, nội dung đăng ký, số tiền, nội dung chuyển khoản, trạng thái đối soát, thời điểm xác nhận và tên/liên kết tệp gốc. CCCD và số điện thoại là ô văn bản để giữ số 0 đầu; tổng thanh toán là ô số định dạng VNĐ.

Ảnh thẻ và minh chứng JPG/PNG được nhúng vào file Excel dưới dạng ảnh xem trước, tối đa 210×180px, giữ tỷ lệ; vẫn xem được khi mở Excel không có mạng. Minh chứng PDF giữ tên tệp và liên kết tải bản gốc, không chuyển thành ảnh. Các liên kết bản gốc yêu cầu đăng nhập CMS. API ảnh xem trước (`?preview=1`) dùng cùng quyền quản trị, không tạo URL công khai.

Xuất tất cả tải đủ các trang và lấy lại snapshot theo mã hồ sơ, mỗi lần tối đa 100 mã. Nếu thiếu hồ sơ, trùng mã, danh sách thay đổi hoặc không tải được ảnh thì báo lỗi và không tải xuống bản Excel thiếu thông tin. Giao diện báo tiến độ tải ảnh. Không cần migration mới ngoài migration tạo hồ sơ tiếng Anh đã có.

Proxy CMS truyền trực tiếp stream nhị phân cho tệp tiếng Anh (cả bản gốc và ảnh xem trước), giữ MIME, disposition và kích thước ảnh; không giải mã tệp thành chuỗi văn bản.

`backend/tests/english-registration.test.mjs`: định dạng CCCD/đối chiếu năm sinh và giới tính, chuẩn hóa điện thoại, ngày/email, hộ chiếu, nội dung chuyển khoản, multipart, bắt buộc tệp, ảnh giả/hỏng/quá lớn, phí tính tại máy chủ, gửi lại idempotent và quyền xem/tải hồ sơ CMS. Database được mock, không ghi hồ sơ thử vào database thật.

Trình duyệt thực: đã đi qua 3 bước, kiểm tra lỗi bỏ trống/CCCD/điện thoại, tải ảnh thẻ và minh chứng, reload trang ở bước thanh toán, xác nhận bước 3/lựa chọn/minh chứng được khôi phục, quay lại bước 1 xác nhận thông tin và ảnh thẻ còn nguyên. Kiểm tra chiều rộng màn hình nhỏ không tràn ngang.

Typecheck cả ba workspace và lint không có lỗi; lint hiện có một cảnh báo trong NextMoveEditor. Bộ test sau khi thêm xuất Excel: backend 45 đạt, 2 bỏ qua; frontend 76 đạt. Đã kiểm tra xuất đủ 205 hồ sơ qua nhiều trang, snapshot các hồ sơ được chọn, từ chối xuất thiếu hoặc tải ảnh lỗi, binary proxy ảnh/PDF, quyền truy cập ảnh và API export. File XLSX thử được trình đọc độc lập openpyxl xác nhận có đủ 23 cột, ảnh nhúng đúng ô, giữ số 0 đầu và liên kết tệp gốc; ZIP không lỗi CRC. Build production backend, frontend và CMS đều đạt (CMS đã build lại sau phần xuất Excel). Thêm alias tương đối trong cấu hình Turbopack của frontend/CMS để phân giải import `./next-move-history.js` sang nguồn TypeScript dùng chung trên Windows; giữ nguyên nội dung/lịch sự kiện Next Move. Next.js hiện phát cảnh báo phiên bản có lỗ hổng bảo mật; chưa nâng cấp dependencies trong tác vụ này.
