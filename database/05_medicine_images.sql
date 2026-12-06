-- ============================================================================
-- HỆ THỐNG WEBSITE BÁN THUỐC TRỰC TUYẾN PHARMACITY (NHÓM 11 - 20261IT6071004)
-- Tệp: database/05_medicine_images.sql
-- Mô tả: Cập nhật đường dẫn ảnh cho 50 thuốc mẫu (TH001..TH050) về thư mục
--        tĩnh của Backend (/uploads/medicines/th001.jpg .. th050.jpg), khớp
--        với các tệp ảnh trong backend/uploads/medicines/.
-- Lưu ý: Dùng an toàn cho DB đã nạp dữ liệu trước đó; không ghi đè các ảnh
--        đã được Admin tải lên riêng (/uploads/medicines/<uuid>.jpg).
-- ============================================================================

USE `pharmacity`;
SET NAMES utf8mb4;

SET @old_sql_safe_updates = @@SQL_SAFE_UPDATES;
SET SQL_SAFE_UPDATES = 0;

UPDATE `thuoc`
SET `hinh_anh_url` = CASE `ma_thuoc`
    WHEN 'TH001' THEN '/uploads/medicines/th001.jpg'
    WHEN 'TH002' THEN '/uploads/medicines/th002.jpg'
    WHEN 'TH003' THEN '/uploads/medicines/th003.jpg'
    WHEN 'TH004' THEN '/uploads/medicines/th004.jpg'
    WHEN 'TH005' THEN '/uploads/medicines/th005.jpg'
    WHEN 'TH006' THEN '/uploads/medicines/th006.jpg'
    WHEN 'TH007' THEN '/uploads/medicines/th007.jpg'
    WHEN 'TH008' THEN '/uploads/medicines/th008.jpg'
    WHEN 'TH009' THEN '/uploads/medicines/th009.jpg'
    WHEN 'TH010' THEN '/uploads/medicines/th010.jpg'
    WHEN 'TH011' THEN '/uploads/medicines/th011.jpg'
    WHEN 'TH012' THEN '/uploads/medicines/th012.jpg'
    WHEN 'TH013' THEN '/uploads/medicines/th013.jpg'
    WHEN 'TH014' THEN '/uploads/medicines/th014.jpg'
    WHEN 'TH015' THEN '/uploads/medicines/th015.jpg'
    WHEN 'TH016' THEN '/uploads/medicines/th016.jpg'
    WHEN 'TH017' THEN '/uploads/medicines/th017.jpg'
    WHEN 'TH018' THEN '/uploads/medicines/th018.jpg'
    WHEN 'TH019' THEN '/uploads/medicines/th019.jpg'
    WHEN 'TH020' THEN '/uploads/medicines/th020.jpg'
    WHEN 'TH021' THEN '/uploads/medicines/th021.jpg'
    WHEN 'TH022' THEN '/uploads/medicines/th022.jpg'
    WHEN 'TH023' THEN '/uploads/medicines/th023.jpg'
    WHEN 'TH024' THEN '/uploads/medicines/th024.jpg'
    WHEN 'TH025' THEN '/uploads/medicines/th025.jpg'
    WHEN 'TH026' THEN '/uploads/medicines/th026.jpg'
    WHEN 'TH027' THEN '/uploads/medicines/th027.jpg'
    WHEN 'TH028' THEN '/uploads/medicines/th028.jpg'
    WHEN 'TH029' THEN '/uploads/medicines/th029.jpg'
    WHEN 'TH030' THEN '/uploads/medicines/th030.jpg'
    WHEN 'TH031' THEN '/uploads/medicines/th031.jpg'
    WHEN 'TH032' THEN '/uploads/medicines/th032.jpg'
    WHEN 'TH033' THEN '/uploads/medicines/th033.jpg'
    WHEN 'TH034' THEN '/uploads/medicines/th034.jpg'
    WHEN 'TH035' THEN '/uploads/medicines/th035.jpg'
    WHEN 'TH036' THEN '/uploads/medicines/th036.jpg'
    WHEN 'TH037' THEN '/uploads/medicines/th037.jpg'
    WHEN 'TH038' THEN '/uploads/medicines/th038.jpg'
    WHEN 'TH039' THEN '/uploads/medicines/th039.jpg'
    WHEN 'TH040' THEN '/uploads/medicines/th040.jpg'
    WHEN 'TH041' THEN '/uploads/medicines/th041.jpg'
    WHEN 'TH042' THEN '/uploads/medicines/th042.jpg'
    WHEN 'TH043' THEN '/uploads/medicines/th043.jpg'
    WHEN 'TH044' THEN '/uploads/medicines/th044.jpg'
    WHEN 'TH045' THEN '/uploads/medicines/th045.jpg'
    WHEN 'TH046' THEN '/uploads/medicines/th046.jpg'
    WHEN 'TH047' THEN '/uploads/medicines/th047.jpg'
    WHEN 'TH048' THEN '/uploads/medicines/th048.jpg'
    WHEN 'TH049' THEN '/uploads/medicines/th049.jpg'
    WHEN 'TH050' THEN '/uploads/medicines/th050.jpg'
    ELSE `hinh_anh_url`
END
WHERE `ma_thuoc` IN (
    'TH001', 'TH002', 'TH003', 'TH004', 'TH005',
    'TH006', 'TH007', 'TH008', 'TH009', 'TH010',
    'TH011', 'TH012', 'TH013', 'TH014', 'TH015',
    'TH016', 'TH017', 'TH018', 'TH019', 'TH020',
    'TH021', 'TH022', 'TH023', 'TH024', 'TH025',
    'TH026', 'TH027', 'TH028', 'TH029', 'TH030',
    'TH031', 'TH032', 'TH033', 'TH034', 'TH035',
    'TH036', 'TH037', 'TH038', 'TH039', 'TH040',
    'TH041', 'TH042', 'TH043', 'TH044', 'TH045',
    'TH046', 'TH047', 'TH048', 'TH049', 'TH050'
)
AND (`hinh_anh_url` IS NULL OR TRIM(`hinh_anh_url`) = '' OR `hinh_anh_url` LIKE '/images/medicines/%');

SET SQL_SAFE_UPDATES = @old_sql_safe_updates;

-- Kiểm tra kết quả cập nhật đường dẫn ảnh thuốc
SELECT
    COUNT(*) AS tong_so_thuoc,
    SUM(CASE WHEN `hinh_anh_url` LIKE '/uploads/medicines/%' THEN 1 ELSE 0 END) AS so_thuoc_co_anh_uploads
FROM `thuoc`;
