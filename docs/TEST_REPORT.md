# Báo Cáo Kết Quả Kiểm Thử — MAISON DE CAKE

- **Ngày kiểm thử:** 2026-12-28 (Asia/Ho_Chi_Minh)
- **Môi trường thực thi:** Windows, Node.js v22.20.0, pnpm, Next.js 15.5.31 (Production Build), PostgreSQL 18 (`127.0.0.1:5439`, database `maison_de_cake`), Local SMTP capture server (`127.0.0.1:2525` -> `.dev-mail/`), Google Chrome (Playwright Chromium channel).
- **Trạng thái tổng quan:** Toàn bộ kiểm thử tĩnh, unit test, integration test trên PostgreSQL thật, production build, và E2E + responsive + visual capture đều **PASS (exit code 0)** sau lần chỉnh sửa code cuối cùng.

---

## 1. Tóm Tắt Các Lệnh Kiểm Thử Đã Chạy

| Hạng mục | Lệnh thực thi | Kết quả | Thời gian / Ghi chú |
|---|---|---|---|
| TypeScript Check | `pnpm run typecheck` (`tsc --noEmit`) | **PASS (0 errors)** | Toàn bộ App Router, API routes, Prisma types, i18n |
| ESLint | `pnpm run lint` (`next lint`) | **PASS (0 errors)** | Không có lỗi; còn một số cảnh báo `@next/next/no-img-element` & `react-hooks/exhaustive-deps` có chủ đích |
| Unit & Integration Tests | `pnpm test` (`vitest run`) | **18 / 18 PASS (4 files)** | `7.11s` — bao gồm 4 bài test integration chạy trực tiếp trên PostgreSQL 18 |
| Production Build | `pnpm run build` (`next build`) | **PASS (exit 0)** | Compiled thành công; Shared First Load JS: `102 kB`; Middleware: `51.6 kB`; 38 API routes + `/robots.txt` + `/sitemap.xml` |
| End-to-End & Responsive | `pnpm run test:e2e` (`playwright test`) | **9 / 9 PASS** | `1.2m` trên server production `http://127.0.0.1:3000` |
| SEO Endpoints | `GET /robots.txt`, `GET /sitemap.xml` | **HTTP 200 OK** | `robots.txt` (`161 bytes`), `sitemap.xml` (`7985 bytes`, chứa đầy đủ VI/EN & 15 trang bánh) |

---

## 2. Chi Tiết Kiểm Thử Unit & Integration (`Vitest` — 18/18 PASS)

### 2.1. `tests/unit/pricing.test.ts` (4/4 PASS)
- Tính tổng giỏ hàng bằng số nguyên VND (`subtotalVnd`, `discountVnd`, `shippingFeeVnd`, `totalVnd`), không dùng dấu phẩy động.
- Xác minh quy tắc mã giảm giá phần trăm có giới hạn giảm tối đa (`MAISON10`) và giảm số tiền cố định với ngưỡng đơn tối thiểu (`WELCOME50K`).
- Xác minh quy tắc phí vận chuyển theo vùng, miễn phí đơn đủ ngưỡng, phụ phí giao bánh nhiều tầng, và nhận tại cửa hàng (`PICKUP` = `0đ`).
- Xác minh tính tiền đặt cọc cho bánh nhiều tầng / thiết kế đặc biệt.

### 2.2. `tests/unit/cake-studio.test.ts` (5/5 PASS)
- Chặn tổ hợp phi thực tế về kết cấu (ví dụ bánh 2 tầng trên đế `12cm`, bánh 3 tầng trên đế `< 20cm`, kem tươi Chantilly cho bánh nhiều tầng).
- Tự động giới hạn độ dài chữ viết trên mặt bánh theo đường kính (`12cm`: 20 ký tự, `16cm`: 32 ký tự, `20cm`: 42 ký tự, `24cm`: 56 ký tự).
- Tự động gắn cờ `requiresQuote = true` cho bánh 3 tầng hoặc bánh nhiều phụ kiện phức tạp.
- Tính phụ phí nguyên VND theo hình dáng, đường kính, số tầng, nhân bánh, kem, trái cây, hoa, nến.
- Xác minh trả về đúng danh sách lỗi validation thân thiện bằng cả tiếng Việt và tiếng Anh.

