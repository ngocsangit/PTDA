# Bàn giao BE1 -> BE2 và Frontend

Tài liệu này mô tả những gì BE2 (cart, order, prescription, payment, report) và Frontend cần biết để dùng phần việc của BE1.
Chi tiết từng API xem Swagger: `http://localhost:5001/api-docs`.

## 1. Quy ước chung

| Nội dung | Quy ước |
|---|---|
| Thành công | `{ "success": true, "message": "...", "data": ... }` |
| Lỗi | `{ "success": false, "message": "...", "errorCode": "...", "details": [...] }` |
| Danh sách | `data: { items: [...], pagination: { page, limit, total, totalPages } }` |
| Xác thực | Header `Authorization: Bearer <token>` |
| Tạo mới | 201; xóa 204 không body |
| Tiền | Số nguyên VNĐ (kiểu Number), ngày giờ là chuỗi ISO |

Mã lỗi thường gặp: `VALIDATION_ERROR` (400, kèm `details[{location, field, message}]`), `UNAUTHORIZED` / `INVALID_TOKEN` / `TOKEN_EXPIRED` / `TOKEN_REVOKED` (401), `FORBIDDEN` / `ACCOUNT_LOCKED` (403), `*_NOT_FOUND` (404), `*_EXISTS` / `MEDICINE_OUT_OF_STOCK` (409).

## 2. Cách viết module mới (BE2) theo khuôn của BE1

Mỗi route đi qua chuỗi: `auth -> authorize -> validate -> [auditLogger] -> controller -> service -> repository`.

```js
router.post('/orders', auth, authorize(ROLES.CUSTOMER), validate(createOrderSchema), orderController.create);
```

- `req.user = { accountId, role, fullName }` có sau `auth`. **Luôn lọc dữ liệu theo `req.user.accountId`**, không tin `userId` do client gửi.
- `validate({ params, query, body })` trả dữ liệu đã ép kiểu: `req.query.page` là số. (Express 5: không gán thẳng `req.query`, middleware đã xử lý.)
- Ném lỗi bằng `throw new AppError(status, 'MA_LOI', 'Thông báo')`; `errorHandler` tự chuyển thành JSON.
- Chỉ `*.repository.js` được import `prisma`. Service cần transaction thì dùng `withTransaction(async (tx) => {...})` từ `config/db.js` rồi truyền `tx` xuống repository (mọi hàm repository của BE1 nhận tham số cuối `db`).
- Upload ảnh đơn thuốc: dùng `uploadPrescriptionImage` trong `config/upload.js` (lưu ở `storage/prescriptions`, không công khai, jpg/png, tối đa 5MB). Trả ảnh về cho người có quyền qua API kiểm tra quyền, không dùng static.
- Ghi nhật ký: `auditLogger('HANH_DONG', 'ten_bang')` trên route tạo mới (controller đặt `res.locals.audit = { targetId }`), hoặc gọi `auditService.log(...)` / `auditService.logChange({ before, after })` trong service. Dữ liệu nhạy cảm được che tự động.
- Đăng ký routes: thêm `router.use(orderRoutes)` vào `src/routes.js` (có chỗ ghi chú sẵn).

## 3. Hàm BE1 cung cấp cho BE2

Gọi qua service, không gọi repository/Prisma của module khác.

### Tài khoản và địa chỉ
```js
import { addressService } from '../account/address.service.js';
const address = await addressService.getOwnedAddress(userId, addressId);
// 404 ADDRESS_NOT_FOUND nếu không tồn tại HOẶC không thuộc userId (chặn đặt hàng vào địa chỉ người khác).
// Trả bản ghi Prisma gốc: recipientName, phone, streetAddress, ward, district, city, area.
// area dùng để tính phí giao hàng: NOI_THANH | NGOAI_THANH | TINH_KHAC
```

