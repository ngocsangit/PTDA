-- ============================================================================
-- HỆ THỐNG WEBSITE BÁN THUỐC TRỰC TUYẾN PHARMACITY (NHÓM 11 - 20261IT6071004)
-- Tệp: database/02_seed.sql
-- Mô tả: Dữ liệu mẫu kiểm thử đầy đủ cho toàn bộ 17 User Story:
--   - 2 vai trò (CUSTOMER, ADMIN)
--   - 1 ADMIN + 5 CUSTOMER (bao gồm 1 tài khoản đang bị khóa tạm 5 lần sai)
--     * Mật khẩu ADMIN: Admin@123
--     * Mật khẩu CUSTOMER: Customer@123
--     * (Đều là hash bcryptjs cost 10 thực tế, đã kiểm chứng compareSync)
--   - 8 địa chỉ giao hàng, 8 nhóm thuốc, 10 nhà sản xuất
--   - 50 thuốc mẫu (thuốc không kê đơn, thuốc kê đơn, 1 thuốc ẩn ngừng bán)
--   - 62 lô thuốc (lô còn hạn, lô sắp hết hạn < 90 ngày, lô đã hết hạn, tồn thấp)
--   - 5 mã giảm giá (đang hiệu lực, đã hết hạn, đã hết lượt)
--   - 12 đơn hàng đủ 6 trạng thái, đủ 3 trạng thái thanh toán & 3 trạng thái đơn thuốc
--   - Câu hỏi tư vấn, nhật ký thao tác và thông báo mẫu
-- ============================================================================

USE `pharmacity`;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE `thong_bao`;
TRUNCATE TABLE `nhat_ky`;
TRUNCATE TABLE `tra_loi`;
TRUNCATE TABLE `cau_hoi`;
TRUNCATE TABLE `don_thuoc`;
TRUNCATE TABLE `thanh_toan`;
TRUNCATE TABLE `lich_su_trang_thai`;
TRUNCATE TABLE `xuat_kho`;
TRUNCATE TABLE `chi_tiet_don`;
TRUNCATE TABLE `don_hang`;
TRUNCATE TABLE `ma_giam_gia`;
TRUNCATE TABLE `chi_tiet_gio`;
TRUNCATE TABLE `gio_hang`;
TRUNCATE TABLE `lo_thuoc`;
TRUNCATE TABLE `thuoc`;
TRUNCATE TABLE `thuong_hieu`;
TRUNCATE TABLE `nhom_thuoc`;
TRUNCATE TABLE `dia_chi`;
TRUNCATE TABLE `nguoi_dung`;
TRUNCATE TABLE `vai_tro`;
SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. Vai trò (chỉ 2 vai trò CUSTOMER và ADMIN)
-- ----------------------------------------------------------------------------
INSERT INTO `vai_tro` (`id`, `ma_vai_tro`, `ten_vai_tro`, `mo_ta`) VALUES
(1, 'CUSTOMER', 'Khách hàng', 'Người mua thuốc trực tuyến, tải đơn thuốc và theo dõi đơn hàng'),
(2, 'ADMIN', 'Quản trị viên', 'Quản lý danh mục thuốc, duyệt đơn thuốc, xử lý đơn hàng, tồn kho và báo cáo');

-- ----------------------------------------------------------------------------
-- 2. Người dùng (1 ADMIN + 5 CUSTOMER)
-- ----------------------------------------------------------------------------
INSERT INTO `nguoi_dung`
(`id`, `ho_ten`, `email`, `so_dien_thoai`, `mat_khau_hash`, `vai_tro_id`, `so_lan_dang_nhap_sai`, `khoa_den_luc`, `trang_thai`, `lan_dang_nhap_cuoi`) VALUES
(1, 'Nguyễn Ngọc Sáng (Admin)', 'admin@pharmacity.vn', '0901000001', '$2b$10$tukGm7wNSwXec0rAdXeS0uSsOn0xxzgkJrK9ldk9DgdR0a6I0m3Pa', 2, 0, NULL, 'ACTIVE', '2026-12-02 08:30:00'),
(2, 'Nguyễn Văn An', 'an.nguyen@gmail.com', '0912345601', '$2b$10$Zu2USO9QccoE931LpKr0pet4IlUb6Ek3OVaqjDL4PQ9Ez61NwCoVa', 1, 0, NULL, 'ACTIVE', '2026-12-02 09:15:00'),
(3, 'Trần Thị Bình', 'binh.tran@gmail.com', '0912345602', '$2b$10$Zu2USO9QccoE931LpKr0pet4IlUb6Ek3OVaqjDL4PQ9Ez61NwCoVa', 1, 0, NULL, 'ACTIVE', '2026-12-02 10:05:00'),
(4, 'Lê Hoàng Cường', 'cuong.le@gmail.com', '0912345603', '$2b$10$Zu2USO9QccoE931LpKr0pet4IlUb6Ek3OVaqjDL4PQ9Ez61NwCoVa', 1, 0, NULL, 'ACTIVE', '2026-12-01 19:40:00'),
(5, 'Phạm Minh Dung', 'dung.pham@gmail.com', '0912345604', '$2b$10$Zu2USO9QccoE931LpKr0pet4IlUb6Ek3OVaqjDL4PQ9Ez61NwCoVa', 1, 0, NULL, 'ACTIVE', '2026-12-02 11:20:00'),
(6, 'Võ Thảo Vy', 'vy.vo@gmail.com', '0912345605', '$2b$10$Zu2USO9QccoE931LpKr0pet4IlUb6Ek3OVaqjDL4PQ9Ez61NwCoVa', 1, 5, '2026-12-02 20:45:00', 'LOCKED', '2026-12-01 14:10:00');

-- ----------------------------------------------------------------------------
-- 3. Sổ địa chỉ giao hàng
-- ----------------------------------------------------------------------------
INSERT INTO `dia_chi`
(`id`, `nguoi_dung_id`, `ho_ten_nguoi_nhan`, `so_dien_thoai`, `dia_chi_chi_tiet`, `phuong_xa`, `quan_huyen`, `tinh_thanh`, `khu_vuc`, `mac_dinh`) VALUES
(1, 2, 'Nguyễn Văn An', '0912345601', 'Số 298 Đường Cầu Diễn', 'Phường Minh Khai', 'Quận Bắc Từ Liêm', 'Hà Nội', 'NOI_THANH', 1),
(2, 2, 'Nguyễn Văn An (Công ty)', '0912345601', 'Tầng 5, 144 Xuân Thủy', 'Phường Dịch Vọng Hậu', 'Quận Cầu Giấy', 'Hà Nội', 'NOI_THANH', 0),
(3, 3, 'Trần Thị Bình', '0912345602', 'Số 18 Ngõ 68 Hồ Tùng Mậu', 'Phường Mai Dịch', 'Quận Cầu Giấy', 'Hà Nội', 'NOI_THANH', 1),
(4, 3, 'Trần Thị Bình (Nhà riêng)', '0912345602', 'Thôn 3, Xã Kim Chung', 'Xã Kim Chung', 'Huyện Hoài Đức', 'Hà Nội', 'NGOAI_THANH', 0),
(5, 4, 'Lê Hoàng Cường', '0912345603', 'Số 45 Đường Quang Trung', 'Phường Quang Trung', 'Quận Hà Đông', 'Hà Nội', 'NOI_THANH', 1),
(6, 4, 'Lê Văn Hùng (Bố)', '0988776655', 'Số 12 Đường Lê Lợi', 'Phường Trần Hưng Đạo', 'TP Phủ Lý', 'Hà Nam', 'TINH_KHAC', 0),
(7, 5, 'Phạm Minh Dung', '0912345604', 'Số 102 Đường Láng', 'Phường Thịnh Quang', 'Quận Đống Đa', 'Hà Nội', 'NOI_THANH', 1),
(8, 6, 'Võ Thảo Vy', '0912345605', 'Số 77 Đường Nguyễn Trãi', 'Phường Thượng Đình', 'Quận Thanh Xuân', 'Hà Nội', 'NOI_THANH', 1);

-- ----------------------------------------------------------------------------
-- 4. Nhóm thuốc (8 nhóm)
-- ----------------------------------------------------------------------------
INSERT INTO `nhom_thuoc` (`id`, `ma_nhom`, `ten_nhom`, `mo_ta`, `dang_hien_thi`, `nguoi_sua_id`) VALUES
(1, 'NT01', 'Giảm đau - Hạ sốt', 'Thuốc giảm đau, hạ sốt, kháng viêm thông thường và kê đơn', 1, 1),
(2, 'NT02', 'Kháng sinh - Kháng khuẩn', 'Nhóm thuốc kháng sinh điều trị nhiễm khuẩn (thuốc kê đơn)', 1, 1),
(3, 'NT03', 'Tim mạch - Huyết áp - Tiểu đường', 'Thuốc kiểm soát huyết áp, mỡ máu, đường huyết (thuốc kê đơn)', 1, 1),
(4, 'NT04', 'Tiêu hóa - Gan mật', 'Thuốc hỗ trợ dạ dày, tiêu chảy, táo bón, men tiêu hóa', 1, 1),
(5, 'NT05', 'Hô hấp - Tai mũi họng', 'Thuốc trị ho, long đờm, viêm mũi dị ứng, hen phế quản', 1, 1),
(6, 'NT06', 'Vitamin & Khoáng chất', 'Bổ sung vitamin, canxi, sắt, kẽm tăng đề kháng', 1, 1),
(7, 'NT07', 'Da liễu - Chăm sóc vết thương', 'Thuốc bôi ngoài da, trị nấm, dị ứng, làm dịu vết thương', 1, 1),
(8, 'NT08', 'Nhãn khoa & Dung dịch sát khuẩn', 'Nước mắt nhân tạo, dung dịch nhỏ mắt, nước muối sinh lý', 1, 1);

-- ----------------------------------------------------------------------------
-- 5. Thương hiệu / Nhà sản xuất (10 thương hiệu)
-- ----------------------------------------------------------------------------
INSERT INTO `thuong_hieu` (`id`, `ma_thuong_hieu`, `ten_thuong_hieu`, `quoc_gia`, `dang_hoat_dong`) VALUES
(1, 'THU01', 'DHG Pharma', 'Việt Nam', 1),
(2, 'THU02', 'Traphaco', 'Việt Nam', 1),
(3, 'THU03', 'Sanofi', 'Pháp', 1),
(4, 'THU04', 'GSK', 'Anh', 1),
(5, 'THU05', 'Imexpharm', 'Việt Nam', 1),
(6, 'THU06', 'Pymepharco', 'Việt Nam', 1),
(7, 'THU07', 'Stella Pharm', 'Việt Nam', 1),
(8, 'THU08', 'Boston Pharma', 'Việt Nam', 1),
(9, 'THU09', 'Abbott', 'Hoa Kỳ', 1),
(10, 'THU10', 'Pfizer', 'Hoa Kỳ', 1);

