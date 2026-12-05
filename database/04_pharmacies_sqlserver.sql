-- ============================================================================
-- T-SQL Reference Script cho Microsoft SQL Server (bảng Pharmacies & Orders)
-- Lưu ý: Dự án PTDA đang vận hành bằng MySQL (xem 04_pharmacies_mysql.sql).
-- File này cung cấp đúng DDL chuẩn SQL Server nếu triển khai trên MSSQL.
-- ============================================================================

IF OBJECT_ID(N'dbo.Pharmacies', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.Pharmacies (
    PharmacyID   INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    PharmacyName NVARCHAR(200) NOT NULL,
    Address      NVARCHAR(500) NOT NULL,
    Province     NVARCHAR(120) NOT NULL,
    District     NVARCHAR(120) NOT NULL,
    Phone        NVARCHAR(30)  NOT NULL,
    Latitude     DECIMAL(10,7) NOT NULL,
    Longitude    DECIMAL(10,7) NOT NULL,
    OpeningHours NVARCHAR(120) NOT NULL DEFAULT N'07:00 - 22:00',
    IsActive     BIT           NOT NULL DEFAULT 1,
    CreatedAt    DATETIME2(0)  NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt    DATETIME2(0)  NOT NULL DEFAULT SYSUTCDATETIME()
  );

  CREATE INDEX IX_Pharmacies_Region ON dbo.Pharmacies (IsActive, Province, District);
  CREATE INDEX IX_Pharmacies_Coords ON dbo.Pharmacies (Latitude, Longitude);
END;
GO
