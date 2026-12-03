# Tài liệu Thiết kế Cơ sở dữ liệu & Đối soát Báo cáo (Nhóm 11)

Tài liệu này tổng hợp đầy đủ phần **Cơ sở dữ liệu**, **Ảnh giao diện (Wireframe)**, **Sơ đồ hoạt động (Activity Diagram)** và **Ảnh database (ERD + kiểm chứng)** phục vụ hoàn thiện báo cáo Word và đồng bộ 100% với mã nguồn GitHub (`01_schema.sql`, `02_seed.sql`, `backend/prisma/schema.prisma`, `backend/src/common/constants/`).

---

## 1. Bản đồ chèn ảnh vào Báo cáo (Đủ 3 nhóm: Giao diện – Hoạt động – Database)

### A. Ảnh giao diện (Wireframes) — `docs/report/images/wireframes/`
*Khớp hoàn toàn phong cách xanh navy của Hình 2.7 – 2.29 trong báo cáo:*

| Vị trí trong báo cáo | Tệp ảnh | Nội dung |
| :--- | :--- | :--- |
| **Hình 2.1** (US01) | [`hinh_2_1_us01_dang_ky_dang_nhap.png`](./images/wireframes/hinh_2_1_us01_dang_ky_dang_nhap.png) | Đăng ký, đăng nhập, cảnh báo khóa 5 lần sai và phân quyền menu |
| **Hình 2.3** (US02) | [`hinh_2_3_us02_danh_sach_chi_tiet_thuoc.png`](./images/wireframes/hinh_2_3_us02_danh_sach_chi_tiet_thuoc.png) | Lưới danh sách phân trang, nhãn `Thuốc kê đơn` và chi tiết thuốc |
| **Hình 2.4** (US03) | [`hinh_2_4_us03_tim_kiem_bo_loc_thuoc.png`](./images/wireframes/hinh_2_4_us03_tim_kiem_bo_loc_thuoc.png) | Tìm kiếm không dấu & bộ lọc kết hợp nhóm, khoảng giá, thương hiệu |
| **Hình 2.5** (US04) | [`hinh_2_5_us04_quan_ly_danh_muc_thuoc.png`](./images/wireframes/hinh_2_5_us04_quan_ly_danh_muc_thuoc.png) | Quản lý danh mục thuốc (`ADMIN`): thêm, sửa, ẩn (không xóa thuốc đã bán) |
| **Hình 2.6** (US05) | [`hinh_2_6_us05_gio_hang.png`](./images/wireframes/hinh_2_6_us05_gio_hang.png) | Giỏ hàng số lượng 1–10, tổng tiền và lưu bền vững qua CSDL |

### B. Sơ đồ hoạt động (Activity Diagrams) — `docs/report/images/activity/`

| Vị trí đề xuất | Tệp ảnh | Nội dung |
| :--- | :--- | :--- |
| **Hình 2.2** (US01) | [`hinh_2_2_us01_dang_ky_dang_nhap.png`](./images/activity/hinh_2_2_us01_dang_ky_dang_nhap.png) | Luồng đăng ký, băm bcrypt, khóa tạm 15 phút, phân quyền `CUSTOMER`/`ADMIN` |
| Bổ sung US02 | [`act_us02_xem_danh_sach_chi_tiet_thuoc.png`](./images/activity/act_us02_xem_danh_sach_chi_tiet_thuoc.png) | Truy vấn thuốc (`da_an = 0`), phân trang và gắn nhãn kê đơn |
| Bổ sung US03 | [`act_us03_tim_kiem_loc_thuoc.png`](./images/activity/act_us03_tim_kiem_loc_thuoc.png) | Chuẩn hóa không dấu, truy vấn chỉ mục `< 3 giây` |
| Bổ sung US04 | [`act_us04_quan_ly_danh_muc_thuoc.png`](./images/activity/act_us04_quan_ly_danh_muc_thuoc.png) | Kiểm tra trùng mã, ghi người sửa/thời gian, ẩn thuốc đã bán |
| Bổ sung US05 | [`act_us05_quan_ly_gio_hang.png`](./images/activity/act_us05_quan_ly_gio_hang.png) | Kiểm tra giới hạn 1–10, lưu và gộp giỏ vào `gio_hang`/`chi_tiet_gio` |
| **Sơ đồ DB trọng tâm** | [`act_db_giao_dich_dat_hang_fefo.png`](./images/activity/act_db_giao_dich_dat_hang_fefo.png) | Giao dịch CSDL xuyên suốt: Giỏ hàng → Mã giảm giá → Đơn hàng → Xuất kho FEFO → Thanh toán/Đơn thuốc → Hoàn tồn khi hủy |
| Sửa **Hình 2.12** (US08) | [`hinh_2_12_us08_duyet_don_thuoc_fixed.png`](./images/activity/hinh_2_12_us08_duyet_don_thuoc_fixed.png) | Đã đổi thuật ngữ `"Dược sĩ"` thành `"Quản trị viên"` cho khớp 2 vai trò |
| Sửa **Hình 2.22** (US13) | [`hinh_2_22_us13_tu_van_fixed.png`](./images/activity/hinh_2_22_us13_tu_van_fixed.png) | Đã đổi `"Dược sĩ"` thành `"Quản trị viên"` |
| Sửa **Hình 2.30** (US17) | [`hinh_2_30_us17_nhat_ky_bao_mat_fixed.png`](./images/activity/hinh_2_30_us17_nhat_ky_bao_mat_fixed.png) | Đã đổi `"Dược sĩ"` thành `"Quản trị viên"` |