-- ----------------------------------------------------------------------------
-- 6. 50 Thuốc mẫu (ID 1..50) phục vụ tìm kiếm không dấu, lọc, kê đơn, ẩn
-- ----------------------------------------------------------------------------
INSERT INTO `thuoc`
(`id`, `ma_thuoc`, `ten_thuoc`, `ten_khong_dau`, `hoat_chat`, `hoat_chat_khong_dau`, `nhom_thuoc_id`, `thuong_hieu_id`, `gia_ban`, `don_vi_tinh`, `hinh_anh_url`, `thanh_phan`, `cong_dung`, `lieu_dung`, `luu_y`, `la_thuoc_ke_don`, `da_an`, `ton_toi_thieu`, `nguoi_sua_id`) VALUES
(1, 'TH001', 'Hapacol 650mg Hộp 100 viên', 'hapacol 650mg hop 100 vien', 'Paracetamol', 'paracetamol', 1, 1, 48000, 'Hộp', '/uploads/medicines/th001.jpg', 'Paracetamol 650mg', 'Giảm đau nhẹ đến vừa và hạ sốt nhanh', 'Người lớn uống 1 viên/lần mỗi 4-6 giờ, tối đa 4g/ngày', 'Không dùng chung với thuốc khác chứa Paracetamol', 0, 0, 20, 1),
(2, 'TH002', 'Panadol Extra Đỏ Vỉ 12 viên', 'panadol extra do vi 12 vien', 'Paracetamol, Caffeine', 'paracetamol caffeine', 1, 4, 28000, 'Vỉ', '/uploads/medicines/th002.jpg', 'Paracetamol 500mg, Caffeine 65mg', 'Giảm đau đầu, đau răng, đau nhức cơ, hạ sốt', 'Uống 1-2 viên/lần mỗi 4-6 giờ khi cần', 'Hạn chế đồ uống chứa nhiều caffeine khi dùng thuốc', 0, 0, 25, 1),
(3, 'TH003', 'Efferalgan 500mg Tuýp 16 viên sủi', 'efferalgan 500mg tuyp 16 vien sui', 'Paracetamol', 'paracetamol', 1, 3, 62000, 'Tuýp', '/uploads/medicines/th003.jpg', 'Paracetamol 500mg dạng viên sủi', 'Hạ sốt, giảm đau đầu, đau cơ khớp', 'Hòa tan 1 viên trong 200ml nước, uống cách nhau tối thiểu 4 giờ', 'Thận trọng ở người kiêng muối natri', 0, 0, 15, 1),
(4, 'TH004', 'Hapacol Trẻ Em 150mg Hộp 24 gói', 'hapacol tre em 150mg hop 24 goi', 'Paracetamol', 'paracetamol', 1, 1, 45000, 'Hộp', '/uploads/medicines/th004.jpg', 'Paracetamol 150mg hương cam', 'Hạ sốt và giảm đau cho trẻ em', '10-15mg/kg cân nặng mỗi 4-6 giờ', 'Đọc kỹ cân nặng trẻ trước khi pha gói uống', 0, 0, 15, 1),
(5, 'TH005', 'Ibuprofen Stella 400mg Hộp 100 viên', 'ibuprofen stella 400mg hop 100 vien', 'Ibuprofen', 'ibuprofen', 1, 7, 55000, 'Hộp', '/uploads/medicines/th005.jpg', 'Ibuprofen 400mg', 'Giảm đau, kháng viêm, hạ sốt', 'Uống 1 viên/lần sau ăn, 2-3 lần/ngày', 'Tránh dùng khi có tiền sử loét dạ dày tiến triển', 0, 0, 15, 1),
(6, 'TH006', 'Alaxan Giảm Đau Cơ Khớp Hộp 100 viên', 'alaxan giam dau co khop hop 100 vien', 'Paracetamol, Ibuprofen', 'paracetamol ibuprofen', 1, 8, 92000, 'Hộp', '/uploads/medicines/th006.jpg', 'Paracetamol 325mg, Ibuprofen 200mg', 'Giảm đau cơ xương khớp, đau lưng, đau vai gáy', 'Uống 1 viên sau bữa ăn mỗi 6 giờ', 'Không dùng quá 10 ngày liên tục nếu chưa hỏi bác sĩ', 0, 0, 15, 1),
(7, 'TH007', 'Salonpas Cao Dán Giảm Đau Gói 20 miếng', 'salonpas cao dan giam dau goi 20 mieng', 'Methyl Salicylate, Menthol', 'methyl salicylate menthol', 1, 1, 36000, 'Gói', '/uploads/medicines/th007.jpg', 'Methyl salicylate 10%, L-Menthol 3%', 'Giảm đau nhức cơ, bầm tím, bong gân nhẹ', 'Dán lên vùng đau tối đa 8 giờ mỗi miếng', 'Không dán lên vết thương hở hoặc vùng da trầy xước', 0, 0, 20, 1),
(8, 'TH008', 'Meloxicam 7.5mg Boston Vỉ 10 viên', 'meloxicam 7.5mg boston vi 10 vien', 'Meloxicam', 'meloxicam', 1, 8, 24000, 'Vỉ', '/uploads/medicines/th008.jpg', 'Meloxicam 7.5mg', 'Kháng viêm giảm đau trong thoái hóa khớp, viêm khớp', 'Uống 1 viên/ngày ngay sau bữa ăn', 'Thuốc kê đơn - cần có đơn thuốc hợp lệ', 1, 0, 10, 1),
(9, 'TH009', 'Celecoxib 200mg Pfizer Hộp 30 viên', 'celecoxib 200mg pfizer hop 30 vien', 'Celecoxib', 'celecoxib', 1, 10, 195000, 'Hộp', '/uploads/medicines/th009.jpg', 'Celecoxib 200mg', 'Giảm đau và kháng viêm trong viêm khớp dạng thấp', 'Uống 1 viên/lần, ngày 1-2 lần theo chỉ định', 'Thuốc kê đơn - thận trọng người có bệnh tim mạch', 1, 0, 10, 1),
(10, 'TH010', 'Paracetamol 500mg Imexpharm Hộp 100 viên', 'paracetamol 500mg imexpharm hop 100 vien', 'Paracetamol', 'paracetamol', 1, 5, 39000, 'Hộp', '/uploads/medicines/th010.jpg', 'Paracetamol 500mg', 'Hạ sốt, giảm đau đầu, đau răng thông thường', 'Uống 1-2 viên mỗi 4-6 giờ, tối đa 8 viên/ngày', 'Thận trọng với người suy gan nặng', 0, 0, 20, 1),

(11, 'TH011', 'Augmentin 1g GSK Hộp 14 viên', 'augmentin 1g gsk hop 14 vien', 'Amoxicillin, Clavulanic Acid', 'amoxicillin clavulanic acid', 2, 4, 245000, 'Hộp', '/uploads/medicines/th011.jpg', 'Amoxicillin 875mg, Acid clavulanic 125mg', 'Điều trị nhiễm khuẩn hô hấp, tiết niệu, da mô mềm', 'Uống 1 viên mỗi 12 giờ ngay đầu bữa ăn', 'Thuốc kê đơn - uống đủ liệu trình theo đơn bác sĩ', 1, 0, 15, 1),
(12, 'TH012', 'Amoxicillin 500mg Imexpharm Hộp 100 viên', 'amoxicillin 500mg imexpharm hop 100 vien', 'Amoxicillin', 'amoxicillin', 2, 5, 98000, 'Hộp', '/uploads/medicines/th012.jpg', 'Amoxicillin trihydrate 500mg', 'Kháng sinh phổ rộng trị nhiễm khuẩn tai mũi họng, đường tiểu', 'Uống 1 viên mỗi 8 giờ theo chỉ định bác sĩ', 'Thuốc kê đơn - báo ngay nếu có tiền sử dị ứng penicillin', 1, 0, 15, 1),
(13, 'TH013', 'Azithromycin 500mg Stella Hộp 3 viên', 'azithromycin 500mg stella hop 3 vien', 'Azithromycin', 'azithromycin', 2, 7, 68000, 'Hộp', '/uploads/medicines/th013.jpg', 'Azithromycin 500mg', 'Điều trị nhiễm khuẩn hô hấp trên và dưới', 'Uống 1 viên/ngày trong 3 ngày theo đơn', 'Thuốc kê đơn - uống xa bữa ăn 1 giờ hoặc sau ăn 2 giờ', 1, 0, 12, 1),
(14, 'TH014', 'Cefuroxime 500mg Pymepharco Hộp 10 viên', 'cefuroxime 500mg pymepharco hop 10 vien', 'Cefuroxime', 'cefuroxime', 2, 6, 115000, 'Hộp', '/uploads/medicines/th014.jpg', 'Cefuroxime axetil 500mg', 'Kháng sinh Cephalosporin thế hệ 2 trị viêm họng, viêm phế quản', 'Uống 1 viên x 2 lần/ngày sau bữa ăn', 'Thuốc kê đơn - không tự ý ngưng thuốc sớm', 1, 0, 12, 1),
(15, 'TH015', 'Cefixime 200mg DHG Hộp 20 viên', 'cefixime 200mg dhg hop 20 vien', 'Cefixime', 'cefixime', 2, 1, 128000, 'Hộp', '/uploads/medicines/th015.jpg', 'Cefixime 200mg', 'Điều trị nhiễm khuẩn đường tiết niệu, hô hấp, tai giữa', 'Uống 1 viên mỗi 12 giờ theo chỉ định', 'Thuốc kê đơn - cần tải ảnh đơn thuốc khi đặt', 1, 0, 10, 1),
(16, 'TH016', 'Ciprofloxacin 500mg Boston Hộp 20 viên', 'ciprofloxacin 500mg boston hop 20 vien', 'Ciprofloxacin', 'ciprofloxacin', 2, 8, 76000, 'Hộp', '/uploads/medicines/th016.jpg', 'Ciprofloxacin 500mg', 'Kháng sinh Quinolone điều trị nhiễm khuẩn tiết niệu, tiêu hóa', 'Uống 1 viên x 2 lần/ngày, uống nhiều nước', 'Thuốc kê đơn - không dùng cho trẻ dưới 18 tuổi và phụ nữ có thai', 1, 0, 10, 1),
(17, 'TH017', 'Levofloxacin 500mg Sanofi Hộp 10 viên', 'levofloxacin 500mg sanofi hop 10 vien', 'Levofloxacin', 'levofloxacin', 2, 3, 165000, 'Hộp', '/uploads/medicines/th017.jpg', 'Levofloxacin 500mg', 'Điều trị viêm xoang cấp, viêm phổi cộng đồng', 'Uống 1 viên/ngày theo đơn bác sĩ', 'Thuốc kê đơn - tránh uống cùng thuốc kháng acid chứa Al/Mg', 1, 0, 10, 1),
(18, 'TH018', 'Klamentin 625mg DHG Hộp 12 viên', 'klamentin 625mg dhg hop 12 vien', 'Amoxicillin, Clavulanic Acid', 'amoxicillin clavulanic acid', 2, 1, 95000, 'Hộp', '/uploads/medicines/th018.jpg', 'Amoxicillin 500mg, Acid clavulanic 125mg', 'Kháng sinh điều trị nhiễm khuẩn răng hàm mặt và hô hấp', 'Uống 1 viên x 3 lần/ngày trước bữa ăn', 'Thuốc kê đơn - bắt buộc duyệt đơn trước khi giao', 1, 0, 12, 1),

