# IDLE VIBE CODE SIMULATOR — GDD V0.2 (Developer Life & Startup Redesign + Vietnamese Test Build)

> **Triết lý cốt lõi:** *AI giúp bạn làm nhanh hơn. Kỹ năng giúp bạn làm tốt hơn. Nhưng xây dựng một sản phẩm thành công đòi hỏi nhiều hơn việc tạo ra mã nguồn.*

---

## 1. Kiến trúc 3 tầng & Điều hướng tinh gọn

Toàn bộ trải nghiệm được gom gọn vào 3 phân hệ chính trên giao diện **2.5D Isometric Cozy Tech Studio**:

1. **Cuộc sống (`Life`):** Việc làm thêm, việc online, freelance, lịch sinh hoạt (`08:00–24:00`), năng lượng (`100/100`), chi phí định kỳ tuần (`2.350.000 ₫/tuần` cơ bản) và nâng cấp xưởng.
2. **Xưởng phát triển (`Studio`):** Khám phá ý tưởng, Nghiên cứu thị trường, Dự án đang thực hiện (5 giai đoạn), Mô hình AI & Hạn mức sử dụng AI theo tuần (`5,0 giờ/tuần` cho gói Khởi đầu), và Trung tâm đào tạo.
3. **Sản phẩm (`Products`):** Hồ sơ sản phẩm, chiến dịch Tìm kiếm khách hàng, Tiếp thị, Tỷ lệ giữ chân / rời bỏ, Chi phí server & bảo trì ngày, cập nhật `v1.1 / v1.2`.

---

## 2. Tinh chỉnh nhịp độ (Pacing) & Loại bỏ cơ chế trùng lặp

- **Quy đổi hiển thị tiền tệ tiếng Việt (`src/i18n/format.ts`):** `1 đơn vị nội bộ = 10.000 ₫`. Ví dụ: vốn khởi đầu `120` hiển thị `1.200.000 ₫`, gói AI Khởi đầu `40` hiển thị `400.000 ₫/tuần`, chi phí tuần cơ bản `235` hiển thị `2.350.000 ₫/tuần`. Tỷ lệ cân bằng kinh tế được giữ nguyên tuyệt đối.
- **Loại bỏ phí xu lẻ mỗi phiên AI (`usageCostPerSprint = 0`):** Trước đây người chơi vừa phải trả phí gói AI tuần, vừa mất hạn mức giờ AI, vừa mất tiền lẻ từng phiên làm việc. Nay các phiên AI tiêu hao rõ ràng **Thời gian mô phỏng (2 giờ) + Hạn mức sử dụng AI**, còn Tự làm thủ công tiêu hao **Thời gian mô phỏng (2 giờ) + 0 Hạn mức AI**.
- **Thời lượng các bước theo mục tiêu GDD mới:**
  - Nghiên cứu ý tưởng: `2 giờ`
  - Xác định Yêu cầu dự án / Chuẩn bị Prompt: `1–2 giờ`
  - Thiết kế UI/UX (`ui_ux`): `2–4 giờ` (cộng trực tiếp điểm Thiết kế giao diện & UX, phát hiện sớm lỗi bố cục)
  - Phát triển (`development`): `3–6+ giờ` (xây dựng Tính năng, tiêu hao Hạn mức AI nếu chọn AI)
  - Kiểm thử & Sửa lỗi (`testing_debug`): `1–4 giờ` (phát hiện sự cố ẩn, cho phép Tự sửa / Sửa bằng AI / Thuê sửa / Giữ lại lỗi đã biết)
  - Chuẩn bị triển khai (`prepareDeployment`): `1 giờ` (tổng hợp Báo cáo Chất lượng 6 chỉ số trước khi chọn kênh Phát hành)
  - Tiếp thị: `1–3 giờ`

---

## 3. Hệ thống định hướng Tuần đầu (`src/engine/objectives.ts`)

Thẻ **Mục tiêu hiện tại (Bước 1–11)** ngay tại Trang chủ hướng dẫn người chơi mới tự nhiên qua tuần đầu:
Làm ca kiếm tiền → Đăng ký Gói AI Khởi đầu (`5 giờ/tuần`) → Nghiên cứu ý tưởng → Lập kế hoạch MVP → Thiết kế UI/UX → Phát triển → Kiểm thử & Sửa ít nhất 1 lỗi → Chuẩn bị triển khai & Phát hành `v1.0` (bắt đầu từ 0 người dùng trên IndieHost) → Tìm kiếm khách hàng bằng Tiếp thị → Tốt nghiệp khóa học đầu tiên → Nâng chất lượng ở sản phẩm thứ hai.

---

## 4. Tương thích dữ liệu lưu (`src/engine/storage.ts`)

- Khóa lưu v2: `ivcs_life_sim_save_v2` (lưu kèm `locale`, mặc định `'vi'`).
- Tự động chuẩn hóa các bản lưu v2 cũ có tên giai đoạn `'integration'` / `'qa_debug'` sang `'development'` / `'testing_debug'`, và tự động nâng cấp bản lưu v1 cũ (`ivcs_prototype_save_v1`).
