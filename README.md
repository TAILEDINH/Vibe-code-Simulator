# Idle Vibe Code Simulator — Bản Thử Nghiệm Tiếng Việt (Vietnamese Test Build)

Game mô phỏng **Cuộc sống Lập trình viên & Startup AI** trên nền đồ họa **2.5D Isometric Stylized Low-Poly Cozy Tech Studio**.

> **Triết lý cốt lõi:** *"AI giúp bạn làm nhanh hơn. Kỹ năng giúp bạn làm tốt hơn. Nhưng xây dựng một sản phẩm thành công đòi hỏi nhiều hơn việc tạo ra mã nguồn."*

---

## 1. Tài liệu thiết kế

- **GDD Gốc V0.1:** [Idle_Vibe_Code_Simulator_GDD_v0.1.md](./Idle_Vibe_Code_Simulator_GDD_v0.1.md)
- **Tài liệu Thiết kế Tinh chỉnh V0.2:** [docs/GDD_V0.2_LIFE_STARTUP_REDESIGN.md](./docs/GDD_V0.2_LIFE_STARTUP_REDESIGN.md)
- **Định hướng Mỹ thuật 2.5D:** [docs/ART_DIRECTION.md](./docs/ART_DIRECTION.md)
- **Lộ trình Phase 2:** [docs/ROADMAP.md](./docs/ROADMAP.md)

---

## 2. Hướng dẫn chạy, kiểm thử & đóng gói

```bash
npm install
npm run dev      # Chạy bản thử nghiệm tại http://localhost:5173
npm test         # Chạy kiểm thử Vitest (công thức, nhịp độ tuần đầu, i18n)
npm run build    # Kiểm tra TypeScript & build production
```

> **Lưu ý Windows PowerShell:** Dùng `npm.cmd` nếu hệ thống chặn thực thi script `npm.ps1`.

---

## 3. Điểm nổi bật của bản Tiếng Việt & Nhịp độ mới

- **Ngôn ngữ mặc định:** Tiếng Việt đầy đủ (bộ font `Be Vietnam Pro` + `JetBrains Mono`, định dạng ngày `DD/MM/YYYY`, đồng hồ 24h `08:00–24:00`, đơn vị tiền tệ `₫` quy đổi `1 đơn vị nội bộ = 10.000 ₫`, kèm nút chuyển nhanh `VI / EN` trên HUD).
- **Điều hướng 3 phân hệ gọn gàng:** **Cuộc sống** (Việc làm, Lịch, Chi phí tuần, Nâng cấp), **Xưởng phát triển** (Dự án đang thực hiện, Khám phá ý tưởng, Mô hình & Hạn mức AI, Trung tâm đào tạo), và **Sản phẩm** (Hồ sơ sản phẩm, Tìm kiếm khách hàng, Tiếp thị, Cập nhật).
- **Mục tiêu hướng dẫn Tuần 1 (11 bước):** Luôn hiển thị rõ việc cần làm tiếp theo ngay trên màn hình Trang chủ 2.5D.
- **Quy trình Vibe Coding thực tế:** `Kế hoạch (MVP)` → `Thiết kế UI/UX` → `Phát triển` → `Kiểm thử & Sửa lỗi` → `Chuẩn bị triển khai & Phát hành`.