(19, 'TH019', 'Amlodipin 5mg Stella Hộp 30 viên', 'amlodipin 5mg stella hop 30 vien', 'Amlodipine', 'amlodipine', 3, 7, 35000, 'Hộp', '/uploads/medicines/th019.jpg', 'Amlodipine besylate 5mg', 'Kiểm soát tăng huyết áp và đau thắt ngực ổn định', 'Uống 1 viên/lần/ngày vào một giờ cố định', 'Thuốc kê đơn - theo dõi huyết áp định kỳ', 1, 0, 15, 1),
(20, 'TH020', 'Losartan 50mg Boston Hộp 30 viên', 'losartan 50mg boston hop 30 vien', 'Losartan', 'losartan', 3, 8, 54000, 'Hộp', '/uploads/medicines/th020.jpg', 'Losartan potassium 50mg', 'Điều trị tăng huyết áp và bảo vệ thận ở bệnh nhân đái tháo đường', 'Uống 1 viên/ngày theo chỉ định của bác sĩ', 'Thuốc kê đơn - chống chỉ định phụ nữ có thai', 1, 0, 15, 1),
(21, 'TH021', 'Metformin 850mg Stella Hộp 30 viên', 'metformin 850mg stella hop 30 vien', 'Metformin', 'metformin', 3, 7, 42000, 'Hộp', '/uploads/medicines/th021.jpg', 'Metformin hydrochloride 850mg', 'Kiểm soát đường huyết ở bệnh nhân đái tháo đường tuýp 2', 'Uống 1 viên ngay sau bữa ăn theo đơn', 'Thuốc kê đơn - kiểm tra chức năng thận định kỳ', 1, 0, 15, 1),
(22, 'TH022', 'Atorvastatin 20mg Pfizer Hộp 30 viên', 'atorvastatin 20mg pfizer hop 30 vien', 'Atorvastatin', 'atorvastatin', 3, 10, 210000, 'Hộp', '/uploads/medicines/th022.jpg', 'Atorvastatin 20mg', 'Hạ cholesterol máu và phòng ngừa biến cố tim mạch', 'Uống 1 viên/ngày vào buổi tối', 'Thuốc kê đơn - tránh ăn bưởi chùm lượng lớn khi dùng', 1, 0, 10, 1),
(23, 'TH023', 'Bisoprolol 2.5mg Pymepharco Hộp 30 viên', 'bisoprolol 2.5mg pymepharco hop 30 vien', 'Bisoprolol', 'bisoprolol', 3, 6, 48000, 'Hộp', '/uploads/medicines/th023.jpg', 'Bisoprolol fumarate 2.5mg', 'Điều trị tăng huyết áp, suy tim mạn ổn định', 'Uống 1 viên vào buổi sáng theo chỉ định', 'Thuốc kê đơn - không ngưng thuốc đột ngột', 1, 0, 10, 1),
(24, 'TH024', 'Aspirin 81mg DHG Hộp 100 viên', 'aspirin 81mg dhg hop 100 vien', 'Acetylsalicylic Acid', 'acetylsalicylic acid', 3, 1, 38000, 'Hộp', '/uploads/medicines/th024.jpg', 'Aspirin 81mg bao tan trong ruột', 'Phòng ngừa huyết khối tim mạch thứ phát', 'Uống 1 viên/ngày sau ăn theo chỉ dẫn bác sĩ', 'Theo dõi dấu hiệu chảy máu tiêu hóa', 0, 0, 15, 1),

(25, 'TH025', 'Smecta Hương Cam Hộp 30 gói', 'smecta huong cam hop 30 goi', 'Diosmectite', 'diosmectite', 4, 3, 118000, 'Hộp', '/uploads/medicines/th025.jpg', 'Diosmectite 3g/gói', 'Điều trị tiêu chảy cấp và mạn tính, bảo vệ niêm mạc ruột', 'Người lớn 3 gói/ngày pha với 50ml nước', 'Uống cách các thuốc khác ít nhất 2 giờ', 0, 0, 20, 1),
(26, 'TH026', 'Gaviscon Dạng Gói Hộp 24 gói', 'gaviscon dang goi hop 24 goi', 'Sodium Alginate, Calcium Carbonate', 'sodium alginate calcium carbonate', 4, 4, 156000, 'Hộp', '/uploads/medicines/th026.jpg', 'Natri alginate 500mg, Natri bicarbonat, Calci carbonat', 'Giảm nhanh triệu chứng trào ngược dạ dày, ợ nóng, khó tiêu', 'Uống 1-2 gói sau bữa ăn và trước khi đi ngủ', 'Dùng trực tiếp không cần pha loãng', 0, 0, 15, 1),
(27, 'TH027', 'Enterogermina 2 tỷ bào tử Hộp 20 ống', 'enterogermina 2 ty bao tu hop 20 ong', 'Bacillus Clausii', 'bacillus clausii', 4, 3, 175000, 'Hộp', '/uploads/medicines/th027.jpg', '2 tỷ bào tử Bacillus clausii đa kháng', 'Cân bằng hệ vi sinh đường ruột, hỗ trợ rối loạn tiêu hóa', 'Người lớn 2-3 ống/ngày; trẻ em 1-2 ống/ngày', 'Lắc kỹ ống trước khi uống', 0, 0, 20, 1),
(28, 'TH028', 'Omeprazol 20mg Stella Hộp 30 viên', 'omeprazol 20mg stella hop 30 vien', 'Omeprazole', 'omeprazole', 4, 7, 46000, 'Hộp', '/uploads/medicines/th028.jpg', 'Omeprazole 20mg viên nang bao tan trong ruột', 'Điều trị loét dạ dày tá tràng và trào ngược thực quản', 'Uống 1 viên/ngày trước ăn sáng 30 phút', 'Thuốc kê đơn - nuốt nguyên viên không nhai', 1, 0, 15, 1),
(29, 'TH029', 'Berberin 100mg Traphaco Lọ 100 viên', 'berberin 100mg traphaco lo 100 vien', 'Berberine Chloride', 'berberine chloride', 4, 2, 32000, 'Lọ', '/uploads/medicines/th029.jpg', 'Berberine chloride 100mg', 'Hỗ trợ điều trị lỵ trực khuẩn, tiêu chảy, viêm ruột', 'Người lớn 1-2 viên x 2 lần/ngày', 'Không dùng cho phụ nữ có thai', 0, 0, 20, 1),
(30, 'TH030', 'Oresol 245 DHG Hộp 20 gói', 'oresol 245 dhg hop 20 goi', 'Natri Clorid, Kali Clorid, Glucose', 'natri clorid kali clorid glucose', 4, 1, 40000, 'Hộp', '/uploads/medicines/th030.jpg', 'Bù nước và điện giải chuẩn WHO', 'Bù nước điện giải khi tiêu chảy, nôn ói, sốt cao', 'Pha đúng 1 gói với 200ml nước đun sôi để nguội', 'Không pha quá đặc hoặc đun sôi dung dịch đã pha', 0, 0, 25, 1),
(31, 'TH031', 'Boganic Giải Độc Gan Traphaco Hộp 100 viên', 'boganic giai doc gan traphaco hop 100 vien', 'Actiso, Rau đắng đất, Bìm bìm', 'actiso rau dang dat bim bim', 4, 2, 112000, 'Hộp', '/uploads/medicines/th031.jpg', 'Cao Actiso 100mg, Cao Rau đắng đất 75mg, Cao Bìm bìm 7.5mg', 'Bổ gan, hỗ trợ hạ men gan, giảm mẩn ngứa dị ứng', 'Người lớn uống 1-2 viên/lần, ngày 3 lần', 'Thận trọng người có tiểu đường do có đường trong vỏ bao', 0, 0, 15, 1),