### 2.3. `tests/unit/security-timezone.test.ts` (5/5 PASS)
- Hash & verify mật khẩu bằng `bcryptjs` (`12` rounds), từ chối mật khẩu sai.
- Tạo & xác minh chữ ký HMAC-SHA256 cho webhook thanh toán (chống giả mạo payload & constant-time compare).
- Kiểm tra chu kỳ token một lần (`SHA-256` hash lưu DB, không lưu raw token).
- Kiểm tra quy tắc múi giờ `Asia/Ho_Chi_Minh` (`getVietnamClock`, cộng ngày, tính hạn chuẩn bị tối thiểu theo giờ chuẩn bị của từng mẫu bánh).
- Kiểm tra state machine chuyển trạng thái đơn hàng hợp lệ/không hợp lệ.

### 2.4. `tests/integration/bakery-flows.test.ts` (4/4 PASS — PostgreSQL 18 thật)
- **15 sản phẩm seed chuẩn:** Xác minh đúng 15 mẫu bánh, 15 ảnh chính khác nhau (không trùng lặp, không placeholder), đầy đủ bản dịch VI/EN và đúng 15 mức giá demo yêu cầu (`350.000đ` – `850.000đ`).
- **Đồng bộ giỏ hàng khi đăng nhập:** Xác minh quy tắc merge giữa giỏ khách vãng lai (`guestToken`) và giỏ tài khoản đã đăng nhập (cộng dồn dòng trùng biến thể, giữ nguyên cấu hình viết chữ & bánh Studio).
- **Toàn vẹn đơn hàng & chống gian lận giá:**
  - Chống tạo đơn trùng thông qua `idempotencyKey`.
  - Bỏ qua hoàn toàn giá giả mạo từ client; tính lại 100% giá ở backend từ DB.
  - Từ chối đặt hàng khi khung giờ giao đã đầy công suất (`ProductionCapacity` trong database transaction).
  - Đóng băng snapshot giá đơn hàng sau khi tạo: chỉnh sửa giá sản phẩm trong DB không làm thay đổi `OrderItem` hay `totalVnd` của đơn cũ.
- **Email Outbox & Retry:** Khi SMTP gặp lỗi kết nối, đơn hàng vẫn tồn tại bình thường, email chuyển trạng thái `FAILED` (không báo giả đã gửi), và hỗ trợ retry thành công khi SMTP khả dụng trở lại.

---

## 3. Chi Tiết Kiểm Thử E2E & Responsive (`Playwright` — 9/9 PASS)

### 3.1. Luồng Nghiệp Vụ Toàn Trình (`tests/e2e/full-customer-admin-journey.spec.ts` — PASS, `15.9s`)
Đã chạy thành công trên trình duyệt thật chống lại production server + PostgreSQL + SMTP capture:
1. Khách hàng đăng ký tài khoản mới -> nhận email xác minh trong `.dev-mail/` -> kích hoạt link xác minh token một lần -> đăng nhập thật bằng Auth.js Credentials.
2. Kiểm tra phân quyền RBAC phía server: tài khoản `CUSTOMER` bị từ chối khi gọi API/route `/admin` (`403` / chuyển hướng bảo vệ).
3. Khách duyệt danh mục Shop (15 bánh), lọc sản phẩm, mở chi tiết **Strawberry Symphony**, chọn kích thước, nhập chữ viết trên bánh và phụ kiện, thêm vào giỏ hàng (kèm animation & cart drawer).
4. Khách mở **Interactive Cake Studio**, tùy chỉnh cấu hình bánh trên Canvas 2D (nhìn mặt trên & góc nghiêng 3/4, đổi màu kem, viết chữ live), lưu thiết kế vào DB và thêm vào giỏ hàng.
5. Checkout: áp dụng mã giảm giá `MAISON10`, chọn khu vực giao lạnh nội thành TP.HCM, ngày & khung giờ còn công suất, phương thức **VNPay / MoMo Sandbox**, tạo đơn thật trong DB.
6. Hoàn tất thanh toán qua trang Sandbox kèm xác minh chữ ký webhook HMAC-SHA256 -> đồng bộ trạng thái thanh toán `PAID` và gửi email xác nhận thanh toán.
7. Đăng nhập **Admin** -> xác nhận đơn (`CONFIRMED`) -> mở **Kitchen Dashboard** bắt đầu làm bánh (`IN_PRODUCTION`) -> đánh dấu hoàn tất & giao lạnh (`OUT_FOR_DELIVERY`).
8. Kiểm tra khách hàng tra cứu trạng thái đơn công khai tại `/track-order` hiển thị chính xác timeline từng bước và giá snapshot.
9. Kiểm tra chuyển đổi ngôn ngữ **VI ↔ EN** (không redirect loop) và chuyển đổi **Light ↔ Dark Mode** giữ trạng thái toàn trang.

