import { Router } from 'express';
import accountRoutes from './modules/account/account.routes.js';
import addressRoutes from './modules/account/address.routes.js';
import auditRoutes from './modules/audit/audit.routes.js';
import categoryRoutes from './modules/category/category.routes.js';
import consultationRoutes from './modules/consultation/consultation.routes.js';
import inventoryRoutes from './modules/inventory/inventory.routes.js';
import medicineRoutes from './modules/medicine/medicine.routes.js';
import promotionRoutes from './modules/promotion/promotion.routes.js';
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

// ----- BE2: thêm routes của cart, order, prescription, payment, report ở đây -----

export default router;