(32, 'TH032', 'Acetylcystein 200mg Imexpharm Hộp 30 gói', 'acetylcystein 200mg imexpharm hop 30 goi', 'Acetylcysteine', 'acetylcysteine', 5, 5, 58000, 'Hộp', '/uploads/medicines/th032.jpg', 'Acetylcysteine 200mg', 'Tiêu chất nhầy, long đờm trong viêm phế quản cấp và mạn', 'Người lớn 1 gói x 3 lần/ngày pha nước uống', 'Không dùng cho người bệnh hen có nguy cơ co thắt phế quản', 0, 0, 20, 1),
(33, 'TH033', 'Eugica Trị Ho Thảo Dược Hộp 100 viên', 'eugica tri ho thao duoc hop 100 vien', 'Eucalyptol, Tinh dầu gừng, Tần', 'eucalyptol tinh dau gung tan', 5, 1, 79000, 'Hộp', '/uploads/medicines/th033.jpg', 'Eucalyptol 100mg, Menthol 0.5mg, Tinh dầu gừng, Tần', 'Làm dịu ho, sát trùng đường hô hấp, giảm đau họng', 'Người lớn 2 viên/lần, ngày 3 lần', 'Không dùng cho trẻ dưới 30 tháng tuổi', 0, 0, 20, 1),
(34, 'TH034', 'Loratadin 10mg DHG Hộp 20 viên', 'loratadin 10mg dhg hop 20 vien', 'Loratadine', 'loratadine', 5, 1, 22000, 'Hộp', '/uploads/medicines/th034.jpg', 'Loratadine 10mg', 'Giảm triệu chứng viêm mũi dị ứng, hắt hơi, chảy mũi, mày đay', 'Uống 1 viên/lần/ngày', 'Ít gây buồn ngủ hơn kháng histamin thế hệ 1', 0, 0, 20, 1),
(35, 'TH035', 'Cetirizin 10mg Boston Hộp 30 viên', 'cetirizin 10mg boston hop 30 vien', 'Cetirizine', 'cetirizine', 5, 8, 29000, 'Hộp', '/uploads/medicines/th035.jpg', 'Cetirizine dihydrochloride 10mg', 'Điều trị viêm mũi dị ứng theo mùa và mày đay mạn tính', 'Uống 1 viên/ngày vào buổi tối', 'Thận trọng khi lái xe nếu có cảm giác buồn ngủ nhẹ', 0, 0, 20, 1),
(36, 'TH036', 'Ventolin Inhaler 100mcg GSK Bình xịt', 'ventolin inhaler 100mcg gsk binh xit', 'Salbutamol', 'salbutamol', 5, 4, 138000, 'Bình', '/uploads/medicines/th036.jpg', 'Salbutamol sulfate 100mcg/nhát xịt', 'Cắt cơn hen phế quản, giảm co thắt phế quản cấp', 'Xịt 1-2 nhát khi khó thở theo hướng dẫn bác sĩ', 'Thuốc kê đơn - súc miệng sạch hoặc kiểm tra liều theo đơn', 1, 0, 10, 1),
(37, 'TH037', 'Otrivin 0.1% Xịt Mũi Người Lớn Chai 10ml', 'otrivin 0.1 xit mui nguoi lon chai 10ml', 'Xylometazoline', 'xylometazoline', 5, 4, 65000, 'Chai', '/uploads/medicines/th037.jpg', 'Xylometazoline hydrochloride 0.1%', 'Giảm nghẹt mũi nhanh do cảm cúm, viêm xoang', 'Xịt 1 nhát mỗi bên mũi, 2-3 lần/ngày', 'Không dùng liên tục quá 7 ngày', 0, 0, 15, 1),

(38, 'TH038', 'Vitamin C 500mg DHG Lọ 100 viên', 'vitamin c 500mg dhg lo 100 vien', 'Ascorbic Acid', 'ascorbic acid', 6, 1, 44000, 'Lọ', '/uploads/medicines/th038.jpg', 'Acid ascorbic 500mg', 'Tăng cường sức đề kháng, phòng ngừa thiếu vitamin C', 'Uống 1 viên/ngày sau ăn sáng', 'Không uống vào buổi tối muộn để tránh khó ngủ', 0, 0, 25, 1),
(39, 'TH039', 'Berocca Performance Tuýp 10 viên sủi', 'berocca performance tuyp 10 vien sui', 'Vitamin B1, B2, B6, B12, C, Magie, Kẽm', 'vitamin b1 b2 b6 b12 c magie kem', 6, 3, 78000, 'Tuýp', '/uploads/medicines/th039.jpg', 'Vitamin nhóm B, Vitamin C 500mg, Calci, Magie, Kẽm', 'Bù năng lượng, giảm mệt mỏi căng thẳng thần kinh', 'Hòa tan 1 viên trong 200ml nước uống mỗi sáng', 'Nước tiểu có thể vàng đậm do vitamin B2', 0, 0, 20, 1),
(40, 'TH040', 'Canxi Corbiere Extra Hộp 30 ống', 'canxi corbiere extra hop 30 ong', 'Calcium Glucoheptonate, Vitamin C, PP', 'calcium glucoheptonate vitamin c pp', 6, 3, 189000, 'Hộp', '/uploads/medicines/th040.jpg', 'Calci glucoheptonat 1100mg, Vitamin C 100mg, Vitamin PP 50mg', 'Bổ sung canxi cho người thiếu canxi, phụ nữ mang thai, người cao tuổi', 'Uống 1-2 ống vào buổi sáng', 'Không dùng nếu có tăng calci huyết hoặc sỏi thận calci', 0, 0, 15, 1),
(41, 'TH041', 'Tardyferon B9 Bổ Sung Sắt Hộp 30 viên', 'tardyferon b9 bo sung sat hop 30 vien', 'Ferrous Sulfate, Folic Acid', 'ferrous sulfate folic acid', 6, 3, 132000, 'Hộp', '/uploads/medicines/th041.jpg', 'Sắt nguyên tố 50mg, Acid folic 350mcg', 'Phòng và điều trị thiếu máu do thiếu sắt ở phụ nữ mang thai', 'Uống 1 viên/ngày trước bữa ăn với nước lọc', 'Phân có thể có màu sẫm bình thường khi uống sắt', 0, 0, 15, 1),
(42, 'TH042', 'Kẽm Zinc 15mg Boston Hộp 30 viên', 'kem zinc 15mg boston hop 30 vien', 'Zinc Gluconate', 'zinc gluconate', 6, 8, 52000, 'Hộp', '/uploads/medicines/th042.jpg', 'Kẽm gluconat tương đương 15mg kẽm', 'Hỗ trợ miễn dịch, cải thiện tiêu hóa và phục hồi da', 'Uống 1 viên/ngày sau bữa ăn', 'Không uống cùng lúc với chế phẩm bổ sung sắt hoặc canxi', 0, 0, 15, 1),
(43, 'TH043', 'Hoạt Huyết Dưỡng Não Traphaco Hộp 50 viên', 'hoat huyet duong nao traphaco hop 50 vien', 'Cao Bạch Quả, Cao Đinh Lăng', 'cao bach qua cao dinh lang', 6, 2, 108000, 'Hộp', '/uploads/medicines/th043.jpg', 'Cao rễ Đinh lăng 150mg, Cao lá Bạch quả 5mg', 'Hỗ trợ tuần hoàn máu não, giảm chóng mặt, suy giảm trí nhớ', 'Người lớn 2-3 viên/lần, ngày 2-3 lần', 'Không dùng cho người đang chảy máu hoặc rối loạn đông máu', 0, 0, 15, 1),

(44, 'TH044', 'Bepanthen Balm Chống Hăm Tuýp 30g', 'bepanthen balm chong ham tuyp 30g', 'Dexpanthenol', 'dexpanthenol', 7, 3, 84000, 'Tuýp', '/uploads/medicines/th044.jpg', 'Dexpanthenol (Pro-vitamin B5) 5%', 'Dưỡng ẩm, làm dịu và phục hồi da bị hăm tã hoặc nứt nẻ', 'Thoa một lớp mỏng lên vùng da sạch 1-2 lần/ngày', 'Chỉ dùng bôi ngoài da, tránh tiếp xúc mắt', 0, 0, 15, 1),
(45, 'TH045', 'Povidon Iod 10% Sát Khuẩn Chai 20ml', 'povidon iod 10 sat khuan chai 20ml', 'Povidone-Iodine', 'povidone iodine', 7, 1, 18000, 'Chai', '/uploads/medicines/th045.jpg', 'Povidon iod 10%', 'Sát khuẩn vết thương ngoài da, phòng nhiễm trùng trước thủ thuật', 'Thoa trực tiếp dung dịch lên vùng da cần sát khuẩn', 'Không dùng cho người mẫn cảm với iod hoặc cường giáp', 0, 0, 25, 1),
(46, 'TH046', 'Ketoconazol 2% Kem Bôi Nấm Da Tuýp 15g', 'ketoconazol 2 kem boi nam da tuyp 15g', 'Ketoconazole', 'ketoconazole', 7, 7, 26000, 'Tuýp', '/uploads/medicines/th046.jpg', 'Ketoconazole 20mg/g', 'Điều trị nấm da, hắc lào, lang ben, nấm kẽ chân', 'Thoa ngày 1-2 lần liên tục 2-4 tuần', 'Rửa sạch tay sau khi thoa thuốc', 0, 0, 15, 1),
(47, 'TH047', 'Fucicort 15g Kem Kháng Sinh Da Tuýp 15g', 'fucicort 15g kem khang sinh da tuyp 15g', 'Fusidic Acid, Betamethasone', 'fusidic acid betamethasone', 7, 4, 145000, 'Tuýp', '/uploads/medicines/th047.jpg', 'Acid fusidic 20mg/g, Betamethasone valerate 1mg/g', 'Điều trị viêm da nhiễm khuẩn cần corticoid tại chỗ', 'Thoa lớp mỏng 2 lần/ngày tối đa 2 tuần theo đơn', 'Thuốc kê đơn - hiện đang hết hàng trong kho để test US16', 1, 0, 10, 1),

(48, 'TH048', 'Natri Clorid 0.9% Nhỏ Mắt Mũi Chai 10ml', 'natri clorid 0.9 nho mat mui chai 10ml', 'Sodium Chloride', 'sodium chloride', 8, 1, 9000, 'Chai', '/uploads/medicines/th048.jpg', 'Natri clorid 0.9% vô khuẩn', 'Rửa mắt, vệ sinh mũi hằng ngày cho trẻ em và người lớn', 'Nhỏ 1-3 giọt mỗi bên mắt/mũi khi cần', 'Không dùng quá 15 ngày sau khi mở nắp', 0, 0, 30, 1),
(49, 'TH049', 'Systane Ultra Nước Mắt Nhân Tạo Chai 10ml', 'systane ultra nuoc mat nhan tao chai 10ml', 'Polyethylene Glycol, Propylene Glycol', 'polyethylene glycol propylene glycol', 8, 9, 125000, 'Chai', '/uploads/medicines/th049.jpg', 'PEG 400 0.4%, Propylene glycol 0.3%', 'Làm dịu nhanh khô mắt, mỏi mắt do dùng máy tính', 'Nhỏ 1-2 giọt vào mỗi mắt khi cảm thấy khô rát', 'Tránh chạm đầu nhỏ giọt vào bề mặt mắt', 0, 0, 15, 1),
(50, 'TH050', 'Thuốc Mẫu Ngừng Kinh Doanh (Test Ẩn)', 'thuoc mau ngung kinh doanh test an', 'Vitamin E', 'vitamin e', 8, 2, 60000, 'Hộp', '/uploads/medicines/th050.jpg', 'Tocopherol 400IU', 'Sản phẩm dùng kiểm thử chức năng ẩn thuốc và thông báo khi mua lại', 'Ngừng lưu hành trên trang khách hàng', 'Đã ẩn theo yêu cầu US04 & US16', 0, 1, 10, 1);

