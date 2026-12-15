# Đăng ký ôn / thi tiếng Anh đầu vào

- Website: `/vi/admissions/tieng-anh-dau-vao`, có liên kết trong trang tuyển sinh.
- CMS: `/admin/english-registrations`, yêu cầu quyền quản trị nội dung. Danh sách phân trang, xem thông tin và tải ảnh thẻ/minh chứng qua API có xác thực; không công khai tệp ứng viên.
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

Migration: `20261215090000_english_registrations`. Chạy `npm run db:deploy` với cấu hình database đúng môi trường trước khi chạy backend mới. Compose đã có service migrate. Chưa chạy migration vào database đang có trong quá trình phát triển này.

Frontend/CMS cần `BACKEND_INTERNAL_URL`; `PUBLIC_APP_URL` và `CMS_APP_URL` phải khớp origin thực tế. Không cần cấu hình tài khoản ngân hàng qua dịch vụ bên ngoài.

## Kiểm tra

`backend/tests/english-registration.test.mjs`: định dạng CCCD/đối chiếu năm sinh và giới tính, chuẩn hóa điện thoại, ngày/email, hộ chiếu, nội dung chuyển khoản, multipart, bắt buộc tệp, ảnh giả/hỏng/quá lớn, phí tính tại máy chủ, gửi lại idempotent và quyền xem/tải hồ sơ CMS. Database được mock, không ghi hồ sơ thử vào database thật.

Trình duyệt thực: đã đi qua 3 bước, kiểm tra lỗi bỏ trống/CCCD/điện thoại, tải ảnh thẻ và minh chứng, reload trang ở bước thanh toán, xác nhận bước 3/lựa chọn/minh chứng được khôi phục, quay lại bước 1 xác nhận thông tin và ảnh thẻ còn nguyên. Kiểm tra chiều rộng màn hình nhỏ không tràn ngang.

Typecheck cả ba workspace và lint không có lỗi; lint hiện có một cảnh báo trong NextMoveEditor. Bộ test hiện tại: backend 45 đạt, 2 bỏ qua; frontend 70 đạt. Build production backend, frontend và CMS đều đạt. Thêm alias tương đối trong cấu hình Turbopack của frontend/CMS để phân giải import `./next-move-history.js` sang nguồn TypeScript dùng chung trên Windows; giữ nguyên nội dung/lịch sự kiện Next Move. Next.js hiện phát cảnh báo phiên bản có lỗ hổng bảo mật; chưa nâng cấp dependencies trong tác vụ này.