### Kho thuốc
```js
import { inventoryService } from '../inventory/inventory.service.js';

// Tồn có thể bán của nhiều thuốc (chỉ tính lô còn hạn, còn hàng). Map<medicineId, qty>
const stock = await inventoryService.getAvailableStockMap([1, 2, 3]);

// Trừ kho theo FEFO, TRONG transaction tạo đơn (đơn phải được tạo trước để có orderId)
await withTransaction(async (tx) => {
  const order = await orderRepository.create(data, tx);
  await inventoryService.deductStock(order.id, [{ medicineId: 1, quantity: 2 }], tx);
  // ...tạo order items, ghi dùng mã giảm giá...
});
// Không đủ hàng: ném 409 MEDICINE_OUT_OF_STOCK và cả transaction bị hủy.

// Hủy đơn: hoàn đúng số lượng về đúng lô; gọi lại nhiều lần không hoàn trùng
await inventoryService.restoreStock(orderId, tx);
```

### Khuyến mãi
```js
import { promotionService } from '../promotion/promotion.service.js';

// 1) Kiểm tra mã + tính tiền giảm. KHÔNG đổi dữ liệu. subtotal PHẢI do server tính từ giỏ hàng.
const r = await promotionService.applyCode(code, subtotal);
// r = { promotionId, code, discountAmount, subtotal, totalAfterDiscount }
// Lỗi 400: PROMOTION_INACTIVE | PROMOTION_NOT_STARTED | PROMOTION_EXPIRED | PROMOTION_USED_UP | MIN_ORDER_NOT_MET; 404: PROMOTION_NOT_FOUND

// 2) Khi tạo đơn thành công, ghi nhận đã dùng một lượt (nguyên tử, chống vượt lượt) - trong cùng transaction:
await promotionService.redeem(r.promotionId, tx);   // 409 PROMOTION_USED_UP nếu vừa hết lượt

// 3) Khi hủy đơn có dùng mã, trả lại lượt:
await promotionService.release(order.promotionId, tx);
```
> Nếu không gọi `redeem`, `usedCount` không tăng và mã sẽ không bao giờ "hết lượt".

### Nhật ký
```js
await auditService.log({ userId, action: 'UPDATE_ORDER_STATUS', targetType: 'don_hang', targetId, oldValue: { status: 'PENDING' }, newValue: { status: 'CONFIRMED' }, ipAddress: req.ip });
```
`auditService.log` không bao giờ ném lỗi nên không làm hỏng nghiệp vụ chính.

## 4. Cho Frontend

- `GET /medicines` trả `stockQuantity` và `inStock` cho từng thuốc; dùng để hiện "Hết hàng" và chặn thêm vào giỏ.
- Từ khóa tìm kiếm gõ có dấu hay không dấu đều ra cùng kết quả.
- Thuốc/nhóm thuốc bị ẩn không xuất hiện trong API công khai (chi tiết trả 404).
- Ảnh thuốc admin tải lên có `imageUrl` dạng `/uploads/medicines/<tên>`; ghép với origin của backend (ví dụ `http://localhost:5001`). Ảnh seed có dạng `/images/medicines/thxxx.jpg` là file tĩnh của frontend.
- Sau khi đăng xuất, token cũ bị vô hiệu ngay (401 `TOKEN_REVOKED`). Hết hạn mặc định sau 1 ngày (`JWT_EXPIRES_IN`).
- Khách bị admin khóa: mọi API trả 403 `ACCOUNT_LOCKED` ngay lập tức; FE nên xóa token và về trang đăng nhập.

## 5. API bổ sung ngoài bảng phân công

Các API này cần cho trang quản trị nhưng chưa có trong bảng phân công ban đầu:
`GET /admin/categories`, `GET /admin/medicines`, `GET /admin/medicines/{id}`, `POST /admin/medicines/{id}/image`, `GET /admin/promotions/{id}`, `DELETE /addresses/{id}`, `PATCH /addresses/{id}/default`.

## 6. Giới hạn đã biết

- Danh sách token đã đăng xuất lưu trong bộ nhớ: mất khi restart server và không dùng chung giữa nhiều instance. Đủ cho đồ án 1 server; triển khai thật nên chuyển sang Redis hoặc bảng DB.
- Chưa có thông báo (bảng `thong_bao`) khi admin trả lời câu hỏi tư vấn.
