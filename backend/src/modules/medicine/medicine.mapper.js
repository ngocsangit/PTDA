import { toIso } from '../../common/utils/date.js';
import { toNumber } from '../../common/utils/number.js';

/** Dòng trong danh sách (HomePage, MedicineListPage). Không gồm mô tả dài. */
export function toMedicineSummary(medicine, stockQuantity) {
  return {
    id: medicine.id,
    code: medicine.code,
    name: medicine.name,
    activeIngredient: medicine.activeIngredient,
    price: toNumber(medicine.price),
    unit: medicine.unit,
    imageUrl: medicine.imageUrl,
    isPrescription: medicine.isPrescription,
    category: medicine.category,
    brand: medicine.brand,
    stockQuantity,
    inStock: stockQuantity > 0,
  };
}

/** Trang chi tiết thuốc (MedicineDetailPage). */
export function toMedicineDetail(medicine, stockQuantity) {
  return {
    ...toMedicineSummary(medicine, stockQuantity),
    ingredients: medicine.ingredients,
    usage: medicine.usage,
    dosage: medicine.dosage,
    notes: medicine.notes,
  };
}

/** Dạng cho ADMIN: thêm trạng thái ẩn, mức tồn tối thiểu và mốc thời gian. */
export function toAdminMedicine(medicine, stockQuantity) {
  return {
    ...toMedicineDetail(medicine, stockQuantity),
    isHidden: medicine.isHidden,
    minStockLevel: medicine.minStockLevel,
    updatedAt: toIso(medicine.updatedAt),
    createdAt: toIso(medicine.createdAt),
  };
}

export function toBrandResponse(brand) {
  return { id: brand.id, code: brand.code, name: brand.name, country: brand.country };
}