### 3.2. Kiểm Tra Responsive & Overflow (`tests/e2e/responsive-and-screenshots.spec.ts` — 8/8 PASS)
Kiểm tra `documentElement.scrollWidth - window.innerWidth <= 2` trên 5 tuyến chính (`/`, `/shop`, `/products/strawberry-symphony`, `/studio`, `/track-order`) tại đủ 6 độ phân giải bắt buộc:
- `360px` (Mobile nhỏ): **PASS** (`4.6s`)
- `390px` (iPhone tiêu chuẩn): **PASS** (`4.7s`)
- `768px` (Tablet): **PASS** (`4.8s`)
- `1024px` (Laptop nhỏ): **PASS** (`5.0s`)
- `1440px` (Desktop): **PASS** (`5.1s`)
- `1920px` (Full HD): **PASS** (`5.0s`)
- **Reduced Motion & Zero Broken Images:** Chạy với `prefers-reduced-motion: reduce`, tải đầy đủ toàn bộ 15 mẫu bánh ở `/shop`, xác nhận `0` ảnh lỗi (`naturalWidth > 0` cho 100% ảnh): **PASS** (`3.1s`).

---

## 4. Số Liệu Thực Tế Trong Cơ Sở Dữ Liệu & Email Sau Kiểm Thử

Truy vấn trực tiếp từ PostgreSQL 18 (`maison_de_cake`) và hộp thư local SMTP (`.dev-mail/`):
- **Sản phẩm (`Product`):** `15` mẫu bánh độc lập
- **Hình ảnh sản phẩm (`ProductImage`):** `30` ảnh (mỗi bánh 2 góc chụp/chi tiết riêng, không trùng URL)
- **Biến thể (`ProductVariant`):** `37` biến thể kích thước
- **Danh mục (`Category`):** `5` danh mục song ngữ VI/EN
- **Khu vực giao hàng (`DeliveryZone`):** `4` vùng (3 vùng nội/cận thành + 1 vùng ngoại thành từ chối giao lạnh)
- **Khung giờ (`DeliverySlot`):** `4` khung giờ/ngày
- **Lịch công suất (`ProductionCapacity`):** `150` bản ghi (30 ngày × 5 khóa công suất)
- **Mã giảm giá (`Coupon`):** `2` (`MAISON10`, `WELCOME50K`)
- **Đơn hàng thực tế từ kiểm thử (`Order`):** `3` đơn đã thanh toán & đồng bộ trạng thái
- **Email gửi thành công (`EmailOutbox.SENT`):** `20` bản ghi (`0` bản ghi `FAILED`); `.dev-mail/` ghi nhận `24` file email thật (gồm cả 4 email từ integration test đã dọn dẹp DB sau test)
- **Nhật ký kiểm toán (`AuditLog`):** `20` bản ghi

---

## 5. Bộ Ảnh Giao Diện Đã Chụp & Rà Soát Thủ Công (`docs/screenshots/`)