### C. Ảnh Database (ERD & Kiểm chứng CSDL) — `database/erd/`

| Mục trong báo cáo | Tệp ảnh | Nội dung |
| :--- | :--- | :--- |
| Kiến trúc CSDL tổng thể (Mục 1.2.2.4 / Chương 2) | [`01_erd_tong_the.png`](../../database/erd/01_erd_tong_the.png) | **Physical ERD tổng thể 20 bảng** + quan hệ Crow's Foot |
| Nhóm Tài khoản, Giỏ hàng & Nhật ký (US01, US05, US14, US17) | [`02_erd_tai_khoan_gio_hang_nhat_ky.png`](../../database/erd/02_erd_tai_khoan_gio_hang_nhat_ky.png) | Chi tiết cột, kiểu dữ liệu, PK/FK/UQ/CHECK |
| Nhóm Danh mục & Tồn kho FEFO (US02–US04, US11) | [`03_erd_danh_muc_ton_kho_lo.png`](../../database/erd/03_erd_danh_muc_ton_kho_lo.png) | Chỉ mục tìm không dấu và cấu trúc lô thuốc FEFO |
| Nhóm Đơn hàng, Thanh toán, Đơn thuốc, Tư vấn (US06–US13, US15–US16) | [`04_erd_don_hang_thanh_toan_tu_van.png`](../../database/erd/04_erd_don_hang_thanh_toan_tu_van.png) | Đồng bộ ENUM với Backend Constants |
| Ảnh kết quả nạp dữ liệu & kiểm thử DB (Mục 3.1.3 / 3.2) | [`05_db_ket_qua_seed_va_prisma.png`](../../database/erd/05_db_ket_qua_seed_va_prisma.png) | Bảng thống kê 20 bảng, 50 thuốc, 62 lô và kiểm định toàn vẹn |

---

## 2. Từ điển dữ liệu chuẩn hóa (Cập nhật đồng bộ cho các Bảng 2.15 – 2.51 trong Báo cáo)

> **Lưu ý đồng bộ:** Trong bản nháp báo cáo cũ, Sprint 1 dùng tên bảng tiếng Anh (`Users`, `Roles`, `Medicines`...) còn Sprint 2–3 dùng tiếng Việt `snake_case`. Dưới đây là tên **MySQL thực tế (`01_schema.sql`)** kèm tên **Model Prisma (`schema.prisma`)** và giá trị hằng số khớp **Kế hoạch phân công nhóm** + `backend/src/common/constants/` để cập nhật thống nhất toàn báo cáo:

