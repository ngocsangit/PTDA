-- ============================================================================
-- HỆ THỐNG WEBSITE BÁN THUỐC TRỰC TUYẾN PHARMACITY (NHÓM 11 - 20261IT6071004)
-- Tệp: database/03_queries_check.sql
-- Mô tả: Các View và câu truy vấn kiểm tra dữ liệu, FEFO, cảnh báo hạn dùng
--        < 90 ngày, tồn tối thiểu và báo cáo doanh thu / top 10 thuốc bán chạy.
-- ============================================================================

USE `pharmacity`;

-- 1. View tổng tồn kho hợp lệ (chỉ tính lô còn hạn dùng > CURDATE())
CREATE OR REPLACE VIEW `vw_thuoc_ton_kho_hop_le` AS
SELECT
  t.id AS thuoc_id,
  t.ma_thuoc,
  t.ten_thuoc,
  nt.ten_nhom,
  th.ten_thuong_hieu,
  t.gia_ban,
  t.la_thuoc_ke_don,
  t.da_an,
  t.ton_toi_thieu,
  COALESCE(SUM(CASE WHEN l.han_dung > CURDATE() THEN l.so_luong_ton ELSE 0 END), 0) AS ton_kha_dung,
  COALESCE(SUM(CASE WHEN l.han_dung <= CURDATE() THEN l.so_luong_ton ELSE 0 END), 0) AS ton_het_han,
  MIN(CASE WHEN l.han_dung > CURDATE() AND l.so_luong_ton > 0 THEN l.han_dung END) AS han_dung_gan_nhat
FROM `thuoc` t
JOIN `nhom_thuoc` nt ON nt.id = t.nhom_thuoc_id
JOIN `thuong_hieu` th ON th.id = t.thuong_hieu_id
LEFT JOIN `lo_thuoc` l ON l.thuoc_id = t.id
GROUP BY
  t.id, t.ma_thuoc, t.ten_thuoc, nt.ten_nhom, th.ten_thuong_hieu,
  t.gia_ban, t.la_thuoc_ke_don, t.da_an, t.ton_toi_thieu;

-- 2. View cảnh báo lô thuốc sắp hết hạn (< 90 ngày) hoặc đã hết hạn (US11)
CREATE OR REPLACE VIEW `vw_canh_bao_lo_thuoc` AS
SELECT
  l.id AS lo_id,
  t.ma_thuoc,
  t.ten_thuoc,
  l.so_lo,
  l.han_dung,
  l.so_luong_ton,
  DATEDIFF(l.han_dung, CURDATE()) AS so_ngay_con_lai,
  CASE
    WHEN l.han_dung <= CURDATE() THEN 'EXPIRED'
    WHEN DATEDIFF(l.han_dung, CURDATE()) < 90 THEN 'EXPIRING_SOON'
    ELSE 'OK'
  END AS muc_canh_bao
FROM `lo_thuoc` l
JOIN `thuoc` t ON t.id = l.thuoc_id
WHERE l.so_luong_ton > 0
  AND DATEDIFF(l.han_dung, CURDATE()) < 90
ORDER BY l.han_dung ASC;

-- 3. View doanh thu theo ngày từ các đơn đã hoàn tất (US15)
CREATE OR REPLACE VIEW `vw_doanh_thu_theo_ngay` AS
SELECT
  DATE(dh.ngay_tao) AS ngay,
  COUNT(*) AS so_don_hoan_tat,
  SUM(dh.tien_hang) AS tong_tien_hang,
  SUM(dh.tien_giam) AS tong_giam_gia,
  SUM(dh.phi_giao) AS tong_phi_giao,
  SUM(dh.tong_tien) AS doanh_thu_thuc_thu
FROM `don_hang` dh
WHERE dh.trang_thai = 'COMPLETED'
GROUP BY DATE(dh.ngay_tao)
ORDER BY ngay DESC;

-- 4. View Top 10 thuốc bán chạy nhất từ đơn đã giao thành công (US15)
CREATE OR REPLACE VIEW `vw_top_10_thuoc_ban_chay` AS
SELECT
  t.id AS thuoc_id,
  t.ma_thuoc,
  t.ten_thuoc,
  SUM(ct.so_luong) AS tong_so_luong_ban,
  SUM(ct.thanh_tien) AS tong_doanh_thu_thuoc
FROM `chi_tiet_don` ct
JOIN `don_hang` dh ON dh.id = ct.don_hang_id
JOIN `thuoc` t ON t.id = ct.thuoc_id
WHERE dh.trang_thai = 'COMPLETED'
GROUP BY t.id, t.ma_thuoc, t.ten_thuoc
ORDER BY tong_so_luong_ban DESC, tong_doanh_thu_thuoc DESC
LIMIT 10;

-- 5. Kiểm tra số lượng bản ghi sau khi chạy 02_seed.sql
SELECT 'vai_tro' AS ten_bang, COUNT(*) AS so_dong FROM `vai_tro`
UNION ALL SELECT 'nguoi_dung', COUNT(*) FROM `nguoi_dung`
UNION ALL SELECT 'dia_chi', COUNT(*) FROM `dia_chi`
UNION ALL SELECT 'nhom_thuoc', COUNT(*) FROM `nhom_thuoc`
UNION ALL SELECT 'thuong_hieu', COUNT(*) FROM `thuong_hieu`
UNION ALL SELECT 'thuoc', COUNT(*) FROM `thuoc`
UNION ALL SELECT 'lo_thuoc', COUNT(*) FROM `lo_thuoc`
UNION ALL SELECT 'gio_hang', COUNT(*) FROM `gio_hang`
UNION ALL SELECT 'chi_tiet_gio', COUNT(*) FROM `chi_tiet_gio`
UNION ALL SELECT 'ma_giam_gia', COUNT(*) FROM `ma_giam_gia`
UNION ALL SELECT 'don_hang', COUNT(*) FROM `don_hang`
UNION ALL SELECT 'chi_tiet_don', COUNT(*) FROM `chi_tiet_don`
UNION ALL SELECT 'xuat_kho', COUNT(*) FROM `xuat_kho`
UNION ALL SELECT 'lich_su_trang_thai', COUNT(*) FROM `lich_su_trang_thai`
UNION ALL SELECT 'thanh_toan', COUNT(*) FROM `thanh_toan`
UNION ALL SELECT 'don_thuoc', COUNT(*) FROM `don_thuoc`
UNION ALL SELECT 'cau_hoi', COUNT(*) FROM `cau_hoi`
UNION ALL SELECT 'tra_loi', COUNT(*) FROM `tra_loi`
UNION ALL SELECT 'nhat_ky', COUNT(*) FROM `nhat_ky`
UNION ALL SELECT 'thong_bao', COUNT(*) FROM `thong_bao`;

-- 6. Truy vấn thử tìm kiếm không dấu theo tên/hoạt chất (US03)
SELECT id, ma_thuoc, ten_thuoc, hoat_chat, gia_ban, la_thuoc_ke_don
FROM `thuoc`
WHERE da_an = 0
  AND (ten_khong_dau LIKE '%para%' OR hoat_chat_khong_dau LIKE '%para%')
ORDER BY gia_ban ASC;

-- 7. Truy vấn thử chọn lô xuất theo FEFO cho thuốc_id = 1 (bỏ qua lô hết hạn)
SELECT id, so_lo, han_dung, so_luong_ton
FROM `lo_thuoc`
WHERE thuoc_id = 1
  AND han_dung > CURDATE()
  AND so_luong_ton > 0
ORDER BY han_dung ASC;
