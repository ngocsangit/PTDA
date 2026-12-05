import { Router } from 'express';
import accountRoutes from './modules/account/account.routes.js';
import addressRoutes from './modules/account/address.routes.js';
import auditRoutes from './modules/audit/audit.routes.js';
import categoryRoutes from './modules/category/category.routes.js';
import consultationRoutes from './modules/consultation/consultation.routes.js';
import inventoryRoutes from './modules/inventory/inventory.routes.js';
import medicineRoutes from './modules/medicine/medicine.routes.js';
import promotionRoutes from './modules/promotion/promotion.routes.js';
import cartRoutes from './modules/cart/cart.routes.js';
import orderRoutes from './modules/order/order.routes.js';
import paymentRoutes from './modules/payment/payment.routes.js';
import prescriptionRoutes from './modules/prescription/prescription.routes.js';
import reportRoutes from './modules/report/report.routes.js';
import pharmacyRoutes from './modules/pharmacy/pharmacy.routes.js';
import { sendOk } from './common/utils/apiResponse.js';

const router = Router();

// Kiểm tra server đang chạy.
router.get('/health', (_req, res) => sendOk(res, { status: 'OK' }, 'Pharmacity API is running'));

// ----- BE1: tài khoản, danh mục, thuốc, kho, khuyến mãi, tư vấn, nhật ký -----
router.use(accountRoutes);
router.use(addressRoutes);
router.use(categoryRoutes);
router.use(medicineRoutes);
router.use(inventoryRoutes);
router.use(promotionRoutes);
router.use(consultationRoutes);
router.use(auditRoutes);

// ----- BE2: giỏ hàng, đơn hàng, thanh toán, đơn thuốc, báo cáo -----
router.use(cartRoutes);
router.use(orderRoutes);
router.use(paymentRoutes);
router.use(prescriptionRoutes);
router.use(reportRoutes);
router.use(pharmacyRoutes);

export default router;