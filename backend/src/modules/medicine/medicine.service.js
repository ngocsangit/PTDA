import fs from 'node:fs/promises';
import path from 'node:path';
import { medicineRepository } from './medicine.repository.js';
import { toAdminMedicine, toBrandResponse, toMedicineDetail, toMedicineSummary } from './medicine.mapper.js';
import { auditService } from '../audit/audit.service.js';
import { inventoryService } from '../inventory/inventory.service.js';
import { medicineImageDir, MEDICINE_IMAGE_URL_PREFIX } from '../../config/upload.js';
import { AppError } from '../../common/utils/AppError.js';
import { todayDate } from '../../common/utils/date.js';
import { paginated, toSkipTake } from '../../common/utils/pagination.js';
import { normalizeKeyword, removeVietnameseAccents } from '../../common/utils/text.js';

const ORDER_BY = {
  newest: [{ createdAt: 'desc' }, { id: 'desc' }],
  price_asc: [{ price: 'asc' }, { id: 'asc' }],
  price_desc: [{ price: 'desc' }, { id: 'asc' }],
  name_asc: [{ name: 'asc' }, { id: 'asc' }],
};

/**
 * Điều kiện tìm kiếm. Từ khóa được so khớp cả bản có dấu lẫn không dấu nên gõ
 * "thuoc ho" vẫn ra "Thuốc ho" (US03).
 */
function buildWhere(query, { adminView }) {
  const where = {};

  if (!adminView) {
    where.isHidden = false; // thuốc đã ẩn không hiển thị với khách (TC04)
    where.category = { isVisible: true }; // nhóm đã ẩn thì thuốc trong nhóm cũng ẩn
  } else if (query.isHidden !== undefined) {
    where.isHidden = query.isHidden;
  }

  const keyword = normalizeKeyword(query.keyword);
  if (keyword) {
    const unsigned = removeVietnameseAccents(keyword);
    where.OR = [
      { name: { contains: keyword } },
      { nameUnsigned: { contains: unsigned } },
      { activeIngredient: { contains: keyword } },
      { activeIngredientUnsigned: { contains: unsigned } },
      { code: { contains: keyword } },
    ];
  }

  if (query.categoryId) where.categoryId = query.categoryId;
  if (query.brandId) where.brandId = query.brandId;
  if (query.isPrescription !== undefined) where.isPrescription = query.isPrescription;

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.price = {};
    if (query.minPrice !== undefined) where.price.gte = query.minPrice;
    if (query.maxPrice !== undefined) where.price.lte = query.maxPrice;
  }

  if (query.inStock === true) {
    where.batches = { some: { remainingQty: { gt: 0 }, expiryDate: { gt: todayDate() } } };
  } else if (query.inStock === false) {
    where.NOT = { batches: { some: { remainingQty: { gt: 0 }, expiryDate: { gt: todayDate() } } } };
  }
  return where;
}

async function listMedicines(query, { adminView }) {
  const paging = toSkipTake(query);
  const [rows, total] = await medicineRepository.findManyWithCount({
    where: buildWhere(query, { adminView }),
    orderBy: ORDER_BY[query.sort] ?? ORDER_BY.newest,
    skip: paging.skip,
    take: paging.take,
  });

  // Một truy vấn lấy tồn của cả trang (tránh gọi lặp theo từng thuốc).
  const stock = await inventoryService.getAvailableStockMap(rows.map((m) => m.id));
  const mapper = adminView ? toAdminMedicine : toMedicineSummary;
  return paginated(
    rows.map((m) => mapper(m, stock.get(m.id) ?? 0)),
    paging,
    total,
  );
}

async function assertCategoryAndBrandExist({ categoryId, brandId }) {
  if (!(await medicineRepository.findCategoryById(categoryId))) {
    throw new AppError(400, 'CATEGORY_NOT_FOUND', 'Nhóm thuốc không tồn tại');
  }
  if (!(await medicineRepository.findBrandById(brandId))) {
    throw new AppError(400, 'BRAND_NOT_FOUND', 'Thương hiệu không tồn tại');
  }
}

async function assertCodeAvailable(code, exceptId) {
  const existing = await medicineRepository.findByCode(code);
  if (existing && existing.id !== exceptId) {
    throw new AppError(409, 'MEDICINE_CODE_EXISTS', `Mã thuốc "${code}" đã tồn tại`);
  }
}

async function getMedicineOrFail(id) {
  const medicine = await medicineRepository.findById(id);
  if (!medicine) throw new AppError(404, 'MEDICINE_NOT_FOUND', 'Không tìm thấy thuốc');
  return medicine;
}

// Cột *_khong_dau phục vụ tìm kiếm không dấu; luôn tính lại từ tên/hoạt chất để không bị lệch.
const withUnsignedColumns = (data) => ({
  ...data,
  nameUnsigned: removeVietnameseAccents(data.name).toLowerCase(),
  activeIngredientUnsigned: removeVietnameseAccents(data.activeIngredient).toLowerCase(),
});