-- ----------------------------------------------------------------------------
-- 7. Lô thuốc (62 lô): Gồm lô bình thường, lô sắp hết hạn < 90 ngày, lô đã hết hạn, lô tồn thấp
--    Mốc ngày kiểm tra: 2026-12-02 (dưới 90 ngày = trước 2027-03-02)
-- ----------------------------------------------------------------------------
INSERT INTO `lo_thuoc`
(`id`, `thuoc_id`, `so_lo`, `han_dung`, `so_luong_nhap`, `so_luong_ton`, `gia_nhap`, `ngay_nhap`, `nguoi_nhap_id`, `ghi_chu`) VALUES
(1, 1, 'LOT-TH001-25A', '2026-10-15', 50, 50, 34000, '2025-10-01 09:00:00', 1, 'Lô ĐÃ HẾT HẠN - không được phép xuất bán'),
(2, 1, 'LOT-TH001-26B', '2027-01-20', 100, 96, 35000, '2026-06-01 09:00:00', 1, 'Lô SẮP HẾT HẠN (< 90 ngày) - ưu tiên xuất FEFO'),
(3, 1, 'LOT-TH001-26C', '2028-06-30', 200, 200, 36000, '2026-11-01 09:00:00', 1, 'Lô mới nhập'),
(4, 2, 'LOT-TH002-26A', '2027-09-15', 150, 148, 20000, '2026-09-01 09:00:00', 1, NULL),
(5, 3, 'LOT-TH003-26A', '2027-02-10', 80, 79, 45000, '2026-05-15 09:00:00', 1, 'Cảnh báo sắp hết hạn < 90 ngày'),
(6, 3, 'LOT-TH003-26B', '2028-03-20', 120, 120, 46000, '2026-10-20 09:00:00', 1, NULL),
(7, 4, 'LOT-TH004-26A', '2027-11-30', 90, 90, 32000, '2026-08-10 09:00:00', 1, NULL),
(8, 5, 'LOT-TH005-26A', '2027-10-15', 80, 80, 40000, '2026-08-15 09:00:00', 1, NULL),
(9, 6, 'LOT-TH006-26A', '2028-01-15', 100, 100, 68000, '2026-09-10 09:00:00', 1, NULL),
(10, 7, 'LOT-TH007-26A', '2027-08-20', 120, 120, 25000, '2026-07-20 09:00:00', 1, NULL),
(11, 8, 'LOT-TH008-26A', '2027-12-01', 60, 60, 17000, '2026-08-01 09:00:00', 1, NULL),
(12, 9, 'LOT-TH009-26A', '2028-04-30', 40, 40, 150000, '2026-09-05 09:00:00', 1, NULL),
(13, 10, 'LOT-TH010-26A', '2027-07-15', 150, 150, 27000, '2026-07-01 09:00:00', 1, NULL),

(14, 11, 'LOT-TH011-26A', '2027-02-20', 60, 59, 190000, '2026-06-15 09:00:00', 1, 'Cảnh báo sắp hết hạn < 90 ngày'),
(15, 11, 'LOT-TH011-26B', '2028-05-30', 80, 80, 192000, '2026-11-10 09:00:00', 1, NULL),
(16, 12, 'LOT-TH012-26A', '2027-09-30', 100, 100, 72000, '2026-08-20 09:00:00', 1, NULL),
(17, 13, 'LOT-TH013-26A', '2027-10-25', 90, 90, 49000, '2026-09-12 09:00:00', 1, NULL),
(18, 14, 'LOT-TH014-26A', '2028-01-31', 70, 69, 86000, '2026-10-01 09:00:00', 1, NULL),
(19, 15, 'LOT-TH015-26A', '2027-08-15', 6, 6, 95000, '2026-07-10 09:00:00', 1, 'Cảnh báo tồn thấp dưới mức tối thiểu (6 < 10)'),
(20, 16, 'LOT-TH016-26A', '2027-11-20', 60, 60, 55000, '2026-09-01 09:00:00', 1, NULL),
(21, 17, 'LOT-TH017-26A', '2028-02-28', 50, 50, 122000, '2026-10-12 09:00:00', 1, NULL),
(22, 18, 'LOT-TH018-26A', '2027-12-15', 80, 80, 70000, '2026-09-20 09:00:00', 1, NULL),

(23, 19, 'LOT-TH019-26A', '2028-03-15', 100, 98, 24000, '2026-09-01 09:00:00', 1, NULL),
(24, 20, 'LOT-TH020-26A', '2028-06-20', 90, 88, 38000, '2026-09-18 09:00:00', 1, NULL),
(25, 21, 'LOT-TH021-26A', '2027-12-31', 120, 120, 29000, '2026-08-25 09:00:00', 1, NULL),
(26, 22, 'LOT-TH022-26A', '2028-05-10', 60, 59, 160000, '2026-10-05 09:00:00', 1, NULL),
(27, 23, 'LOT-TH023-26A', '2027-11-15', 50, 50, 34000, '2026-08-12 09:00:00', 1, NULL),
(28, 24, 'LOT-TH024-26A', '2028-07-01', 120, 119, 26000, '2026-10-01 09:00:00', 1, NULL),

(29, 25, 'LOT-TH025-26A', '2027-09-10', 100, 99, 88000, '2026-08-01 09:00:00', 1, NULL),
(30, 26, 'LOT-TH026-26A', '2027-10-18', 80, 78, 118000, '2026-08-22 09:00:00', 1, NULL),
(31, 27, 'LOT-TH027-26A', '2027-01-12', 90, 89, 130000, '2026-05-01 09:00:00', 1, 'Cảnh báo sắp hết hạn < 90 ngày'),
(32, 27, 'LOT-TH027-26B', '2028-04-15', 100, 100, 132000, '2026-11-05 09:00:00', 1, NULL),
(33, 28, 'LOT-TH028-26A', '2028-02-10', 80, 79, 33000, '2026-09-14 09:00:00', 1, NULL),
(34, 29, 'LOT-TH029-26A', '2027-09-25', 100, 99, 22000, '2026-08-05 09:00:00', 1, NULL),
(35, 30, 'LOT-TH030-26A', '2028-08-30', 150, 150, 28000, '2026-10-10 09:00:00', 1, NULL),
(36, 31, 'LOT-TH031-26A', '2027-11-30', 90, 90, 82000, '2026-09-02 09:00:00', 1, NULL),

(37, 32, 'LOT-TH032-26A', '2027-10-10', 100, 99, 41000, '2026-08-18 09:00:00', 1, NULL),
(38, 33, 'LOT-TH033-26A', '2028-01-20', 120, 118, 56000, '2026-09-25 09:00:00', 1, NULL),
(39, 34, 'LOT-TH034-26A', '2027-08-30', 140, 139, 15000, '2026-07-15 09:00:00', 1, NULL),
(40, 35, 'LOT-TH035-26A', '2027-12-20', 100, 100, 20000, '2026-09-05 09:00:00', 1, NULL),
(41, 36, 'LOT-TH036-26A', '2027-07-01', 8, 7, 102000, '2026-07-01 09:00:00', 1, 'Cảnh báo tồn thấp dưới mức tối thiểu (7 < 10)'),
(42, 37, 'LOT-TH037-26A', '2028-02-15', 90, 90, 46000, '2026-09-12 09:00:00', 1, NULL),

(43, 38, 'LOT-TH038-26A', '2028-04-10', 150, 149, 30000, '2026-09-28 09:00:00', 1, NULL),
(44, 39, 'LOT-TH039-26A', '2027-10-05', 100, 99, 55000, '2026-08-15 09:00:00', 1, NULL),
(45, 40, 'LOT-TH040-26A', '2027-11-28', 70, 70, 140000, '2026-09-08 09:00:00', 1, NULL),
(46, 41, 'LOT-TH041-26A', '2028-03-25', 80, 80, 98000, '2026-10-03 09:00:00', 1, NULL),
(47, 42, 'LOT-TH042-26A', '2027-12-10', 90, 89, 37000, '2026-09-10 09:00:00', 1, NULL),
(48, 43, 'LOT-TH043-26A', '2028-06-15', 100, 98, 79000, '2026-10-15 09:00:00', 1, NULL),

(49, 44, 'LOT-TH044-26A', '2027-09-18', 80, 80, 60000, '2026-08-20 09:00:00', 1, NULL),
(50, 45, 'LOT-TH045-26A', '2028-07-20', 200, 199, 12000, '2026-10-01 09:00:00', 1, NULL),
(51, 46, 'LOT-TH046-26A', '2027-11-10', 90, 90, 18000, '2026-09-01 09:00:00', 1, NULL),
(52, 47, 'LOT-TH047-26A', '2027-08-01', 30, 0, 108000, '2026-06-01 09:00:00', 1, 'Đã bán hết tồn kho (0) - dùng kiểm thử hết hàng US16'),

(53, 48, 'LOT-TH048-26A', '2028-09-30', 300, 295, 5500, '2026-10-20 09:00:00', 1, NULL),
(54, 49, 'LOT-TH049-26A', '2027-10-30', 70, 69, 92000, '2026-09-05 09:00:00', 1, NULL),
(55, 50, 'LOT-TH050-25A', '2026-11-10', 20, 20, 42000, '2025-11-01 09:00:00', 1, 'Lô thuốc ngừng bán và đã hết hạn'),
(56, 2, 'LOT-TH002-25A', '2026-11-25', 40, 40, 19500, '2025-11-20 09:00:00', 1, 'Lô ĐÃ HẾT HẠN - không được phép xuất bán'),
(57, 25, 'LOT-TH025-26B', '2027-01-28', 50, 50, 87000, '2026-06-10 09:00:00', 1, 'Cảnh báo sắp hết hạn < 90 ngày'),
(58, 38, 'LOT-TH038-26B', '2027-02-05', 60, 60, 29000, '2026-06-12 09:00:00', 1, 'Cảnh báo sắp hết hạn < 90 ngày'),
(59, 45, 'LOT-TH045-26B', '2027-02-22', 80, 80, 11500, '2026-06-20 09:00:00', 1, 'Cảnh báo sắp hết hạn < 90 ngày'),
(60, 48, 'LOT-TH048-26B', '2027-02-15', 100, 100, 5000, '2026-06-25 09:00:00', 1, 'Cảnh báo sắp hết hạn < 90 ngày'),
(61, 10, 'LOT-TH010-26B', '2028-09-01', 100, 100, 27500, '2026-11-20 09:00:00', 1, NULL),
(62, 33, 'LOT-TH033-26B', '2028-09-15', 80, 80, 56500, '2026-11-22 09:00:00', 1, NULL);

