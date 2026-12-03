-- ============================================================================
-- HỆ THỐNG WEBSITE BÁN THUỐC TRỰC TUYẾN PHARMACITY (NHÓM 11 - 20261IT6071004)
-- Tệp: database/01_schema.sql
-- Mô tả: Khởi tạo CSDL MySQL 8, tạo 20 bảng theo đúng thứ tự phụ thuộc,
--        khóa chính (INT AUTO_INCREMENT tránh BigInt ở Prisma), khóa ngoại,
--        chỉ mục tìm kiếm và các ràng buộc CHECK/UNIQUE.
-- Quy ước đồng bộ Kế hoạch phân công nhóm:
--   - Chỉ có đúng 2 vai trò: CUSTOMER và ADMIN (không có PHARMACIST).
--   - Các cột trạng thái/loại dùng VARCHAR + CHECK để Prisma ánh xạ String
--     và lấy giá trị từ common/constants.
--   - Tiền tệ dùng DECIMAL(12,0).
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `pharmacity`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `pharmacity`;

-- Xóa bảng theo thứ tự ngược lại nếu chạy lại script từ đầu
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `thong_bao`;
DROP TABLE IF EXISTS `nhat_ky`;
DROP TABLE IF EXISTS `tra_loi`;
DROP TABLE IF EXISTS `cau_hoi`;
DROP TABLE IF EXISTS `don_thuoc`;
DROP TABLE IF EXISTS `thanh_toan`;
DROP TABLE IF EXISTS `lich_su_trang_thai`;
DROP TABLE IF EXISTS `xuat_kho`;
DROP TABLE IF EXISTS `chi_tiet_don`;
DROP TABLE IF EXISTS `don_hang`;
DROP TABLE IF EXISTS `ma_giam_gia`;
DROP TABLE IF EXISTS `chi_tiet_gio`;
DROP TABLE IF EXISTS `gio_hang`;
DROP TABLE IF EXISTS `lo_thuoc`;
DROP TABLE IF EXISTS `thuoc`;
DROP TABLE IF EXISTS `thuong_hieu`;
DROP TABLE IF EXISTS `nhom_thuoc`;
DROP TABLE IF EXISTS `dia_chi`;
DROP TABLE IF EXISTS `nguoi_dung`;
DROP TABLE IF EXISTS `vai_tro`;
SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. Bảng vai_tro (US01): Chỉ có đúng 2 vai trò CUSTOMER và ADMIN
-- ----------------------------------------------------------------------------
CREATE TABLE `vai_tro` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `ma_vai_tro` VARCHAR(20) NOT NULL,
  `ten_vai_tro` VARCHAR(100) NOT NULL,
  `mo_ta` VARCHAR(255) NULL,
  `ngay_tao` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_vai_tro_ma` (`ma_vai_tro`),
  CONSTRAINT `chk_vai_tro_ma` CHECK (`ma_vai_tro` IN ('CUSTOMER', 'ADMIN'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Bảng nguoi_dung (US01, US14, US17): Tài khoản, khóa tạm 5 lần sai, bảo mật
-- ----------------------------------------------------------------------------
CREATE TABLE `nguoi_dung` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `ho_ten` VARCHAR(150) NOT NULL,
  `email` VARCHAR(150) NULL,
  `so_dien_thoai` VARCHAR(20) NULL,
  `mat_khau_hash` VARCHAR(255) NOT NULL COMMENT 'Mật khẩu băm bcrypt có muối, không lưu dạng rõ',
  `vai_tro_id` INT UNSIGNED NOT NULL,
  `so_lan_dang_nhap_sai` INT UNSIGNED NOT NULL DEFAULT 0,
  `khoa_den_luc` DATETIME NULL COMMENT 'Khóa tạm 15 phút khi đăng nhập sai 5 lần liên tiếp',
  `trang_thai` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  `lan_dang_nhap_cuoi` DATETIME NULL,
  `ngay_tao` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_nguoi_dung_email` (`email`),
  UNIQUE KEY `uq_nguoi_dung_sdt` (`so_dien_thoai`),
  KEY `idx_nguoi_dung_vai_tro` (`vai_tro_id`),
  CONSTRAINT `fk_nguoi_dung_vai_tro`
    FOREIGN KEY (`vai_tro_id`) REFERENCES `vai_tro` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `chk_nguoi_dung_lien_he`
    CHECK (`email` IS NOT NULL OR `so_dien_thoai` IS NOT NULL),
  CONSTRAINT `chk_nguoi_dung_tt`
    CHECK (`trang_thai` IN ('ACTIVE', 'LOCKED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. Bảng dia_chi (US06, US14): Sổ địa chỉ giao hàng của khách hàng
-- ----------------------------------------------------------------------------
CREATE TABLE `dia_chi` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nguoi_dung_id` INT UNSIGNED NOT NULL,
  `ho_ten_nguoi_nhan` VARCHAR(150) NOT NULL,
  `so_dien_thoai` VARCHAR(20) NOT NULL,
  `dia_chi_chi_tiet` VARCHAR(255) NOT NULL,
  `phuong_xa` VARCHAR(100) NULL,
  `quan_huyen` VARCHAR(100) NULL,
  `tinh_thanh` VARCHAR(100) NOT NULL,
  `khu_vuc` VARCHAR(30) NOT NULL DEFAULT 'NOI_THANH'
    COMMENT 'Dùng để tính phí giao hàng theo khu vực',
  `mac_dinh` TINYINT(1) NOT NULL DEFAULT 0,
  `ngay_tao` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_dia_chi_nguoi_dung` (`nguoi_dung_id`, `mac_dinh`),
  CONSTRAINT `fk_dia_chi_nguoi_dung`
    FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_dia_chi_khu_vuc`
    CHECK (`khu_vuc` IN ('NOI_THANH', 'NGOAI_THANH', 'TINH_KHAC'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. Bảng nhom_thuoc (US02, US03, US04): Nhóm / danh mục thuốc
-- ----------------------------------------------------------------------------
CREATE TABLE `nhom_thuoc` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `ma_nhom` VARCHAR(50) NOT NULL,
  `ten_nhom` VARCHAR(150) NOT NULL,
  `mo_ta` TEXT NULL,
  `dang_hien_thi` TINYINT(1) NOT NULL DEFAULT 1,
  `nguoi_sua_id` INT UNSIGNED NULL,
  `ngay_tao` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_nhom_thuoc_ma` (`ma_nhom`),
  KEY `idx_nhom_thuoc_hien_thi` (`dang_hien_thi`),
  CONSTRAINT `fk_nhom_thuoc_nguoi_sua`
    FOREIGN KEY (`nguoi_sua_id`) REFERENCES `nguoi_dung` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Bảng thuong_hieu (US02, US03, US04): Thương hiệu / nhà sản xuất
-- ----------------------------------------------------------------------------
CREATE TABLE `thuong_hieu` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `ma_thuong_hieu` VARCHAR(50) NOT NULL,
  `ten_thuong_hieu` VARCHAR(150) NOT NULL,
  `quoc_gia` VARCHAR(100) NULL,
  `dang_hoat_dong` TINYINT(1) NOT NULL DEFAULT 1,
  `ngay_tao` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_thuong_hieu_ma` (`ma_thuong_hieu`),
  KEY `idx_thuong_hieu_ten` (`ten_thuong_hieu`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. Bảng thuoc (US02, US03, US04, US11): Sản phẩm thuốc + chỉ mục tìm không dấu
-- ----------------------------------------------------------------------------
CREATE TABLE `thuoc` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `ma_thuoc` VARCHAR(50) NOT NULL,
  `ten_thuoc` VARCHAR(255) NOT NULL,
  `ten_khong_dau` VARCHAR(255) NOT NULL COMMENT 'Tên chuẩn hóa không dấu phục vụ tìm kiếm US03',
  `hoat_chat` VARCHAR(255) NOT NULL,
  `hoat_chat_khong_dau` VARCHAR(255) NOT NULL COMMENT 'Hoạt chất chuẩn hóa không dấu phục vụ tìm kiếm US03',
  `nhom_thuoc_id` INT UNSIGNED NOT NULL,
  `thuong_hieu_id` INT UNSIGNED NOT NULL,
  `gia_ban` DECIMAL(12,0) NOT NULL,
  `don_vi_tinh` VARCHAR(50) NOT NULL,
  `hinh_anh_url` VARCHAR(500) NULL,
  `thanh_phan` TEXT NOT NULL,
  `cong_dung` TEXT NOT NULL,
  `lieu_dung` TEXT NOT NULL,
  `luu_y` TEXT NULL,
  `la_thuoc_ke_don` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1 = Thuốc kê đơn (cần ảnh đơn thuốc)',
  `da_an` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1 = Đã ẩn (thuốc đã bán chỉ ẩn, không xóa)',
  `ton_toi_thieu` INT UNSIGNED NOT NULL DEFAULT 10 COMMENT 'Mức tồn tối thiểu để cảnh báo nhập hàng',
  `nguoi_sua_id` INT UNSIGNED NULL,
  `ngay_tao` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_thuoc_ma` (`ma_thuoc`),
  KEY `idx_thuoc_ten_kd` (`ten_khong_dau`),
  KEY `idx_thuoc_hc_kd` (`hoat_chat_khong_dau`),
  KEY `idx_thuoc_nhom_gia` (`nhom_thuoc_id`, `da_an`, `gia_ban`),
  KEY `idx_thuoc_thuong_hieu` (`thuong_hieu_id`),
  FULLTEXT KEY `ft_thuoc_tim_kiem` (`ten_thuoc`, `ten_khong_dau`, `hoat_chat`, `hoat_chat_khong_dau`),
  CONSTRAINT `fk_thuoc_nhom`
    FOREIGN KEY (`nhom_thuoc_id`) REFERENCES `nhom_thuoc` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_thuoc_thuong_hieu`
    FOREIGN KEY (`thuong_hieu_id`) REFERENCES `thuong_hieu` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_thuoc_nguoi_sua`
    FOREIGN KEY (`nguoi_sua_id`) REFERENCES `nguoi_dung` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_thuoc_gia` CHECK (`gia_ban` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. Bảng lo_thuoc (US11): Quản lý tồn kho theo lô và hạn dùng (FEFO)
-- ----------------------------------------------------------------------------
CREATE TABLE `lo_thuoc` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `thuoc_id` INT UNSIGNED NOT NULL,
  `so_lo` VARCHAR(80) NOT NULL,
  `han_dung` DATE NOT NULL,
  `so_luong_nhap` INT UNSIGNED NOT NULL,
  `so_luong_ton` INT UNSIGNED NOT NULL,
  `gia_nhap` DECIMAL(12,0) NULL,
  `ngay_nhap` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `nguoi_nhap_id` INT UNSIGNED NULL,
  `ghi_chu` VARCHAR(255) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_lo_thuoc_solo` (`thuoc_id`, `so_lo`),
  KEY `idx_lo_thuoc_fefo` (`thuoc_id`, `han_dung`, `so_luong_ton`),
  CONSTRAINT `fk_lo_thuoc_thuoc`
    FOREIGN KEY (`thuoc_id`) REFERENCES `thuoc` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lo_thuoc_nguoi_nhap`
    FOREIGN KEY (`nguoi_nhap_id`) REFERENCES `nguoi_dung` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_lo_thuoc_sl_nhap` CHECK (`so_luong_nhap` > 0),
  CONSTRAINT `chk_lo_thuoc_sl_ton` CHECK (`so_luong_ton` <= `so_luong_nhap`),
  CONSTRAINT `chk_lo_thuoc_gia_nhap` CHECK (`gia_nhap` IS NULL OR `gia_nhap` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. Bảng gio_hang (US05): Giỏ hàng lưu bền vững theo người dùng
-- ----------------------------------------------------------------------------
CREATE TABLE `gio_hang` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nguoi_dung_id` INT UNSIGNED NOT NULL,
  `ngay_tao` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_gio_hang_nguoi_dung` (`nguoi_dung_id`),
  CONSTRAINT `fk_gio_hang_nguoi_dung`
    FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. Bảng chi_tiet_gio (US05): Chi tiết giỏ hàng (giới hạn 1..10 mỗi loại)
-- ----------------------------------------------------------------------------
CREATE TABLE `chi_tiet_gio` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `gio_hang_id` INT UNSIGNED NOT NULL,
  `thuoc_id` INT UNSIGNED NOT NULL,
  `so_luong` INT UNSIGNED NOT NULL,
  `ngay_them` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_chi_tiet_gio_thuoc` (`gio_hang_id`, `thuoc_id`),
  KEY `idx_chi_tiet_gio_thuoc` (`thuoc_id`),
  CONSTRAINT `fk_chi_tiet_gio_gio_hang`
    FOREIGN KEY (`gio_hang_id`) REFERENCES `gio_hang` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_chi_tiet_gio_thuoc`
    FOREIGN KEY (`thuoc_id`) REFERENCES `thuoc` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_chi_tiet_gio_sl` CHECK (`so_luong` BETWEEN 1 AND 10)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 10. Bảng ma_giam_gia (US12): Mã giảm giá và chương trình khuyến mãi
-- ----------------------------------------------------------------------------
CREATE TABLE `ma_giam_gia` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `ma_code` VARCHAR(50) NOT NULL,
  `ten_chuong_trinh` VARCHAR(200) NOT NULL,
  `mo_ta` TEXT NULL,
  `loai_giam` VARCHAR(20) NOT NULL,
  `gia_tri` DECIMAL(12,0) NOT NULL,
  `giam_toi_da` DECIMAL(12,0) NULL,
  `don_toi_thieu` DECIMAL(12,0) NOT NULL DEFAULT 0,
  `ngay_bat_dau` DATETIME NOT NULL,
  `ngay_ket_thuc` DATETIME NOT NULL,
  `luot_toi_da` INT UNSIGNED NOT NULL,
  `luot_da_dung` INT UNSIGNED NOT NULL DEFAULT 0,
  `dang_hoat_dong` TINYINT(1) NOT NULL DEFAULT 1,
  `nguoi_tao_id` INT UNSIGNED NULL,
  `ngay_tao` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_ma_giam_gia_code` (`ma_code`),
  KEY `idx_mgg_thoi_han` (`dang_hoat_dong`, `ngay_bat_dau`, `ngay_ket_thuc`),
  CONSTRAINT `fk_mgg_nguoi_tao`
    FOREIGN KEY (`nguoi_tao_id`) REFERENCES `nguoi_dung` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_mgg_loai_giam` CHECK (`loai_giam` IN ('PERCENT', 'AMOUNT')),
  CONSTRAINT `chk_mgg_gia_tri` CHECK (`gia_tri` > 0),
  CONSTRAINT `chk_mgg_don_toi_thieu` CHECK (`don_toi_thieu` >= 0),
  CONSTRAINT `chk_mgg_thoi_gian` CHECK (`ngay_ket_thuc` > `ngay_bat_dau`),
  CONSTRAINT `chk_mgg_luot` CHECK (`luot_toi_da` > 0 AND `luot_da_dung` <= `luot_toi_da`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 11. Bảng don_hang (US06, US07, US08, US09, US10, US12, US14, US15)
-- ----------------------------------------------------------------------------
CREATE TABLE `don_hang` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `ma_don` VARCHAR(40) NOT NULL,
  `nguoi_dung_id` INT UNSIGNED NOT NULL,
  `dia_chi_id` INT UNSIGNED NULL,
  `ten_nguoi_nhan` VARCHAR(150) NOT NULL COMMENT 'Lưu snapshot thông tin nhận tại thời điểm đặt',
  `sdt_nguoi_nhan` VARCHAR(20) NOT NULL,
  `dia_chi_giao` VARCHAR(500) NOT NULL,
  `hinh_thuc_nhan` VARCHAR(20) NOT NULL DEFAULT 'DELIVERY',
  `phi_giao` DECIMAL(12,0) NOT NULL DEFAULT 0,
  `ma_giam_gia_id` INT UNSIGNED NULL,
  `tien_hang` DECIMAL(12,0) NOT NULL,
  `tien_giam` DECIMAL(12,0) NOT NULL DEFAULT 0,
  `tong_tien` DECIMAL(12,0) NOT NULL,
  `trang_thai` VARCHAR(30) NOT NULL DEFAULT 'PENDING',
  `trang_thai_thanh_toan` VARCHAR(20) NOT NULL DEFAULT 'UNPAID',
  `can_don_thuoc` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1 = Đơn có ít nhất 1 thuốc kê đơn',
  `ly_do_huy` VARCHAR(500) NULL,
  `ghi_chu` VARCHAR(500) NULL,
  `ngay_tao` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_cap_nhat` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_don_hang_ma` (`ma_don`),
  KEY `idx_don_hang_nguoi_dung` (`nguoi_dung_id`, `ngay_tao`),
  KEY `idx_don_hang_trang_thai` (`trang_thai`, `ngay_tao`),
  KEY `idx_don_hang_bao_cao` (`trang_thai`, `ngay_tao`, `tong_tien`),
  CONSTRAINT `fk_don_hang_nguoi_dung`
    FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_don_hang_dia_chi`
    FOREIGN KEY (`dia_chi_id`) REFERENCES `dia_chi` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_don_hang_mgg`
    FOREIGN KEY (`ma_giam_gia_id`) REFERENCES `ma_giam_gia` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_don_hang_ht_nhan` CHECK (`hinh_thuc_nhan` IN ('DELIVERY', 'PICKUP')),
  CONSTRAINT `chk_don_hang_tt`
    CHECK (`trang_thai` IN ('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPING', 'COMPLETED', 'CANCELLED')),
  CONSTRAINT `chk_don_hang_tttt`
    CHECK (`trang_thai_thanh_toan` IN ('UNPAID', 'PAID', 'FAILED')),
  CONSTRAINT `chk_don_hang_tien`
    CHECK (`phi_giao` >= 0 AND `tien_hang` >= 0 AND `tien_giam` >= 0 AND `tong_tien` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 12. Bảng chi_tiet_don (US06, US15, US16): Thuốc đã bán dùng RESTRICT chống xóa
-- ----------------------------------------------------------------------------
CREATE TABLE `chi_tiet_don` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `don_hang_id` INT UNSIGNED NOT NULL,
  `thuoc_id` INT UNSIGNED NOT NULL,
  `ten_thuoc_luc_mua` VARCHAR(255) NOT NULL,
  `so_luong` INT UNSIGNED NOT NULL,
  `don_gia` DECIMAL(12,0) NOT NULL,
  `thanh_tien` DECIMAL(12,0) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_chi_tiet_don_thuoc` (`don_hang_id`, `thuoc_id`),
  KEY `idx_chi_tiet_don_thuoc` (`thuoc_id`),
  CONSTRAINT `fk_chi_tiet_don_don_hang`
    FOREIGN KEY (`don_hang_id`) REFERENCES `don_hang` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_chi_tiet_don_thuoc`
    FOREIGN KEY (`thuoc_id`) REFERENCES `thuoc` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `chk_chi_tiet_don_sl` CHECK (`so_luong` > 0),
  CONSTRAINT `chk_chi_tiet_don_gia` CHECK (`don_gia` >= 0 AND `thanh_tien` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 13. Bảng xuat_kho (US11): Truy vết lô xuất FEFO & hoàn tồn chính xác khi hủy đơn
-- ----------------------------------------------------------------------------
CREATE TABLE `xuat_kho` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `don_hang_id` INT UNSIGNED NOT NULL,
  `lo_thuoc_id` INT UNSIGNED NOT NULL,
  `so_luong` INT UNSIGNED NOT NULL,
  `da_hoan_ton` TINYINT(1) NOT NULL DEFAULT 0,
  `ngay_xuat` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_hoan` DATETIME NULL,
  PRIMARY KEY (`id`),
  KEY `idx_xuat_kho_don` (`don_hang_id`),
  KEY `idx_xuat_kho_lo` (`lo_thuoc_id`),
  CONSTRAINT `fk_xuat_kho_don_hang`
    FOREIGN KEY (`don_hang_id`) REFERENCES `don_hang` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_xuat_kho_lo_thuoc`
    FOREIGN KEY (`lo_thuoc_id`) REFERENCES `lo_thuoc` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `chk_xuat_kho_sl` CHECK (`so_luong` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 14. Bảng lich_su_trang_thai (US09, US10): Dòng thời gian chuyển trạng thái đơn
-- ----------------------------------------------------------------------------
CREATE TABLE `lich_su_trang_thai` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `don_hang_id` INT UNSIGNED NOT NULL,
  `trang_thai` VARCHAR(30) NOT NULL,
  `ghi_chu` VARCHAR(500) NULL,
  `nguoi_thuc_hien_id` INT UNSIGNED NULL,
  `thoi_gian` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_lstt_don_hang` (`don_hang_id`, `thoi_gian`),
  CONSTRAINT `fk_lstt_don_hang`
    FOREIGN KEY (`don_hang_id`) REFERENCES `don_hang` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_lstt_nguoi_thuc_hien`
    FOREIGN KEY (`nguoi_thuc_hien_id`) REFERENCES `nguoi_dung` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_lstt_tt`
    CHECK (`trang_thai` IN ('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPING', 'COMPLETED', 'CANCELLED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 15. Bảng thanh_toan (US07): Thanh toán (COD, chuyển khoản, ví điện tử sandbox)
--     Không lưu số thẻ của khách hàng.
-- ----------------------------------------------------------------------------
CREATE TABLE `thanh_toan` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `don_hang_id` INT UNSIGNED NOT NULL,
  `phuong_thuc` VARCHAR(30) NOT NULL,
  `so_tien` DECIMAL(12,0) NOT NULL,
  `trang_thai` VARCHAR(20) NOT NULL DEFAULT 'UNPAID',
  `ma_giao_dich` VARCHAR(100) NULL,
  `phan_hoi_cong_tt` VARCHAR(255) NULL,
  `ngay_tao` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_thanh_toan` DATETIME NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_thanh_toan_ma_gd` (`ma_giao_dich`),
  KEY `idx_thanh_toan_don` (`don_hang_id`, `trang_thai`),
  CONSTRAINT `fk_thanh_toan_don_hang`
    FOREIGN KEY (`don_hang_id`) REFERENCES `don_hang` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_thanh_toan_pt` CHECK (`phuong_thuc` IN ('COD', 'BANK_TRANSFER', 'E_WALLET')),
  CONSTRAINT `chk_thanh_toan_tt` CHECK (`trang_thai` IN ('UNPAID', 'PAID', 'FAILED')),
  CONSTRAINT `chk_thanh_toan_tien` CHECK (`so_tien` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 16. Bảng don_thuoc (US08, US17): Ảnh đơn thuốc (lưu ngoài thư mục công khai)
-- ----------------------------------------------------------------------------
CREATE TABLE `don_thuoc` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `don_hang_id` INT UNSIGNED NOT NULL,
  `duong_dan_anh` VARCHAR(500) NOT NULL COMMENT 'Đường dẫn nội bộ storage/prescriptions/..., chỉ ADMIN và chủ đơn truy cập qua API',
  `ten_tep_goc` VARCHAR(255) NOT NULL,
  `dinh_dang` VARCHAR(10) NOT NULL,
  `kich_thuoc_byte` INT UNSIGNED NOT NULL COMMENT 'Tối đa 5 MB = 5242880 byte',
  `trang_thai` VARCHAR(30) NOT NULL DEFAULT 'PENDING_REVIEW',
  `nguoi_duyet_id` INT UNSIGNED NULL,
  `ly_do_tu_choi` VARCHAR(500) NULL,
  `ngay_gui` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ngay_duyet` DATETIME NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_don_thuoc_don_hang` (`don_hang_id`),
  KEY `idx_don_thuoc_trang_thai` (`trang_thai`, `ngay_gui`),
  CONSTRAINT `fk_don_thuoc_don_hang`
    FOREIGN KEY (`don_hang_id`) REFERENCES `don_hang` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_don_thuoc_nguoi_duyet`
    FOREIGN KEY (`nguoi_duyet_id`) REFERENCES `nguoi_dung` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_don_thuoc_ext` CHECK (`dinh_dang` IN ('jpg', 'jpeg', 'png')),
  CONSTRAINT `chk_don_thuoc_tt` CHECK (`trang_thai` IN ('PENDING_REVIEW', 'APPROVED', 'REJECTED')),
  CONSTRAINT `chk_don_thuoc_size` CHECK (`kich_thuoc_byte` > 0 AND `kich_thuoc_byte` <= 5242880)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 17. Bảng cau_hoi (US13): Câu hỏi tư vấn thuốc của khách hàng
-- ----------------------------------------------------------------------------
CREATE TABLE `cau_hoi` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nguoi_dung_id` INT UNSIGNED NOT NULL,
  `thuoc_id` INT UNSIGNED NULL,
  `noi_dung` TEXT NOT NULL,
  `trang_thai` VARCHAR(20) NOT NULL DEFAULT 'WAITING',
  `ngay_gui` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_cau_hoi_nguoi_dung` (`nguoi_dung_id`, `ngay_gui`),
  KEY `idx_cau_hoi_trang_thai` (`trang_thai`, `ngay_gui`),
  CONSTRAINT `fk_cau_hoi_nguoi_dung`
    FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_cau_hoi_thuoc`
    FOREIGN KEY (`thuoc_id`) REFERENCES `thuoc` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_cau_hoi_tt` CHECK (`trang_thai` IN ('WAITING', 'ANSWERED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 18. Bảng tra_loi (US13): Nội dung phản hồi từ quản trị viên
-- ----------------------------------------------------------------------------
CREATE TABLE `tra_loi` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `cau_hoi_id` INT UNSIGNED NOT NULL,
  `nguoi_tra_loi_id` INT UNSIGNED NOT NULL,
  `noi_dung` TEXT NOT NULL,
  `ngay_tra_loi` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_tra_loi_cau_hoi` (`cau_hoi_id`, `ngay_tra_loi`),
  CONSTRAINT `fk_tra_loi_cau_hoi`
    FOREIGN KEY (`cau_hoi_id`) REFERENCES `cau_hoi` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_tra_loi_nguoi_tra_loi`
    FOREIGN KEY (`nguoi_tra_loi_id`) REFERENCES `nguoi_dung` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 19. Bảng nhat_ky (US17): Nhật ký thao tác quan trọng (chỉ ghi thêm)
-- ----------------------------------------------------------------------------
CREATE TABLE `nhat_ky` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nguoi_dung_id` INT UNSIGNED NULL,
  `hanh_dong` VARCHAR(100) NOT NULL,
  `doi_tuong` VARCHAR(100) NOT NULL,
  `doi_tuong_id` INT UNSIGNED NULL,
  `gia_tri_cu` JSON NULL,
  `gia_tri_moi` JSON NULL,
  `dia_chi_ip` VARCHAR(45) NULL,
  `thoi_gian` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_nhat_ky_nguoi_dung` (`nguoi_dung_id`, `thoi_gian`),
  KEY `idx_nhat_ky_hanh_dong` (`hanh_dong`, `thoi_gian`),
  KEY `idx_nhat_ky_thoi_gian` (`thoi_gian`),
  CONSTRAINT `fk_nhat_ky_nguoi_dung`
    FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 20. Bảng thong_bao (US06, US08, US09, US10, US13): Thông báo trong hệ thống
-- ----------------------------------------------------------------------------
CREATE TABLE `thong_bao` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nguoi_dung_id` INT UNSIGNED NOT NULL,
  `tieu_de` VARCHAR(200) NOT NULL,
  `noi_dung` VARCHAR(500) NOT NULL,
  `loai` VARCHAR(50) NOT NULL,
  `lien_ket_id` INT UNSIGNED NULL,
  `da_doc` TINYINT(1) NOT NULL DEFAULT 0,
  `ngay_tao` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_thong_bao_user_doc` (`nguoi_dung_id`, `da_doc`, `ngay_tao`),
  CONSTRAINT `fk_thong_bao_nguoi_dung`
    FOREIGN KEY (`nguoi_dung_id`) REFERENCES `nguoi_dung` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
