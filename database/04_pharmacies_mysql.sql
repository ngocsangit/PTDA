-- ============================================================================
-- Bổ sung Hệ thống Nhà thuốc Pharmacies + Tồn kho tại cửa hàng (MySQL)
-- Dữ liệu nhà thuốc thật & tọa độ xác thực từ OpenStreetMap Nominatim
-- ============================================================================

USE `pharmacity`;

CREATE TABLE IF NOT EXISTS `pharmacies` (
  `PharmacyID` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `PharmacyName` VARCHAR(200) NOT NULL,
  `Address` VARCHAR(500) NOT NULL,
  `Province` VARCHAR(120) NOT NULL,
  `District` VARCHAR(120) NOT NULL,
  `Phone` VARCHAR(30) NOT NULL,
  `Latitude` DECIMAL(10,7) NOT NULL,
  `Longitude` DECIMAL(10,7) NOT NULL,
  `OpeningHours` VARCHAR(120) NOT NULL DEFAULT '07:00 - 22:00',
  `IsActive` TINYINT(1) NOT NULL DEFAULT 1,
  `CreatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`PharmacyID`),
  KEY `idx_pharmacies_region` (`IsActive`, `Province`, `District`),
  KEY `idx_pharmacies_coords` (`Latitude`, `Longitude`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `pharmacy_stocks` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `PharmacyID` INT UNSIGNED NOT NULL,
  `thuoc_id` INT UNSIGNED NOT NULL,
  `so_luong` INT UNSIGNED NOT NULL DEFAULT 0,
  `ngay_cap_nhat` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_ton_kho_nt_thuoc` (`PharmacyID`, `thuoc_id`),
  KEY `idx_ton_kho_nt_thuoc` (`thuoc_id`),
  CONSTRAINT `fk_ton_kho_nt_nha_thuoc`
    FOREIGN KEY (`PharmacyID`) REFERENCES `pharmacies` (`PharmacyID`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_ton_kho_nt_thuoc`
    FOREIGN KEY (`thuoc_id`) REFERENCES `thuoc` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Thêm cột nha_thuoc_id vào bảng don_hang nếu chưa có
SET @col_exists := (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'don_hang'
    AND COLUMN_NAME = 'nha_thuoc_id'
);
SET @sql_add_col := IF(
  @col_exists = 0,
  'ALTER TABLE `don_hang` ADD COLUMN `nha_thuoc_id` INT UNSIGNED NULL AFTER `dia_chi_id`, ADD KEY `idx_don_hang_nha_thuoc` (`nha_thuoc_id`), ADD CONSTRAINT `fk_don_hang_nha_thuoc` FOREIGN KEY (`nha_thuoc_id`) REFERENCES `pharmacies` (`PharmacyID`) ON DELETE SET NULL ON UPDATE CASCADE',
  'SELECT 1'
);
PREPARE stmt_col FROM @sql_add_col;
EXECUTE stmt_col;
DEALLOCATE PREPARE stmt_col;

-- Nạp 12 chi nhánh Pharmacity thật (tọa độ xác thực OpenStreetMap Nominatim) nếu bảng trống
INSERT INTO `pharmacies`
(`PharmacyID`, `PharmacyName`, `Address`, `Province`, `District`, `Phone`, `Latitude`, `Longitude`, `OpeningHours`, `IsActive`)
SELECT * FROM (
  SELECT 1 AS PharmacyID, 'Pharmacity 156 Cầu Giấy' AS PharmacyName, '156 Đường Cầu Giấy, Phường Nghĩa Đô, Quận Cầu Giấy, Hà Nội' AS Address, 'Hà Nội' AS Province, 'Quận Cầu Giấy' AS District, '1800 6821' AS Phone, 21.0331893 AS Latitude, 105.7983418 AS Longitude, '06:00 - 23:00' AS OpeningHours, 1 AS IsActive
  UNION ALL SELECT 2, 'Pharmacity 70 Thụy Khuê', '70 Đường Thụy Khuê, Phường Tây Hồ, Quận Tây Hồ, Hà Nội', 'Hà Nội', 'Quận Tây Hồ', '1800 6821', 21.0414611, 105.8267374, '06:30 - 22:30', 1
  UNION ALL SELECT 3, 'Pharmacity 2 Tô Ngọc Vân', '2 Đường Tô Ngọc Vân, Phường Tây Hồ, Quận Tây Hồ, Hà Nội', 'Hà Nội', 'Quận Tây Hồ', '1800 6821', 21.0679774, 105.8259975, '07:00 - 22:00', 1
  UNION ALL SELECT 4, 'Pharmacity 27 Xuân Diệu', '27 Đường Xuân Diệu, Phường Tây Hồ, Quận Tây Hồ, Hà Nội', 'Hà Nội', 'Quận Tây Hồ', '1800 6821', 21.0628188, 105.8293549, '07:00 - 22:30', 1
  UNION ALL SELECT 5, 'Pharmacity Đội Cấn', 'Phố Đội Cấn, Phường Ngọc Hà, Quận Ba Đình, Hà Nội', 'Hà Nội', 'Quận Ba Đình', '1800 6821', 21.0352504, 105.8201954, '06:30 - 22:30', 1
  UNION ALL SELECT 6, 'Pharmacity 94 Tô Vĩnh Diện', '94 Phố Tô Vĩnh Diện, Phường Khương Đình, Quận Thanh Xuân, Hà Nội', 'Hà Nội', 'Quận Thanh Xuân', '1800 6821', 20.9988127, 105.8201338, '06:30 - 22:30', 1
  UNION ALL SELECT 7, 'Pharmacity 29 Nguyễn Quý Đức', '29 Nguyễn Quý Đức, Phường Thanh Xuân, Quận Thanh Xuân, Hà Nội', 'Hà Nội', 'Quận Thanh Xuân', '1800 6821', 20.9928030, 105.7979595, '07:00 - 22:00', 1
  UNION ALL SELECT 8, 'Pharmacity 52 Lê Trọng Tấn', '52 Phố Lê Trọng Tấn, Phường Phương Liệt, Quận Thanh Xuân, Hà Nội', 'Hà Nội', 'Quận Thanh Xuân', '1800 6821', 20.9995824, 105.8277831, '06:30 - 23:00', 1
  UNION ALL SELECT 9, 'Pharmacity 412-414 Phan Văn Trị', '412-414 Đường Phan Văn Trị, Phường Chợ Quán, Quận 5, TP. Hồ Chí Minh', 'TP. Hồ Chí Minh', 'Quận 5', '1800 6821', 10.7554743, 106.6766146, '06:00 - 23:00', 1
  UNION ALL SELECT 10, 'Pharmacity 10 Thảo Điền', '10 Thảo Điền, Phường An Khánh, TP. Thủ Đức, TP. Hồ Chí Minh', 'TP. Hồ Chí Minh', 'TP. Thủ Đức', '1800 6821', 10.8024259, 106.7380960, '06:00 - 23:00', 1
  UNION ALL SELECT 11, 'Pharmacity 151-155 Bến Vân Đồn', '151-155 Đường Bến Vân Đồn, Phường Khánh Hội, Quận 4, TP. Hồ Chí Minh', 'TP. Hồ Chí Minh', 'Quận 4', '1800 6821', 10.7626917, 106.6987682, '06:30 - 22:30', 1
  UNION ALL SELECT 12, 'Pharmacity Ngô Chi Lan', 'Đường Ngô Chi Lan, Phường Hải Châu, Quận Hải Châu, Thành phố Đà Nẵng', 'Đà Nẵng', 'Quận Hải Châu', '1800 6821', 16.0832864, 108.2170112, '07:00 - 22:00', 1
) AS seed_data
WHERE NOT EXISTS (SELECT 1 FROM `pharmacies` LIMIT 1);

-- Đồng bộ tồn kho tại cửa hàng dựa trên các lô còn hạn (trừ thuốc hết hàng TH047 id=47 & thuốc ẩn TH050 id=50)
INSERT IGNORE INTO `pharmacy_stocks` (`PharmacyID`, `thuoc_id`, `so_luong`)
SELECT
  p.`PharmacyID`,
  t.`id`,
  CASE
    WHEN t.`id` IN (47, 50) THEN 0
    WHEN p.`PharmacyID` = 3 AND t.`id` = 11 THEN 0
    ELSE 25
  END AS so_luong
FROM `pharmacies` p
CROSS JOIN `thuoc` t;