-- ----------------------------------------------------------------------------
-- 8. Giỏ hàng và chi tiết giỏ (US05 - lưu bền vững theo user)
-- ----------------------------------------------------------------------------
INSERT INTO `gio_hang` (`id`, `nguoi_dung_id`) VALUES
(1, 2),
(2, 3),
(3, 4);

INSERT INTO `chi_tiet_gio` (`id`, `gio_hang_id`, `thuoc_id`, `so_luong`) VALUES
(1, 1, 1, 2),
(2, 1, 38, 1),
(3, 2, 26, 2),
(4, 2, 48, 5),
(5, 3, 11, 1);

-- ----------------------------------------------------------------------------
-- 9. Mã giảm giá (US12 - gồm mã hiệu lực, hết hạn, hết lượt)
-- ----------------------------------------------------------------------------
INSERT INTO `ma_giam_gia`
(`id`, `ma_code`, `ten_chuong_trinh`, `mo_ta`, `loai_giam`, `gia_tri`, `giam_toi_da`, `don_toi_thieu`, `ngay_bat_dau`, `ngay_ket_thuc`, `luot_toi_da`, `luot_da_dung`, `dang_hoat_dong`, `nguoi_tao_id`) VALUES
(1, 'PHARMA10', 'Ưu đãi chăm sóc sức khỏe 10%', 'Giảm 10% tối đa 50.000đ cho đơn từ 100.000đ', 'PERCENT', 10, 50000, 100000, '2026-11-01 00:00:00', '2027-03-31 23:59:59', 100, 1, 1, 1),
(2, 'GIAM30K', 'Giảm ngay 30.000đ đơn từ 200K', 'Áp dụng cho mọi đơn hàng đủ điều kiện', 'AMOUNT', 30000, NULL, 200000, '2026-11-15 00:00:00', '2027-02-28 23:59:59', 50, 1, 1, 1),
(3, 'VIP20', 'Tri ân khách hàng thân thiết', 'Giảm 20% tối đa 100.000đ cho đơn từ 300.000đ', 'PERCENT', 20, 100000, 300000, '2026-12-01 00:00:00', '2027-06-30 23:59:59', 30, 1, 1, 1),
(4, 'HETHAN50', 'Khuyến mãi tháng 10 (Đã hết hạn)', 'Mã dùng kiểm thử báo lỗi mã đã hết hạn', 'AMOUNT', 50000, NULL, 150000, '2026-10-01 00:00:00', '2026-10-31 23:59:59', 100, 0, 1, 1),
(5, 'HETLUOT', 'Flash Sale 15% (Đã hết lượt)', 'Mã dùng kiểm thử báo lỗi mã đã hết lượt sử dụng', 'PERCENT', 15, 40000, 100000, '2026-11-01 00:00:00', '2027-01-31 23:59:59', 10, 10, 1, 1);

-- ----------------------------------------------------------------------------
-- 10. 12 Đơn hàng mẫu (đủ 6 trạng thái: PENDING, CONFIRMED, PROCESSING,
--     SHIPPING, COMPLETED, CANCELLED + nhiều ngày phục vụ báo cáo US15)
-- ----------------------------------------------------------------------------
INSERT INTO `don_hang`
(`id`, `ma_don`, `nguoi_dung_id`, `dia_chi_id`, `ten_nguoi_nhan`, `sdt_nguoi_nhan`, `dia_chi_giao`, `hinh_thuc_nhan`, `phi_giao`, `ma_giam_gia_id`, `tien_hang`, `tien_giam`, `tong_tien`, `trang_thai`, `trang_thai_thanh_toan`, `can_don_thuoc`, `ly_do_huy`, `ghi_chu`, `ngay_tao`) VALUES
(1,  'DH20261105001', 2, 1, 'Nguyễn Văn An',  '0912345601', 'Số 298 Đường Cầu Diễn, P. Minh Khai, Q. Bắc Từ Liêm, Hà Nội', 'DELIVERY', 15000, NULL, 144000, 0,     159000, 'COMPLETED',  'PAID',   0, NULL, 'Giao giờ hành chính', '2026-11-05 09:20:00'),
(2,  'DH20261112002', 3, 3, 'Trần Thị Bình',  '0912345602', 'Số 18 Ngõ 68 Hồ Tùng Mậu, P. Mai Dịch, Q. Cầu Giấy, Hà Nội', 'DELIVERY', 15000, 1,    363000, 36300, 341700, 'COMPLETED',  'PAID',   1, NULL, 'Đơn có kháng sinh', '2026-11-12 14:10:00'),
(3,  'DH20261118003', 4, 5, 'Lê Hoàng Cường', '0912345603', 'Nhận tại Nhà thuốc Pharmacity Cầu Giấy',                     'PICKUP',   0,     NULL, 253000, 0,     253000, 'COMPLETED',  'PAID',   0, NULL, 'Khách ghé lấy lúc 17h', '2026-11-18 10:00:00'),
(4,  'DH20261124004', 2, 1, 'Nguyễn Văn An',  '0912345601', 'Số 298 Đường Cầu Diễn, P. Minh Khai, Q. Bắc Từ Liêm, Hà Nội', 'DELIVERY', 15000, 2,    330000, 30000, 315000, 'COMPLETED',  'PAID',   1, NULL, 'Mua định kỳ huyết áp', '2026-11-24 08:45:00'),
(5,  'DH20261128005', 5, 7, 'Phạm Minh Dung', '0912345604', 'Số 102 Đường Láng, P. Thịnh Quang, Q. Đống Đa, Hà Nội',       'DELIVERY', 15000, NULL, 240000, 0,     255000, 'COMPLETED',  'PAID',   0, NULL, NULL, '2026-11-28 16:30:00'),
(6,  'DH20261201006', 3, 4, 'Trần Thị Bình',  '0912345602', 'Thôn 3, Xã Kim Chung, H. Hoài Đức, Hà Nội',                  'DELIVERY', 25000, 3,    408000, 81600, 351400, 'COMPLETED',  'PAID',   0, NULL, 'Giao cuối tuần', '2026-12-01 09:05:00'),
(7,  'DH20261201007', 4, 6, 'Lê Văn Hùng',    '0988776655', 'Số 12 Đường Lê Lợi, P. Trần Hưng Đạo, TP Phủ Lý, Hà Nam',   'DELIVERY', 35000, NULL, 318000, 0,     353000, 'SHIPPING',   'PAID',   1, NULL, 'Gửi về quê cho bố', '2026-12-01 15:20:00'),
(8,  'DH20261202008', 2, 2, 'Nguyễn Văn An',  '0912345601', 'Tầng 5, 144 Xuân Thủy, P. Dịch Vọng Hậu, Q. Cầu Giấy, Hà Nội', 'DELIVERY', 15000, NULL, 184000, 0,     199000, 'PROCESSING', 'UNPAID', 1, NULL, 'Gọi trước khi giao', '2026-12-02 09:00:00'),
(9,  'DH20261202009', 5, 7, 'Phạm Minh Dung', '0912345604', 'Số 102 Đường Láng, P. Thịnh Quang, Q. Đống Đa, Hà Nội',       'DELIVERY', 15000, NULL, 200000, 0,     215000, 'CONFIRMED',  'PAID',   0, NULL, NULL, '2026-12-02 10:15:00'),
(10, 'DH20261202010', 3, 3, 'Trần Thị Bình',  '0912345602', 'Số 18 Ngõ 68 Hồ Tùng Mậu, P. Mai Dịch, Q. Cầu Giấy, Hà Nội', 'DELIVERY', 15000, NULL, 184000, 0,     199000, 'PENDING',    'UNPAID', 1, NULL, 'Chờ quản trị viên duyệt ảnh đơn thuốc', '2026-12-02 11:30:00'),
(11, 'DH20261129011', 4, 5, 'Lê Hoàng Cường', '0912345603', 'Số 45 Đường Quang Trung, P. Quang Trung, Q. Hà Đông, Hà Nội', 'DELIVERY', 15000, NULL, 245000, 0,     260000, 'CANCELLED',  'FAILED', 1, 'Ảnh đơn thuốc bị mờ, không rõ chữ ký bác sĩ nên hủy đặt lại', NULL, '2026-11-29 13:00:00'),
(12, 'DH20261202012', 5, 7, 'Phạm Minh Dung', '0912345604', 'Số 102 Đường Láng, P. Thịnh Quang, Q. Đống Đa, Hà Nội',       'DELIVERY', 15000, NULL, 114000, 0,     129000, 'PENDING',    'FAILED', 0, NULL, 'Thanh toán ví điện tử lần 1 lỗi, chờ khách thử lại', '2026-12-02 12:45:00');

-- ----------------------------------------------------------------------------
-- 11. Chi tiết đơn hàng (25 dòng, khớp chính xác tien_hang của từng đơn)
-- ----------------------------------------------------------------------------
INSERT INTO `chi_tiet_don`
(`id`, `don_hang_id`, `thuoc_id`, `ten_thuoc_luc_mua`, `so_luong`, `don_gia`, `thanh_tien`) VALUES
(1,  1,  1,  'Hapacol 650mg Hộp 100 viên',               2, 48000,  96000),
(2,  1,  48, 'Natri Clorid 0.9% Nhỏ Mắt Mũi Chai 10ml',  3, 9000,   27000),
(3,  1,  34, 'Loratadin 10mg DHG Hộp 20 viên',           1, 21000,  21000),

(4,  2,  11, 'Augmentin 1g GSK Hộp 14 viên',             1, 245000, 245000),
(5,  2,  25, 'Smecta Hương Cam Hộp 30 gói',              1, 118000, 118000),

(6,  3,  27, 'Enterogermina 2 tỷ bào tử Hộp 20 ống',     1, 175000, 175000),
(7,  3,  39, 'Berocca Performance Tuýp 10 viên sủi',     1, 78000,  78000),

(8,  4,  22, 'Atorvastatin 20mg Pfizer Hộp 30 viên',     1, 210000, 210000),
(9,  4,  20, 'Losartan 50mg Boston Hộp 30 viên',         2, 54000,  108000),
(10, 4,  48, 'Natri Clorid 0.9% Nhỏ Mắt Mũi Chai 10ml',  1, 12000,  12000),

(11, 5,  33, 'Eugica Trị Ho Thảo Dược Hộp 100 viên',     2, 79000,  158000),
(12, 5,  38, 'Vitamin C 500mg DHG Lọ 100 viên',          1, 44000,  44000),
(13, 5,  24, 'Aspirin 81mg DHG Hộp 100 viên',            1, 38000,  38000),

(14, 6,  26, 'Gaviscon Dạng Gói Hộp 24 gói',             2, 156000, 312000),
(15, 6,  1,  'Hapacol 650mg Hộp 100 viên',               2, 48000,  96000),

