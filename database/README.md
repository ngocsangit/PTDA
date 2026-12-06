# Hướng dẫn Cơ sở dữ liệu (Database) — Dự án Pharmacity

Tài liệu quản lý và vận hành phần CSDL của dự án **Website bán thuốc trực tuyến Pharmacity** (Nhóm 11 - Lớp `20261IT6071004`).

## 1. Danh sách tệp CSDL trong thư mục `database/`, `backend/prisma/` và ảnh thuốc mẫu

| Tệp / Thư mục | Mục đích |
| :--- | :--- |
| [`01_schema.sql`](./01_schema.sql) | Tạo database `pharmacity` (MySQL 8.0, `utf8mb4_unicode_ci`) và **20 bảng lõi** theo đúng thứ tự phụ thuộc, toàn bộ khóa chính `INT UNSIGNED AUTO_INCREMENT` (tránh lỗi `BigInt` khi trả JSON), đầy đủ khóa ngoại, `UNIQUE`, `CHECK`, `INDEX` và `FULLTEXT INDEX`; cột trạng thái dùng `VARCHAR` + `CHECK` để Prisma khai báo `String`. |
| [`02_seed.sql`](./02_seed.sql) | Nạp dữ liệu mẫu kiểm thử: 2 vai trò (`CUSTOMER`, `ADMIN`), 6 tài khoản (1 `ADMIN`, 5 `CUSTOMER`), 8 địa chỉ, 8 nhóm thuốc, 10 thương hiệu, **50 thuốc mẫu** (trỏ sẵn tới `/uploads/medicines/th001.jpg`–`th050.jpg`), **62 lô thuốc**, 5 mã giảm giá, **12 đơn hàng** đủ 6 trạng thái, thanh toán, đơn thuốc, hỏi đáp tư vấn, nhật ký và thông báo. |
| [`03_queries_check.sql`](./03_queries_check.sql) | Bộ **4 View** (`vw_thuoc_ton_kho_hop_le`, `vw_canh_bao_lo_thuoc`, `vw_doanh_thu_theo_ngay`, `vw_top_10_thuoc_ban_chay`) và các câu truy vấn kiểm thử tìm kiếm không dấu, xuất lô FEFO, kiểm tra số dòng. |
| [`04_pharmacies_mysql.sql`](./04_pharmacies_mysql.sql) | Bổ sung bảng `pharmacies`, `pharmacy_stocks`, cột `don_hang.nha_thuoc_id`, dữ liệu 12 nhà thuốc chi nhánh và tồn kho theo chi nhánh trên MySQL 8.0. |
| [`04_pharmacies_sqlserver.sql`](./04_pharmacies_sqlserver.sql) | Phiên bản SQL Server (tham khảo bổ sung cho hệ thống nhà thuốc chi nhánh). |
| [`05_medicine_images.sql`](./05_medicine_images.sql) | Script cập nhật riêng cột `thuoc.hinh_anh_url` cho 50 thuốc `TH001`–`TH050` sang `/uploads/medicines/th001.jpg`–`th050.jpg` (dành cho DB đã nạp từ bản `02_seed.sql` cũ; không ghi đè ảnh Admin tự tải lên). |
| [`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma) | Ánh xạ 1-1 toàn bộ 22 bảng MySQL sang 22 Model Prisma (`Role`, `User`, `Address`, `Category`, `Brand`, `Medicine`, `Batch`, `Cart`, `CartItem`, `Promotion`, `Order`, `OrderItem`, `StockOut`, `OrderStatusHistory`, `Payment`, `Prescription`, `Question`, `Answer`, `AuditLog`, `Notification`, `Pharmacy`, `PharmacyStock`) bằng `@@map` và `@map`. |
| [`backend/uploads/medicines/`](../backend/uploads/medicines/) | Chứa sẵn **50 tệp ảnh JPEG mẫu** `th001.jpg`–`th050.jpg` khớp 1-1 với `TH001`–`TH050` trong `02_seed.sql`, được Express phục vụ trực tiếp qua route `/uploads/medicines`. |

## 2. Sơ đồ ERD & Ảnh Database (`database/erd/`)

- [`01_erd_tong_the.png`](./erd/01_erd_tong_the.png) — Sơ đồ thực thể liên kết tổng thể 20 bảng lõi (Physical ERD)
- [`02_erd_tai_khoan_gio_hang_nhat_ky.png`](./erd/02_erd_tai_khoan_gio_hang_nhat_ky.png) — Chi tiết nhóm Tài khoản, Phân quyền, Giỏ hàng, Nhật ký & Thông báo
- [`03_erd_danh_muc_ton_kho_lo.png`](./erd/03_erd_danh_muc_ton_kho_lo.png) — Chi tiết nhóm Danh mục thuốc & Tồn kho theo lô FEFO
- [`04_erd_don_hang_thanh_toan_tu_van.png`](./erd/04_erd_don_hang_thanh_toan_tu_van.png) — Chi tiết nhóm Đơn hàng, Thanh toán, Đơn thuốc, Khuyến mãi & Tư vấn
- [`05_db_ket_qua_seed_va_prisma.png`](./erd/05_db_ket_qua_seed_va_prisma.png) — Ảnh kiểm chứng cấu trúc 20 bảng, dữ liệu mẫu & ánh xạ Prisma

## 3. Các bước chạy nhanh trên MySQL 8.0 & Prisma

```bash
# Bước 1: Tạo bảng và ràng buộc lõi
mysql -u root -p < database/01_schema.sql

# Bước 2: Nạp dữ liệu mẫu (50 thuốc có sẵn đường dẫn ảnh /uploads/medicines/thXXX.jpg, 62 lô, 12 đơn hàng...)
mysql -u root -p < database/02_seed.sql

# Bước 3: Nạp thêm hệ thống nhà thuốc & tồn kho chi nhánh
mysql -u root -p < database/04_pharmacies_mysql.sql

# Bước 4 (Chỉ chạy nếu DB đã nạp từ bản 02_seed.sql cũ dùng /images/medicines/...):
mysql -u root -p < database/05_medicine_images.sql

# Bước 5: Kiểm tra view & thống kê dữ liệu mẫu
mysql -u root -p < database/03_queries_check.sql

# Bước 6: Sinh Prisma Client từ backend/prisma/schema.prisma
cd backend
npx prisma validate
npx prisma generate
```

> **Lưu ý về hiển thị ảnh thuốc:** Backend Express phục vụ ảnh tĩnh tại đường dẫn `/uploads/medicines` (trỏ tới `backend/uploads/medicines/`), còn Vite Frontend proxy `/uploads` về `http://localhost:5001` (hoặc ghép `BACKEND_ORIGIN` qua `resolveMediaUrl`). Khi chạy Backend + Frontend, toàn bộ 50 thuốc mẫu sẽ hiển thị ảnh `th001.jpg`–`th050.jpg` ngay mà không cần cấu hình thêm.

## 4. Tài khoản mẫu trong `02_seed.sql` (Mục 3.1.3 Báo cáo)

| Vai trò | Họ tên | Email | SĐT | Mật khẩu mẫu | Ghi chú |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `ADMIN` | Nguyễn Ngọc Sáng (Admin) | `admin@pharmacity.vn` | `0901000001` | `Admin@123` | Quản trị hệ thống, duyệt đơn thuốc |
| `CUSTOMER` | Nguyễn Văn An | `an.nguyen@gmail.com` | `0912345601` | `Customer@123` | Có giỏ hàng, địa chỉ, đơn hàng & câu hỏi |
| `CUSTOMER` | Trần Thị Bình | `binh.tran@gmail.com` | `0912345602` | `Customer@123` | Có đơn thuốc đang `PENDING_REVIEW` |
| `CUSTOMER` | Lê Hoàng Cường | `cuong.le@gmail.com` | `0912345603` | `Customer@123` | Có đơn đang giao & đơn hủy (`REJECTED`) |
| `CUSTOMER` | Phạm Minh Dung | `dung.pham@gmail.com` | `0912345604` | `Customer@123` | Có đơn lỗi thanh toán ví thử (`FAILED`) |
| `CUSTOMER` | Võ Thảo Vy | `vy.vo@gmail.com` | `0912345605` | `Customer@123` | Tài khoản `LOCKED` (sai 5 lần để test khóa) |