// Phần dữ liệu có ý nghĩa để so sánh khi ghi nhật ký.
const snapshot = (m) => ({
  code: m.code,
  name: m.name,
  activeIngredient: m.activeIngredient,
  categoryId: m.categoryId,
  brandId: m.brandId,
  price: m.price,
  unit: m.unit,
  imageUrl: m.imageUrl,
  ingredients: m.ingredients,
  usage: m.usage,
  dosage: m.dosage,
  notes: m.notes,
  isPrescription: m.isPrescription,
  minStockLevel: m.minStockLevel,
});

export const medicineService = {
  /** US02, US03: Danh sách thuốc cho khách hàng, có tìm kiếm, lọc, sắp xếp, phân trang. */
  listPublic: (query) => listMedicines(query, { adminView: false }),

  /** US02: Chi tiết thuốc. Thuốc đã ẩn trả 404. */
  async getPublicDetail(id) {
    const medicine = await medicineRepository.findVisibleById(id);
    if (!medicine) throw new AppError(404, 'MEDICINE_NOT_FOUND', 'Không tìm thấy thuốc');
    const stock = await inventoryService.getAvailableStockMap([id]);
    return toMedicineDetail(medicine, stock.get(id) ?? 0);
  },

  async listBrands() {
    const brands = await medicineRepository.findActiveBrands();
    return brands.map(toBrandResponse);
  },

  // ===== ADMIN (US04) =====

  listAdmin: (query) => listMedicines(query, { adminView: true }),

  async getAdminDetail(id) {
    const medicine = await getMedicineOrFail(id);
    const stock = await inventoryService.getAvailableStockMap([id]);
    return toAdminMedicine(medicine, stock.get(id) ?? 0);
  },

  async create(admin, data) {
    await assertCodeAvailable(data.code);
    await assertCategoryAndBrandExist(data);
    const created = await medicineRepository.create({ ...withUnsignedColumns(data), updatedById: admin.accountId });
    return toAdminMedicine(created, 0);
  },

  /** Đổi giá được ghi nhật ký riêng (UPDATE_MEDICINE_PRICE) để dễ truy vết (US17). */
  async update(admin, id, data, { ipAddress } = {}) {
    const before = await getMedicineOrFail(id);
    await assertCodeAvailable(data.code, id);
    await assertCategoryAndBrandExist(data);

    const after = await medicineRepository.update(id, { ...withUnsignedColumns(data), updatedById: admin.accountId });

    const { price: oldPrice, ...beforeRest } = snapshot(before);
    const { price: newPrice, ...afterRest } = snapshot(after);
    const log = { userId: admin.accountId, targetType: 'thuoc', targetId: id, ipAddress };
    await auditService.logChange({
      ...log,
      action: 'UPDATE_MEDICINE_PRICE',
      before: { price: oldPrice },
      after: { price: newPrice },
    });
    await auditService.logChange({ ...log, action: 'UPDATE_MEDICINE', before: beforeRest, after: afterRest });

    const stock = await inventoryService.getAvailableStockMap([id]);
    return toAdminMedicine(after, stock.get(id) ?? 0);
  },

  /** "Ẩn" thuốc thay vì xóa, để giữ lịch sử đơn hàng đã mua thuốc đó. */
  async setVisibility(admin, id, isHidden, { ipAddress } = {}) {
    const before = await getMedicineOrFail(id);
    const after = await medicineRepository.update(id, { isHidden, updatedById: admin.accountId });
    await auditService.logChange({
      userId: admin.accountId,
      action: isHidden ? 'HIDE_MEDICINE' : 'SHOW_MEDICINE',
      targetType: 'thuoc',
      targetId: id,
      before: { isHidden: before.isHidden },
      after: { isHidden: after.isHidden },
      ipAddress,
    });
    const stock = await inventoryService.getAvailableStockMap([id]);
    return toAdminMedicine(after, stock.get(id) ?? 0);
  },

  /** Tải ảnh thuốc; xóa ảnh cũ nếu ảnh cũ là file do hệ thống tải lên. */
  async updateImage(admin, id, file) {
    if (!file) throw new AppError(400, 'IMAGE_REQUIRED', 'Vui lòng chọn ảnh (trường "image")');

    const before = await medicineRepository.findById(id);
    if (!before) {
      await fs.rm(file.path, { force: true }); // thuốc không tồn tại -> bỏ file vừa lưu
      throw new AppError(404, 'MEDICINE_NOT_FOUND', 'Không tìm thấy thuốc');
    }

    const imageUrl = `${MEDICINE_IMAGE_URL_PREFIX}/${file.filename}`;
    const after = await medicineRepository.update(id, { imageUrl, updatedById: admin.accountId });

    if (before.imageUrl?.startsWith(`${MEDICINE_IMAGE_URL_PREFIX}/`)) {
      await fs.rm(path.join(medicineImageDir, path.basename(before.imageUrl)), { force: true });
    }

    const stock = await inventoryService.getAvailableStockMap([id]);
    return toAdminMedicine(after, stock.get(id) ?? 0);
  },
};