(16, 7,  19, 'Amlodipin 5mg Stella Hộp 30 viên',         2, 35000,  70000),
(17, 7,  43, 'Hoạt Huyết Dưỡng Não Traphaco Hộp 50 viên',2, 108000, 216000),
(18, 7,  29, 'Berberin 100mg Traphaco Lọ 100 viên',      1, 32000,  32000),

(19, 8,  36, 'Ventolin Inhaler 100mcg GSK Bình xịt',     1, 138000, 138000),
(20, 8,  28, 'Omeprazol 20mg Stella Hộp 30 viên',        1, 46000,  46000),

(21, 9,  49, 'Systane Ultra Nước Mắt Nhân Tạo Chai 10ml',1, 125000, 125000),
(22, 9,  2,  'Panadol Extra Đỏ Vỉ 12 viên',              2, 28000,  56000),
(23, 9,  45, 'Povidon Iod 10% Sát Khuẩn Chai 20ml',      1, 19000,  19000),

(24, 10, 14, 'Cefuroxime 500mg Pymepharco Hộp 10 viên',  1, 115000, 115000),
(25, 10, 32, 'Acetylcystein 200mg Imexpharm Hộp 30 gói', 1, 58000,  58000),
(26, 10, 48, 'Natri Clorid 0.9% Nhỏ Mắt Mũi Chai 10ml',  1, 11000,  11000),

(27, 11, 11, 'Augmentin 1g GSK Hộp 14 viên',             1, 245000, 245000),

(28, 12, 3,  'Efferalgan 500mg Tuýp 16 viên sủi',        1, 62000,  62000),
(29, 12, 42, 'Kẽm Zinc 15mg Boston Hộp 30 viên',         1, 52000,  52000);

-- ----------------------------------------------------------------------------
-- 12. Xuất kho theo lô FEFO (đơn 11 đã hoàn tồn khi hủy)
-- ----------------------------------------------------------------------------
INSERT INTO `xuat_kho` (`id`, `don_hang_id`, `lo_thuoc_id`, `so_luong`, `da_hoan_ton`, `ngay_xuat`, `ngay_hoan`) VALUES
(1,  1,  2,  2, 0, '2026-11-05 09:20:00', NULL),
(2,  1,  53, 3, 0, '2026-11-05 09:20:00', NULL),
(3,  1,  39, 1, 0, '2026-11-05 09:20:00', NULL),
(4,  2,  14, 1, 0, '2026-11-12 14:10:00', NULL),
(5,  2,  29, 1, 0, '2026-11-12 14:10:00', NULL),
(6,  3,  31, 1, 0, '2026-11-18 10:00:00', NULL),
(7,  3,  44, 1, 0, '2026-11-18 10:00:00', NULL),
(8,  4,  26, 1, 0, '2026-11-24 08:45:00', NULL),
(9,  4,  24, 2, 0, '2026-11-24 08:45:00', NULL),
(10, 4,  53, 1, 0, '2026-11-24 08:45:00', NULL),
(11, 5,  38, 2, 0, '2026-11-28 16:30:00', NULL),
(12, 5,  43, 1, 0, '2026-11-28 16:30:00', NULL),
(13, 5,  28, 1, 0, '2026-11-28 16:30:00', NULL),
(14, 6,  30, 2, 0, '2026-12-01 09:05:00', NULL),
(15, 6,  2,  2, 0, '2026-12-01 09:05:00', NULL),
(16, 7,  23, 2, 0, '2026-12-01 15:20:00', NULL),
(17, 7,  48, 2, 0, '2026-12-01 15:20:00', NULL),
(18, 7,  34, 1, 0, '2026-12-01 15:20:00', NULL),
(19, 8,  41, 1, 0, '2026-12-02 09:00:00', NULL),
(20, 8,  33, 1, 0, '2026-12-02 09:00:00', NULL),
(21, 9,  54, 1, 0, '2026-12-02 10:15:00', NULL),
(22, 9,  4,  2, 0, '2026-12-02 10:15:00', NULL),
(23, 9,  50, 1, 0, '2026-12-02 10:15:00', NULL),
(24, 10, 18, 1, 0, '2026-12-02 11:30:00', NULL),
(25, 10, 37, 1, 0, '2026-12-02 11:30:00', NULL),
(26, 10, 53, 1, 0, '2026-12-02 11:30:00', NULL),
(27, 11, 14, 1, 1, '2026-11-29 13:00:00', '2026-11-29 15:10:00'),
(28, 12, 5,  1, 0, '2026-12-02 12:45:00', NULL),
(29, 12, 47, 1, 0, '2026-12-02 12:45:00', NULL);

-- ----------------------------------------------------------------------------
-- 13. Lịch sử chuyển trạng thái đơn hàng (US09, US10)
-- ----------------------------------------------------------------------------
INSERT INTO `lich_su_trang_thai` (`don_hang_id`, `trang_thai`, `ghi_chu`, `nguoi_thuc_hien_id`, `thoi_gian`) VALUES
(1, 'PENDING',    'Khách hàng tạo đơn hàng mới', 2, '2026-11-05 09:20:00'),
(1, 'CONFIRMED',  'Quản trị viên xác nhận đơn', 1, '2026-11-05 09:40:00'),
(1, 'PROCESSING', 'Đang đóng gói thuốc', 1, '2026-11-05 10:15:00'),
(1, 'SHIPPING',   'Bàn giao đơn vị vận chuyển', 1, '2026-11-05 13:00:00'),
(1, 'COMPLETED',  'Giao hàng thành công', 1, '2026-11-06 10:30:00'),

(2, 'PENDING',    'Khách hàng tạo đơn kèm ảnh đơn thuốc', 3, '2026-11-12 14:10:00'),
(2, 'CONFIRMED',  'Đã duyệt đơn thuốc và xác nhận đơn', 1, '2026-11-12 14:45:00'),
(2, 'PROCESSING', 'Đang chuẩn bị hàng theo lô FEFO', 1, '2026-11-12 15:20:00'),
(2, 'SHIPPING',   'Đang giao tới khách hàng', 1, '2026-11-13 08:30:00'),
(2, 'COMPLETED',  'Hoàn tất giao hàng', 1, '2026-11-13 14:00:00'),

(3, 'PENDING',    'Đặt nhận tại nhà thuốc', 4, '2026-11-18 10:00:00'),
(3, 'CONFIRMED',  'Xác nhận giữ hàng tại quầy', 1, '2026-11-18 10:15:00'),
(3, 'PROCESSING', 'Đã chuẩn bị túi thuốc', 1, '2026-11-18 11:00:00'),
(3, 'COMPLETED',  'Khách đã nhận tại quầy và thanh toán', 1, '2026-11-18 17:10:00'),

(6, 'PENDING',    'Khách hàng tạo đơn hàng mới', 3, '2026-12-01 09:05:00'),
(6, 'CONFIRMED',  'Đã xác nhận thanh toán chuyển khoản', 1, '2026-12-01 09:20:00'),
(6, 'PROCESSING', 'Đang đóng gói', 1, '2026-12-01 10:00:00'),
(6, 'SHIPPING',   'Đang giao hàng', 1, '2026-12-01 13:30:00'),
(6, 'COMPLETED',  'Giao thành công', 1, '2026-12-01 17:45:00'),

(7, 'PENDING',    'Đơn có thuốc kê đơn tim mạch', 4, '2026-12-01 15:20:00'),
(7, 'CONFIRMED',  'Đã duyệt đơn thuốc & xác nhận', 1, '2026-12-01 16:00:00'),
(7, 'PROCESSING', 'Đang đóng gói gửi liên tỉnh', 1, '2026-12-01 17:00:00'),
(7, 'SHIPPING',   'Đơn vị vận chuyển đang giao tới Hà Nam', 1, '2026-12-02 08:00:00'),

(8, 'PENDING',    'Đơn thuốc kê đơn hô hấp', 2, '2026-12-02 09:00:00'),
(8, 'CONFIRMED',  'Đã duyệt đơn thuốc Ventolin', 1, '2026-12-02 09:25:00'),
(8, 'PROCESSING', 'Đang đóng gói tại kho', 1, '2026-12-02 10:10:00'),

(9, 'PENDING',    'Khách đặt đơn mới', 5, '2026-12-02 10:15:00'),
(9, 'CONFIRMED',  'Đã xác nhận chuyển khoản', 1, '2026-12-02 10:35:00'),

(10, 'PENDING',   'Chờ quản trị viên duyệt ảnh đơn thuốc', 3, '2026-12-02 11:30:00'),

(11, 'PENDING',   'Khách đặt đơn có Augmentin 1g', 4, '2026-11-29 13:00:00'),
(11, 'CANCELLED', 'Đơn thuốc bị từ chối và khách hủy để tải lại', 4, '2026-11-29 15:10:00'),

(12, 'PENDING',   'Tạo đơn mới, chờ thử lại thanh toán ví điện tử', 5, '2026-12-02 12:45:00');

-- ----------------------------------------------------------------------------
-- 14. Thanh toán (US07 - COD, BANK_TRANSFER, E_WALLET; UNPAID, PAID, FAILED)
-- ----------------------------------------------------------------------------
INSERT INTO `thanh_toan`
(`id`, `don_hang_id`, `phuong_thuc`, `so_tien`, `trang_thai`, `ma_giao_dich`, `phan_hoi_cong_tt`, `ngay_tao`, `ngay_thanh_toan`) VALUES
(1,  1,  'E_WALLET',      159000, 'PAID',   'SBX-EW-20261105-001', '00 - Giao dịch sandbox thành công', '2026-11-05 09:21:00', '2026-11-05 09:22:00'),
(2,  2,  'BANK_TRANSFER', 341700, 'PAID',   'SBX-BT-20261112-002', '00 - Chuyển khoản xác nhận thành công', '2026-11-12 14:12:00', '2026-11-12 14:15:00'),
(3,  3,  'COD',           253000, 'PAID',   'COD-20261118-003',    'Thu tiền mặt tại quầy thành công', '2026-11-18 10:00:00', '2026-11-18 17:10:00'),
(4,  4,  'E_WALLET',      315000, 'PAID',   'SBX-EW-20261124-004', '00 - Giao dịch sandbox thành công', '2026-11-24 08:46:00', '2026-11-24 08:47:00'),
(5,  5,  'COD',           255000, 'PAID',   'COD-20261128-005',    'Shipper thu COD thành công', '2026-11-28 16:30:00', '2026-11-29 11:00:00'),
(6,  6,  'BANK_TRANSFER', 351400, 'PAID',   'SBX-BT-20261201-006', '00 - Chuyển khoản sandbox thành công', '2026-12-01 09:06:00', '2026-12-01 09:10:00'),
(7,  7,  'E_WALLET',      353000, 'PAID',   'SBX-EW-20261201-007', '00 - Giao dịch sandbox thành công', '2026-12-01 15:22:00', '2026-12-01 15:23:00'),
(8,  8,  'COD',           199000, 'UNPAID', 'COD-20261202-008',    'Chờ thu tiền khi nhận hàng', '2026-12-02 09:00:00', NULL),
(9,  9,  'BANK_TRANSFER', 215000, 'PAID',   'SBX-BT-20261202-009', '00 - Chuyển khoản sandbox thành công', '2026-12-02 10:16:00', '2026-12-02 10:20:00'),
(10, 10, 'COD',           199000, 'UNPAID', 'COD-20261202-010',    'Chờ duyệt đơn thuốc và thu khi giao', '2026-12-02 11:30:00', NULL),
(11, 11, 'E_WALLET',      260000, 'FAILED', 'SBX-EW-20261129-011', '99 - Khách hủy giao dịch / đơn bị hủy', '2026-11-29 13:02:00', NULL),
(12, 12, 'E_WALLET',      129000, 'FAILED', 'SBX-EW-20261202-012', '24 - Sandbox giả lập hết hạn phiên ví', '2026-12-02 12:46:00', NULL);