| Bảng báo cáo | US | Bảng MySQL (`01_schema.sql`) | Model Prisma | Các cột chính & Ràng buộc thực tế |
| :--- | :--- | :--- | :--- | :--- |
| **Bảng 2.15** | US01 | `vai_tro`<br>`nguoi_dung` | `Role`<br>`User` | `vai_tro`: `id`, `ma_vai_tro` (`VARCHAR` CHECK `'CUSTOMER'\|'ADMIN'`, UNIQUE), `ten_vai_tro`, `mo_ta`<br>`nguoi_dung`: `id`, `ho_ten`, `email` (UQ), `so_dien_thoai` (UQ), `mat_khau_hash`, `vai_tro_id` (FK), `so_lan_dang_nhap_sai`, `khoa_den_luc`, `trang_thai` (`ACTIVE\|LOCKED`), `lan_dang_nhap_cuoi` |
| **Bảng 2.19** | US04 | `nhom_thuoc`<br>`thuong_hieu`<br>`thuoc` | `Category`<br>`Brand`<br>`Medicine` | `nhom_thuoc`: `id`, `ma_nhom` (UQ), `ten_nhom`, `mo_ta`, `dang_hien_thi`, `nguoi_sua_id` (FK)<br>`thuong_hieu`: `id`, `ma_thuong_hieu` (UQ), `ten_thuong_hieu`, `quoc_gia`, `dang_hoat_dong`<br>`thuoc`: `id`, `ma_thuoc` (UQ), `ten_thuoc`, `ten_khong_dau` (IDX), `hoat_chat`, `hoat_chat_khong_dau` (IDX), `nhom_thuoc_id` (FK), `thuong_hieu_id` (FK), `gia_ban` (`DECIMAL(12,0) >=0`), `don_vi_tinh`, `hinh_anh_url`, `thanh_phan`, `cong_dung`, `lieu_dung`, `luu_y`, `la_thuoc_ke_don`, `da_an`, `ton_toi_thieu`, `nguoi_sua_id` (FK), `ngay_cap_nhat` |
| **Bảng 2.21** | US05 | `gio_hang`<br>`chi_tiet_gio` | `Cart`<br>`CartItem` | `gio_hang`: `id`, `nguoi_dung_id` (FK UNIQUE), `ngay_tao`, `ngay_cap_nhat`<br>`chi_tiet_gio`: `id`, `gio_hang_id` (FK), `thuoc_id` (FK), `so_luong` (`CHECK BETWEEN 1 AND 10`), `UNIQUE(gio_hang_id, thuoc_id)` |
| **Bảng 2.26** | US06 | `dia_chi`<br>`don_hang`<br>`chi_tiet_don` | `Address`<br>`Order`<br>`OrderItem` | `dia_chi`: `id`, `nguoi_dung_id` (FK), `ho_ten_nguoi_nhan`, `so_dien_thoai`, `dia_chi_chi_tiet`, `phuong_xa`, `quan_huyen`, `tinh_thanh`, `khu_vuc` (`NOI_THANH\|NGOAI_THANH\|TINH_KHAC`), `mac_dinh`<br>`don_hang`: `id`, `ma_don` (UQ), `nguoi_dung_id` (FK), `dia_chi_id` (FK), `ten_nguoi_nhan`, `sdt_nguoi_nhan`, `dia_chi_giao`, `hinh_thuc_nhan` (`DELIVERY\|PICKUP`), `phi_giao`, `ma_giam_gia_id` (FK), `tien_hang`, `tien_giam`, `tong_tien` (`DECIMAL(12,0)`), `trang_thai` (`PENDING\|CONFIRMED\|PROCESSING\|SHIPPING\|COMPLETED\|CANCELLED`), `trang_thai_thanh_toan` (`UNPAID\|PAID\|FAILED`), `can_don_thuoc`, `ngay_tao`<br>`chi_tiet_don`: `id`, `don_hang_id` (FK), `thuoc_id` (FK `RESTRICT`), `ten_thuoc_luc_mua`, `so_luong`, `don_gia`, `thanh_tien` |
| **Bảng 2.28** | US07 | `thanh_toan` | `Payment` | `id`, `don_hang_id` (FK), `phuong_thuc` (`COD\|BANK_TRANSFER\|E_WALLET`), `so_tien`, `trang_thai` (`UNPAID\|PAID\|FAILED`), `ma_giao_dich` (UQ), `phan_hoi_cong_tt`, `ngay_tao`, `ngay_thanh_toan` |
| **Bảng 2.30** | US08 | `don_thuoc` | `Prescription` | `id`, `don_hang_id` (FK UQ), `duong_dan_anh`, `ten_tep_goc`, `dinh_dang` (`jpg\|jpeg\|png`), `kich_thuoc_byte` (`<= 5242880`), `trang_thai` (`PENDING_REVIEW\|APPROVED\|REJECTED`), `nguoi_duyet_id` (FK), `ly_do_tu_choi`, `ngay_gui`, `ngay_duyet` |
| **Bảng 2.32 / 2.34** | US09, US10 | `lich_su_trang_thai`<br>`don_hang` | `OrderStatusHistory`<br>`Order` | `lich_su_trang_thai`: `id`, `don_hang_id` (FK), `trang_thai`, `ghi_chu`, `nguoi_thuc_hien_id` (FK), `thoi_gian`; `don_hang.ly_do_huy` |
| **Bảng 2.39** | US11 | `lo_thuoc`<br>`xuat_kho` | `Batch`<br>`StockOut` | `lo_thuoc`: `id`, `thuoc_id` (FK), `so_lo`, `han_dung` (`DATE`, IDX FEFO), `so_luong_nhap` (`>0`), `so_luong_ton` (`<= so_luong_nhap`), `gia_nhap`, `ngay_nhap`, `nguoi_nhap_id` (FK)<br>`xuat_kho`: `id`, `don_hang_id` (FK), `lo_thuoc_id` (FK), `so_luong`, `da_hoan_ton`, `ngay_xuat`, `ngay_hoan` |
| **Bảng 2.41** | US12 | `ma_giam_gia` | `Promotion` | `id`, `ma_code` (UQ), `ten_chuong_trinh`, `loai_giam` (`PERCENT\|AMOUNT`), `gia_tri`, `giam_toi_da`, `don_toi_thieu`, `ngay_bat_dau`, `ngay_ket_thuc`, `luot_toi_da`, `luot_da_dung`, `dang_hoat_dong`, `nguoi_tao_id` (FK) |
| **Bảng 2.43** | US13 | `cau_hoi`<br>`tra_loi` | `Question`<br>`Answer` | `cau_hoi`: `id`, `nguoi_dung_id` (FK), `thuoc_id` (FK NULL), `noi_dung`, `trang_thai` (`WAITING\|ANSWERED`), `ngay_gui`<br>`tra_loi`: `id`, `cau_hoi_id` (FK), `nguoi_tra_loi_id` (FK), `noi_dung`, `ngay_tra_loi` |
| **Bảng 2.45 / 2.47 / 2.49** | US14–US16 | Dùng các bảng trên | — | Bổ sung `thong_bao` (`id` INT, `nguoi_dung_id`, `tieu_de`, `noi_dung`, `loai`, `lien_ket_id`, `da_doc`, `ngay_tao`) phục vụ thông báo đặt hàng, duyệt đơn thuốc và tư vấn |
| **Bảng 2.51** | US17 | `nhat_ky` | `AuditLog` | `id` (`INT UNSIGNED`), `nguoi_dung_id` (FK), `hanh_dong`, `doi_tuong`, `doi_tuong_id`, `gia_tri_cu` (`JSON`), `gia_tri_moi` (`JSON`), `dia_chi_ip`, `thoi_gian` |

---

## 3. Ghi chú hoàn thiện các chỗ trống `[...]` liên quan tới Database trong Báo cáo

- **Mục 1.2.2.4 (Cơ sở dữ liệu):** Hệ quản trị cơ sở dữ liệu sử dụng là **MySQL 8.0** (Engine `InnoDB`, bộ mã `utf8mb4_unicode_ci`) kết hợp **Prisma ORM** (`backend/prisma/schema.prisma`).
- **Mục 2.5.2.5 (TC06 US03):** Bảng `thuoc` đã đánh chỉ mục `idx_thuoc_ten_kd`, `idx_thuoc_hc_kd`, `idx_thuoc_nhom_gia` và `FULLTEXT INDEX ft_thuoc_tim_kiem` trên 50 thuốc mẫu, bảo đảm thời gian phản hồi tìm kiếm dưới 3 giây.
- **Mục 3.1.3 (Tài khoản mẫu):** Sử dụng bảng tài khoản ở [`database/README.md`](../../database/README.md#4-tài-khoản-mẫu-trong-02_seedsql-mục-313-báo-cáo).