Tất cả 9 ảnh đã được mở và kiểm tra trực quan (không lỗi tràn chữ, không vỡ layout, không ảnh placeholder):
1. `docs/screenshots/desktop-home-light.png` — Trang chủ đầy đủ (1440px, Light Mode — Ivory Cream `#FAF7F2`)
2. `docs/screenshots/desktop-home-dark.png` — Trang chủ (1440px, Dark Mode — Dark Cocoa `#171210`)
3. `docs/screenshots/desktop-shop.png` — Danh mục 15 mẫu bánh & bộ lọc (1440px)
4. `docs/screenshots/desktop-product-detail.png` — Chi tiết bánh Strawberry Symphony (1440px)
5. `docs/screenshots/desktop-cake-studio.png` — Interactive Cake Studio với Canvas 2D (1440px)
6. `docs/screenshots/mobile-home.png` — Trang chủ Mobile (390px)
7. `docs/screenshots/mobile-cake-studio.png` — Cake Studio Mobile (390px)
8. `docs/screenshots/desktop-admin-overview.png` — Admin Overview với KPI, biểu đồ 14 ngày & công suất thật từ DB (1440px)
9. `docs/screenshots/desktop-admin-kitchen.png` — Kitchen Dashboard sản xuất bánh (1440px)

---

## 6. Công Bố Rõ Ràng Các Giới Hạn & Hạng Mục Chưa Xác Minh

Theo nguyên tắc minh bạch (Mục 11, 19 và 23):
1. **Chỉ số Lighthouse chưa được đo thực tế trong môi trường kiểm thử này:** Không chạy Lighthouse CLI trên bản kiểm thử local Windows này, do đó báo cáo **không tuyên bố** đạt điểm Performance 90+ / Accessibility 95+ / Best Practices 95+ / SEO 95+. Khuyến nghị chạy Google Lighthouse trực tiếp trên bản build production hoặc staging trước khi công bố chính thức.
2. **Cổng thanh toán thực (VNPay / MoMo Production):** Hệ thống đã xây dựng đầy đủ payment adapter, xác minh chữ ký webhook HMAC-SHA256, kiểm tra số tiền và idempotency, đồng thời kiểm thử đầy đủ luồng COD, Chuyển khoản ngân hàng (chờ Admin xác minh thủ công) và Sandbox Webhook. Do chưa có merchant credentials thật của VNPay/MoMo, cổng thanh toán thật chưa thực hiện giao dịch tiền thật.
3. **Email Provider thật (Resend / Production SMTP):** Luồng gửi email thật bằng HTML song ngữ, outbox, retry và chống gửi trùng đã được kiểm chứng qua Local SMTP server thật (`127.0.0.1:2525` -> `.dev-mail/`). Cần điền `RESEND_API_KEY` hoặc SMTP production trong `.env` khi triển khai thật.
4. **Lưu trữ ảnh tải lên (Cloudinary / S3):** Hệ thống hỗ trợ sẵn upload ảnh tham khảo bánh Studio và ảnh sản phẩm Admin lưu cục bộ (`public/uploads` & API đọc file an toàn) khi chưa cấu hình `CLOUDINARY_*` hoặc `S3_*`. Khi triển khai đa server/serverless production, nên cấu hình Cloudinary hoặc S3/R2.
5. **Dữ liệu giá & hình ảnh demo:** 15 mức giá cơ bản (`350.000đ` – `850.000đ`), thành phần và thông tin dị ứng mẫu trong seed script cần được chủ cửa hàng rà soát và cập nhật lại trong `/admin/products` trước khi kinh doanh chính thức. Nguồn cấp phép hình ảnh được ghi rõ trong `public/images/CREDITS.md`.
6. **ESLint Warnings:** `next lint` đạt 0 lỗi; một số ảnh sử dụng thẻ `<img>` kèm thuộc tính `loading` thay vì `next/image` để tương thích đồng nhất cả ảnh local, upload động và animation zoom/hover (nên cân nhắc cấu hình loader `next/image` nếu triển khai CDN tối ưu ảnh).