-- ----------------------------------------------------------------------------
-- 15. Ảnh đơn thuốc (US08 - đủ 3 trạng thái PENDING_REVIEW, APPROVED, REJECTED)
-- ----------------------------------------------------------------------------
INSERT INTO `don_thuoc`
(`id`, `don_hang_id`, `duong_dan_anh`, `ten_tep_goc`, `dinh_dang`, `kich_thuoc_byte`, `trang_thai`, `nguoi_duyet_id`, `ly_do_tu_choi`, `ngay_gui`, `ngay_duyet`) VALUES
(1, 2,  'storage/prescriptions/rx_20261112_002.jpg', 'don_thuoc_binh.jpg',   'jpg',  842150,  'APPROVED',       1, NULL, '2026-11-12 14:10:00', '2026-11-12 14:40:00'),
(2, 4,  'storage/prescriptions/rx_20261124_004.png', 'don_tim_mach_an.png',  'png',  1250400, 'APPROVED',       1, NULL, '2026-11-24 08:45:00', '2026-11-24 09:05:00'),
(3, 7,  'storage/prescriptions/rx_20261201_007.jpg', 'don_huyet_ap_bo.jpg',  'jpg',  965320,  'APPROVED',       1, NULL, '2026-12-01 15:20:00', '2026-12-01 15:55:00'),
(4, 8,  'storage/prescriptions/rx_20261202_008.png', 'don_ho_hap_an.png',    'png',  714200,  'APPROVED',       1, NULL, '2026-12-02 09:00:00', '2026-12-02 09:20:00'),
(5, 10, 'storage/prescriptions/rx_20261202_010.jpg', 'don_khang_sinh_02.jpg','jpg',  1120500, 'PENDING_REVIEW', NULL, NULL, '2026-12-02 11:30:00', NULL),
(6, 11, 'storage/prescriptions/rx_20261129_011.jpg', 'don_mo_cuong.jpg',     'jpg',  640800,  'REJECTED',       1, 'Ảnh đơn thuốc bị mờ thông tin hàm lượng và thiếu dấu mộc cơ sở khám chữa bệnh', '2026-11-29 13:00:00', '2026-11-29 14:20:00');

-- ----------------------------------------------------------------------------
-- 16. Hỏi đáp và tư vấn (US13)
-- ----------------------------------------------------------------------------
INSERT INTO `cau_hoi` (`id`, `nguoi_dung_id`, `thuoc_id`, `noi_dung`, `trang_thai`, `ngay_gui`) VALUES
(1, 2, 1,  'Tôi bị sốt 38.5 độ thì uống Hapacol 650mg cách nhau mấy tiếng và có dùng chung với Panadol Extra được không?', 'ANSWERED', '2026-12-01 10:00:00'),
(2, 3, 25, 'Bé nhà tôi 6 tuổi uống Smecta pha với sữa được không ạ?', 'ANSWERED', '2026-12-01 14:30:00'),
(3, 4, 19, 'Bố tôi uống Amlodipin 5mg buổi sáng hay buổi tối tốt hơn? Có cần tải đơn thuốc khi đặt không?', 'ANSWERED', '2026-12-01 18:10:00'),
(4, 5, 36, 'Bình xịt Ventolin bảo quản ở nhiệt độ phòng hay tủ lạnh, và nếu đang hết hàng thuốc khác tương tự thì tư vấn giúp tôi?', 'WAITING', '2026-12-02 11:00:00'),
(5, 2, 28, 'Omeprazol 20mg nên uống trước ăn sáng hay sau ăn tối để giảm trào ngược hiệu quả nhất?', 'WAITING', '2026-12-02 12:15:00');

INSERT INTO `tra_loi` (`id`, `cau_hoi_id`, `nguoi_tra_loi_id`, `noi_dung`, `ngay_tra_loi`) VALUES
(1, 1, 1, 'Chào anh An, mỗi liều Hapacol 650mg cách nhau 4-6 giờ và tuyệt đối không uống kèm Panadol Extra vì cả hai đều chứa Paracetamol dễ gây quá liều gan. Lưu ý: Tư vấn không thay thế chỉ định của bác sĩ.', '2026-12-01 10:25:00'),
(2, 2, 1, 'Chào chị Bình, với trẻ em có thể hòa Smecta vào khoảng 50ml nước lọc hoặc trộn cùng thức ăn loãng, uống cách các thuốc khác ít nhất 2 giờ. Tư vấn không thay thế chỉ định của bác sĩ.', '2026-12-01 14:55:00'),
(3, 3, 1, 'Chào anh Cường, Amlodipin 5mg thường uống 1 lần/ngày vào một khung giờ cố định (thường là buổi sáng) và đây là thuốc kê đơn nên cần tải ảnh đơn thuốc hợp lệ khi đặt. Tư vấn không thay thế chỉ định của bác sĩ.', '2026-12-01 18:35:00');

-- ----------------------------------------------------------------------------
-- 17. Nhật ký thao tác quan trọng (US17 - chỉ ghi thêm)
-- ----------------------------------------------------------------------------
INSERT INTO `nhat_ky`
(`id`, `nguoi_dung_id`, `hanh_dong`, `doi_tuong`, `doi_tuong_id`, `gia_tri_cu`, `gia_tri_moi`, `dia_chi_ip`, `thoi_gian`) VALUES
(1, 1, 'LOGIN', 'nguoi_dung', 1, NULL, JSON_OBJECT('email', 'admin@pharmacity.vn', 'vai_tro', 'ADMIN'), '127.0.0.1', '2026-12-02 08:30:00'),
(2, 6, 'LOGIN_FAILED', 'nguoi_dung', 6, JSON_OBJECT('so_lan_sai', 4), JSON_OBJECT('so_lan_sai', 5, 'trang_thai', 'LOCKED'), '192.168.1.25', '2026-12-01 14:10:00'),
(3, 1, 'UPDATE_MEDICINE_PRICE', 'thuoc', 1, JSON_OBJECT('gia_ban', 45000), JSON_OBJECT('gia_ban', 48000), '127.0.0.1', '2026-11-20 09:15:00'),
(4, 1, 'HIDE_MEDICINE', 'thuoc', 50, JSON_OBJECT('da_an', 0), JSON_OBJECT('da_an', 1), '127.0.0.1', '2026-11-25 16:00:00'),
(5, 1, 'APPROVE_PRESCRIPTION', 'don_thuoc', 4, JSON_OBJECT('trang_thai', 'PENDING_REVIEW'), JSON_OBJECT('trang_thai', 'APPROVED', 'don_hang_id', 8), '127.0.0.1', '2026-12-02 09:20:00'),
(6, 1, 'REJECT_PRESCRIPTION', 'don_thuoc', 6, JSON_OBJECT('trang_thai', 'PENDING_REVIEW'), JSON_OBJECT('trang_thai', 'REJECTED', 'ly_do', 'Ảnh mờ thiếu dấu mộc'), '127.0.0.1', '2026-11-29 14:20:00'),
(7, 4, 'CANCEL_ORDER', 'don_hang', 11, JSON_OBJECT('trang_thai', 'PENDING'), JSON_OBJECT('trang_thai', 'CANCELLED', 'hoan_ton', true), '192.168.1.18', '2026-11-29 15:10:00'),
(8, 1, 'UPDATE_ORDER_STATUS', 'don_hang', 7, JSON_OBJECT('trang_thai', 'PROCESSING'), JSON_OBJECT('trang_thai', 'SHIPPING'), '127.0.0.1', '2026-12-02 08:00:00');

-- ----------------------------------------------------------------------------
-- 18. Thông báo mẫu (US06, US08, US09, US10, US13)
-- ----------------------------------------------------------------------------
INSERT INTO `thong_bao` (`nguoi_dung_id`, `tieu_de`, `noi_dung`, `loai`, `lien_ket_id`, `da_doc`, `ngay_tao`) VALUES
(2, 'Đơn hàng DH20261202008 đã được duyệt đơn thuốc', 'Quản trị viên đã duyệt đơn thuốc cho đơn DH20261202008 và chuyển sang đóng gói.', 'PRESCRIPTION', 8, 1, '2026-12-02 09:20:05'),
(2, 'Câu hỏi tư vấn đã được trả lời', 'Quản trị viên đã phản hồi câu hỏi về Hapacol 650mg của bạn.', 'CONSULTATION', 1, 1, '2026-12-01 10:25:05'),
(3, 'Đơn hàng DH20261202010 đã được tiếp nhận', 'Đơn hàng DH20261202010 đang chờ quản trị viên kiểm tra ảnh đơn thuốc.', 'ORDER', 10, 0, '2026-12-02 11:30:05'),
(4, 'Đơn hàng DH20261201007 đang được giao', 'Đơn hàng DH20261201007 đang trên đường giao tới địa chỉ TP Phủ Lý, Hà Nam.', 'ORDER', 7, 0, '2026-12-02 08:00:05'),
(4, 'Đơn thuốc DH20261129011 bị từ chối', 'Ảnh đơn thuốc bị mờ thông tin hàm lượng và thiếu dấu mộc cơ sở khám chữa bệnh.', 'PRESCRIPTION', 11, 1, '2026-11-29 14:20:05');
