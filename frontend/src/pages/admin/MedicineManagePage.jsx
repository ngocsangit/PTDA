import { useCallback, useEffect, useMemo, useState } from 'react';
import { Boxes, Eye, EyeOff, ImagePlus, Pencil, Plus, Search, Upload, X } from 'lucide-react';
import { categoryApi } from '../../api/categoryApi';
import { inventoryApi } from '../../api/inventoryApi';
import { medicineApi } from '../../api/medicineApi';
import { BatchNumberInput } from '../../components/BatchNumberInput';
import { Button } from '../../components/Button';
import { CodeSuggestInput } from '../../components/CodeSuggestInput';
import { Input, Select, Textarea } from '../../components/Input';
import { Loading, StatusBadge } from '../../components/Loading';
import { MedicineImage } from '../../components/MedicineImage';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { useToast } from '../../components/Toast';
import { BATCH_STATUS_META, formatCurrency, formatDate } from '../../utils/format';
import {
  buildMedicineCodeSuggestions,
  findDuplicateMedicine,
} from '../../utils/medicineCodeSuggestions';

function getDefaultExpiryDate() {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
}

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function validateMedicineImageFile(file) {
  if (!file) return null;
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Chỉ chấp nhận tệp ảnh JPG, PNG hoặc WEBP';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Dung lượng ảnh tối đa là 2MB';
  }
  return null;
}

const EMPTY_MEDICINE = {
  code: '',
  name: '',
  activeIngredient: '',
  categoryId: '',
  brandId: '',
  price: '',
  unit: 'Hộp',
  imageUrl: '',
  ingredients: '',
  usage: '',
  dosage: '',
  notes: '',
  isPrescription: false,
  minStockLevel: 10,
  isHidden: false,
};

export default function MedicineManagePage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [allMedicines, setAllMedicines] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [isPrescription, setIsPrescription] = useState('');
  const [isHidden, setIsHidden] = useState('');
  const [page, setPage] = useState(1);

  const [modal, setModal] = useState({ open: false, editingId: null, currentStock: 0 });
  const [form, setForm] = useState(EMPTY_MEDICINE);
  const [initialStock, setInitialStock] = useState({
    quantity: '',
    batchNumber: '',
    expiryDate: getDefaultExpiryDate(),
    importPrice: '',
  });
  const [formImageFile, setFormImageFile] = useState(null);
  const [formImagePreview, setFormImagePreview] = useState('');
  const [saving, setSaving] = useState(false);

  const [stockModal, setStockModal] = useState({ open: false, medicine: null });
  const [medicineBatches, setMedicineBatches] = useState([]);
  const [loadingBatches, setLoadingBatches] = useState(false);
  const [batchQtyDrafts, setBatchQtyDrafts] = useState({});
  const [savingBatchId, setSavingBatchId] = useState(null);
  const [newBatchForm, setNewBatchForm] = useState({
    batchNumber: '',
    expiryDate: getDefaultExpiryDate(),
    quantity: '',
    importPrice: '',
    notes: '',
  });
  const [creatingBatch, setCreatingBatch] = useState(false);

  const [imageModal, setImageModal] = useState({ open: false, medicine: null });
  const [imageFile, setImageFile] = useState(null);
  const [imageModalPreview, setImageModalPreview] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    if (!formImageFile) {
      setFormImagePreview('');
      return undefined;
    }
    const url = URL.createObjectURL(formImageFile);
    setFormImagePreview(url);
    const duplicateMedicine = useMemo(
    () => findDuplicateMedicine(form.code, allMedicines, modal.editingId),
    [form.code, allMedicines, modal.editingId],
  );

  const codeSuggestionMeta = useMemo(
    () =>
      buildMedicineCodeSuggestions({
        existingMedicines: allMedicines,
        excludeId: modal.editingId,
        currentInput: form.code,
      }),
    [allMedicines, modal.editingId, form.code],
  );

  return () => URL.revokeObjectURL(url);
  }, [formImageFile]);

  useEffect(() => {
    if (!imageFile) {
      setImageModalPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(imageFile);
    setImageModalPreview(url);
    const duplicateMedicine = useMemo(
    () => findDuplicateMedicine(form.code, allMedicines, modal.editingId),
    [form.code, allMedicines, modal.editingId],
  );

  const codeSuggestionMeta = useMemo(
    () =>
      buildMedicineCodeSuggestions({
        existingMedicines: allMedicines,
        excludeId: modal.editingId,
        currentInput: form.code,
      }),
    [allMedicines, modal.editingId, form.code],
  );

  return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const loadAllMedicineCatalog = useCallback(async () => {
    try {
      const collected = [];
      let curPage = 1;
      let totalPages = 1;
      do {
        const res = await medicineApi.listAdmin({ page: curPage, limit: 100 });
        const pageItems = res?.items || [];
        collected.push(...pageItems.map((m) => ({ id: m.id, code: m.code, name: m.name })));
        totalPages = res?.pagination?.totalPages || 1;
        curPage += 1;
      } while (curPage <= totalPages && curPage <= 20);
      setAllMedicines(collected);
    } catch {
      // Giữ danh sách cache hiện có nếu tạm thời lỗi
    }
  }, []);

  useEffect(() => {
    Promise.all([categoryApi.listAdmin(), medicineApi.listBrands(), loadAllMedicineCatalog()])
      .then(([cats, brs]) => {
        setCategories(Array.isArray(cats) ? cats : []);
        setBrands(Array.isArray(brs) ? brs : []);
      })
      .catch(() => {});
  }, [loadAllMedicineCatalog]);

  const loadMedicines = useCallback(async () => {
    setLoading(true);
    try {
      const data = await medicineApi.listAdmin({
        page,
        limit: 12,
        ...(keyword.trim() ? { keyword: keyword.trim() } : {}),
        ...(categoryId ? { categoryId } : {}),
        ...(brandId ? { brandId } : {}),
        ...(isPrescription ? { isPrescription } : {}),
        ...(isHidden ? { isHidden } : {}),
      });
      setItems(data?.items || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      toast.error(err.message || 'Không tải được danh sách thuốc');
    } finally {
      setLoading(false);
    }
  }, [page, keyword, categoryId, brandId, isPrescription, isHidden, toast]);

  useEffect(() => {
    loadMedicines();
  }, [loadMedicines]);

  const openCreate = () => {
    setForm({
      ...EMPTY_MEDICINE,
      categoryId: categories[0]?.id ? String(categories[0].id) : '',
      brandId: brands[0]?.id ? String(brands[0].id) : '',
    });
    setInitialStock({
      quantity: '',
      batchNumber: '',
      expiryDate: getDefaultExpiryDate(),
      importPrice: '',
    });
    setFormImageFile(null);
    setModal({ open: true, editingId: null, currentStock: 0 });
  };

  const openEdit = async (medSummary) => {
    try {
      const detail = await medicineApi.getAdminDetail(medSummary.id);
      setForm({
        code: detail.code,
        name: detail.name,
        activeIngredient: detail.activeIngredient,
        categoryId: String(detail.category?.id || ''),
        brandId: String(detail.brand?.id || ''),
        price: String(detail.price),
        unit: detail.unit,
        imageUrl: detail.imageUrl || '',
        ingredients: detail.ingredients || '',
        usage: detail.usage || '',
        dosage: detail.dosage || '',
        notes: detail.notes || '',
        isPrescription: Boolean(detail.isPrescription),
        minStockLevel: detail.minStockLevel ?? 10,
        isHidden: Boolean(detail.isHidden),
      });
      setFormImageFile(null);
      setModal({
        open: true,
        editingId: detail.id,
        currentStock: detail.stockQuantity ?? medSummary.stockQuantity ?? 0,
      });
    } catch (err) {
      toast.error(err.message || 'Không lấy được chi tiết thuốc');
    }
  };

  const loadMedicineBatches = useCallback(
    async (medicineId) => {
      setLoadingBatches(true);
      try {
        const data = await inventoryApi.listBatches({ medicineId, limit: 50 });
        const list = data?.items || [];
        setMedicineBatches(list);
        const drafts = {};
        for (const b of list) {
          drafts[b.id] = String(b.remainingQty);
        }
        setBatchQtyDrafts(drafts);
      } catch (err) {
        toast.error(err.message || 'Không tải được danh sách lô thuốc');
      } finally {
        setLoadingBatches(false);
      }
    },
    [toast],
  );

  const openStockModal = async (med) => {
    setStockModal({ open: true, medicine: med });
    setNewBatchForm({
      batchNumber: '',
      expiryDate: getDefaultExpiryDate(),
      quantity: '',
      importPrice: '',
      notes: '',
    });
    await loadMedicineBatches(med.id);
  };

  const handleSaveBatchQty = async (batch) => {
    const qty = Number(batchQtyDrafts[batch.id]);
    if (!Number.isInteger(qty) || qty < 0 || qty > 1_000_000) {
      toast.error('Số lượng tồn phải là số nguyên từ 0 đến 1.000.000');
      return;
    }
    setSavingBatchId(batch.id);
    try {
      await inventoryApi.updateBatchStock(batch.id, { remainingQty: qty });
      toast.success(`Đã cập nhật tồn lô ${batch.batchNumber} thành ${qty}`);
      await Promise.all([loadMedicineBatches(stockModal.medicine.id), loadMedicines()]);
    } catch (err) {
      toast.error(err.message || 'Cập nhật tồn lô thất bại');
    } finally {
      setSavingBatchId(null);
    }
  };

  const handleCreateBatchInModal = async (e) => {
    e.preventDefault();
    if (!stockModal.medicine) return;
    const qty = Number(newBatchForm.quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      toast.error('Số lượng nhập phải là số nguyên lớn hơn 0');
      return;
    }
    setCreatingBatch(true);
    try {
      await inventoryApi.createBatch({
        medicineId: stockModal.medicine.id,
        batchNumber: newBatchForm.batchNumber.trim(),
        expiryDate: newBatchForm.expiryDate,
        quantity: qty,
        ...(newBatchForm.importPrice !== '' ? { importPrice: Number(newBatchForm.importPrice) } : {}),
        ...(newBatchForm.notes.trim() ? { notes: newBatchForm.notes.trim() } : {}),
      });
      toast.success('Đã nhập lô mới cho thuốc');
      setNewBatchForm({
        batchNumber: '',
        expiryDate: getDefaultExpiryDate(),
        quantity: '',
        importPrice: '',
        notes: '',
      });
      await Promise.all([loadMedicineBatches(stockModal.medicine.id), loadMedicines()]);
    } catch (err) {
      toast.error(err.message || 'Nhập lô mới thất bại');
    } finally {
      setCreatingBatch(false);
    }
  };

  const handleSelectImageFile = (file, onValid) => {
    if (!file) {
      onValid(null);
      return;
    }
    const errorMsg = validateMedicineImageFile(file);
    if (errorMsg) {
      toast.error(errorMsg);
      return;
    }
    onValid(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const normalizedCode = form.code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{2,50}$/.test(normalizedCode)) {
      toast.error('Mã thuốc phải gồm 2–50 ký tự chữ không dấu, số, gạch ngang hoặc gạch dưới');
      return;
    }
    const dupMed = findDuplicateMedicine(normalizedCode, allMedicines, modal.editingId);
    if (dupMed) {
      toast.error(`Mã thuốc ${dupMed.code} đã tồn tại (${dupMed.name}). Hãy chọn mã khác.`);
      return;
    }

    const wantsInitialBatch = !modal.editingId && initialStock.quantity !== '';
    let initialBatchPayload = null;
    if (wantsInitialBatch) {
      const initQty = Number(initialStock.quantity);
      if (!Number.isInteger(initQty) || initQty < 1 || initQty > 1_000_000) {
        toast.error('Số lượng tồn ban đầu phải là số nguyên từ 1 đến 1.000.000');
        return;
      }
      const todayStr = new Date().toISOString().slice(0, 10);
      if (!initialStock.expiryDate || initialStock.expiryDate <= todayStr) {
        toast.error('Hạn sử dụng lô ban đầu phải sau ngày hôm nay');
        return;
      }
      initialBatchPayload = {
        batchNumber:
          initialStock.batchNumber.trim() ||
          `LOT-${form.code.trim().toUpperCase() || 'NEW'}-01`,
        expiryDate: initialStock.expiryDate,
        quantity: initQty,
        ...(initialStock.importPrice !== '' ? { importPrice: Number(initialStock.importPrice) } : {}),
      };
    }

    setSaving(true);
    const payload = {
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      activeIngredient: form.activeIngredient.trim(),
      categoryId: Number(form.categoryId),
      brandId: Number(form.brandId),
      price: Number(form.price),
      unit: form.unit.trim(),
      imageUrl: form.imageUrl.trim() || null,
      ingredients: form.ingredients.trim(),
      usage: form.usage.trim(),
      dosage: form.dosage.trim(),
      notes: form.notes.trim() || null,
      isPrescription: Boolean(form.isPrescription),
      minStockLevel: form.minStockLevel === '' ? 10 : Number(form.minStockLevel),
    };
    let savedMedicineId = modal.editingId;
    let createdFreshMedicine = false;
    try {
      if (modal.editingId) {
        const updated = await medicineApi.update(modal.editingId, payload);
        savedMedicineId = updated?.id || modal.editingId;
      } else {
        const created = await medicineApi.create({ ...payload, isHidden: Boolean(form.isHidden) });
        savedMedicineId = created?.id;
        createdFreshMedicine = true;
      }

      if (formImageFile && savedMedicineId) {
        try {
          await medicineApi.uploadImage(savedMedicineId, formImageFile);
        } catch (imgErr) {
          toast.error(
            `Đã lưu thông tin thuốc nhưng tải ảnh lên thất bại: ${imgErr.message || 'Lỗi máy chủ'}. Bạn có thể thử tải lại.`,
          );
          if (createdFreshMedicine) {
            setModal({ open: true, editingId: savedMedicineId, currentStock: 0 });
          }
          await loadMedicines();
          return;
        }
      }

      if (initialBatchPayload && savedMedicineId) {
        try {
          await inventoryApi.createBatch({ medicineId: savedMedicineId, ...initialBatchPayload });
        } catch (batchErr) {
          toast.error(
            `Đã tạo thuốc nhưng nhập lô tồn ban đầu thất bại: ${batchErr.message || 'Lỗi máy chủ'}`,
          );
          if (createdFreshMedicine) {
            setModal({ open: true, editingId: savedMedicineId, currentStock: 0 });
          }
          await loadMedicines();
          return;
        }
      }

      toast.success(modal.editingId ? 'Đã cập nhật thông tin thuốc' : 'Đã thêm thuốc mới');
      setFormImageFile(null);
      setModal({ open: false, editingId: null, currentStock: 0 });
      await Promise.all([loadMedicines(), loadAllMedicineCatalog()]);
    } catch (err) {
      toast.error(err.message || 'Không lưu được thông tin thuốc');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (med) => {
    try {
      await medicineApi.setVisibility(med.id, !med.isHidden);
      toast.success(med.isHidden ? `Đã hiện thuốc "${med.name}"` : `Đã ẩn thuốc "${med.name}"`);
      await loadMedicines();
    } catch (err) {
      toast.error(err.message || 'Không đổi được trạng thái');
    }
  };

  const handleUploadImage = async (e) => {
    e.preventDefault();
    if (!imageFile || !imageModal.medicine) return;
    setUploadingImage(true);
    try {
      await medicineApi.uploadImage(imageModal.medicine.id, imageFile);
      toast.success('Đã cập nhật ảnh thuốc');
      setImageModal({ open: false, medicine: null });
      setImageFile(null);
      await loadMedicines();
    } catch (err) {
      toast.error(err.message || 'Tải ảnh thất bại');
    } finally {
      setUploadingImage(false);
    }
  };

  const duplicateMedicine = useMemo(
    () => findDuplicateMedicine(form.code, allMedicines, modal.editingId),
    [form.code, allMedicines, modal.editingId],
  );

  const codeSuggestionMeta = useMemo(
    () =>
      buildMedicineCodeSuggestions({
        existingMedicines: allMedicines,
        excludeId: modal.editingId,
        currentInput: form.code,
      }),
    [allMedicines, modal.editingId, form.code],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#0f172a]">
            Quản lý danh sách thuốc
          </h1>
          <p className="mt-1 text-[13px] text-[#64748b]">
            Quản lý thông tin thuốc, giá bán, ảnh minh họa và trạng thái hiển thị
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Thêm thuốc mới
        </Button>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-900/8 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <Input
          label="Tìm kiếm"
          leftIcon={<Search className="h-4 w-4" />}
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
          placeholder="Tên thuốc, hoạt chất, mã..."
        />
        <Select
          label="Nhóm thuốc"
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả nhóm thuốc</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select
          label="Thương hiệu"
          value={brandId}
          onChange={(e) => {
            setBrandId(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả thương hiệu</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>
        <Select
          label="Loại thuốc"
          value={isPrescription}
          onChange={(e) => {
            setIsPrescription(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả</option>
          <option value="false">Không kê đơn</option>
          <option value="true">Kê đơn</option>
        </Select>
        <Select
          label="Hiển thị"
          value={isHidden}
          onChange={(e) => {
            setIsHidden(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả</option>
          <option value="false">Đang bán</option>
          <option value="true">Đã ẩn</option>
        </Select>
      </div>

      {loading ? (
        <Loading label="Đang tải danh sách thuốc..." />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-slate-900/8 bg-white">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-slate-900/8 bg-[#f8fafc] text-[#64748b]">
                <tr>
                  <th className="px-4 py-3 font-medium">Thuốc</th>
                  <th className="px-4 py-3 font-medium">Nhóm / Hãng</th>
                  <th className="px-4 py-3 text-right font-medium">Giá bán</th>
                  <th className="px-4 py-3 text-right font-medium">Tồn bán</th>
                  <th className="px-4 py-3 font-medium">Phân loại</th>
                  <th className="px-4 py-3 font-medium">Trạng thái</th>
                  <th className="px-4 py-3 text-right font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/6">
                {items.map((med) => (
                  <tr key={med.id} className="hover:bg-[#f8fafc]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-12 shrink-0 overflow-hidden rounded-md border border-slate-900/8">
                          <MedicineImage
                            imageUrl={med.imageUrl}
                            code={med.code}
                            name={med.name}
                            unit={med.unit}
                            categoryCode={med.category?.code}
                            isPrescription={med.isPrescription}
                            className="h-full w-full"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#0f172a]">{med.name}</p>
                          <p className="text-[12px] text-[#64748b]">
                            <span className="font-mono-code mr-1.5">{med.code}</span>·{' '}
                            {med.activeIngredient}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#475569]">
                      <p>{med.category?.name}</p>
                      <p className="text-[12px] text-[#64748b]">{med.brand?.name}</p>
                    </td>
                    <td className="tabular-nums px-4 py-3 text-right font-medium text-[#0f172a]">
                      {formatCurrency(med.price)}
                      <span className="block text-[11px] font-normal text-[#64748b]">/{med.unit}</span>
                    </td>
                    <td className="tabular-nums px-4 py-3 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => openStockModal(med)}
                        className="ui-transition inline-flex items-center gap-1.5 rounded-md border border-slate-900/10 bg-[#f8fafc] px-2.5 py-1 text-[13px] font-medium hover:border-[#0052cc]/35 hover:bg-[#e8f1ff]"
                        title="Nhấn để chỉnh số lượng tồn theo lô hoặc nhập lô mới"
                      >
                        <span className={med.stockQuantity <= 0 ? 'text-[#dc2626]' : 'text-[#0f172a]'}>
                          {med.stockQuantity}
                        </span>
                        <Boxes className="h-3.5 w-3.5 text-[#0052cc]" />
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      {med.isPrescription ? (
                        <StatusBadge label="Kê đơn" tone="danger" />
                      ) : (
                        <StatusBadge label="Không kê đơn" tone="blue" />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={med.isHidden ? 'Đã ẩn' : 'Hiển thị'}
                        tone={med.isHidden ? 'neutral' : 'success'}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          variant="subtle"
                          size="sm"
                          onClick={() => openStockModal(med)}
                          title="Chỉnh sửa số lượng tồn kho / Nhập lô"
                        >
                          <Boxes className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setImageFile(null);
                            setImageModal({ open: true, medicine: med });
                          }}
                          title="Tải ảnh thuốc"
                        >
                          <ImagePlus className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => openEdit(med)} title="Sửa thông tin">
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleVisibility(med)}
                          title={med.isHidden ? 'Hiện thuốc' : 'Ẩn thuốc'}
                        >
                          {med.isHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      {/* Modal thêm/sửa thuốc */}
      <Modal
        open={modal.open}
        onClose={() => {
          setFormImageFile(null);
          setModal({ open: false, editingId: null, currentStock: 0 });
        }}
        title={modal.editingId ? 'Chỉnh sửa thông tin thuốc' : 'Thêm thuốc mới'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid items-start gap-3 sm:grid-cols-12">
            <div className="sm:col-span-5">
              <CodeSuggestInput
                id="medicine-code-input"
                label="Mã thuốc"
                required
                value={form.code}
                onChange={(val) => setForm((f) => ({ ...f, code: val }))}
                maxLength={50}
                placeholder={codeSuggestionMeta.suggestions[0]?.value || 'TH051'}
                suggestions={codeSuggestionMeta.suggestions}
                duplicateMessage={
                  duplicateMedicine
                    ? `Mã thuốc ${duplicateMedicine.code} đã có (${duplicateMedicine.name}). Hãy dùng mã khác.`
                    : ''
                }
                helperText={
                  codeSuggestionMeta.highestThCode
                    ? `Mã cao nhất hiện tại: ${codeSuggestionMeta.highestThCode}`
                    : ''
                }
              />
            </div>
            <Input
              label="Tên thuốc"
              required
              className="sm:col-span-7"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Hoạt chất"
              required
              value={form.activeIngredient}
              onChange={(e) => setForm((f) => ({ ...f, activeIngredient: e.target.value }))}
            />
            <Select
              label="Nhóm thuốc"
              required
              value={form.categoryId}
              onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select
              label="Thương hiệu"
              required
              value={form.brandId}
              onChange={(e) => setForm((f) => ({ ...f, brandId: e.target.value }))}
            >
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Giá bán (VNĐ)"
              type="number"
              required
              min="0"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
            />
            <Input
              label="Đơn vị tính"
              required
              value={form.unit}
              onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
            />
            <Input
              label="Tồn tối thiểu"
              type="number"
              min="0"
              value={form.minStockLevel}
              onChange={(e) => setForm((f) => ({ ...f, minStockLevel: e.target.value }))}
            />
          </div>

          <div className="space-y-2.5 rounded-xl border border-slate-900/10 bg-[#f8fafc] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#0f172a]">
                Ảnh minh họa sản phẩm (tùy chọn)
              </span>
              {(formImageFile || form.imageUrl) && (
                <button
                  type="button"
                  onClick={() => {
                    setFormImageFile(null);
                    setForm((f) => ({ ...f, imageUrl: '' }));
                  }}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[#dc2626] hover:underline"
                >
                  <X className="h-3.5 w-3.5" />
                  Bỏ ảnh
                </button>
              )}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-900/10 bg-white">
                {formImagePreview ? (
                  <img
                    src={formImagePreview}
                    alt="Xem trước ảnh thuốc"
                    className="h-full w-full object-contain p-1"
                  />
                ) : form.imageUrl.trim() ? (
                  <MedicineImage
                    imageUrl={form.imageUrl.trim()}
                    code={form.code}
                    name={form.name}
                    unit={form.unit}
                    isPrescription={form.isPrescription}
                    className="h-full w-full"
                  />
                ) : (
                  <ImagePlus className="h-6 w-6 text-[#94a3b8]" strokeWidth={1.5} />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="ui-transition inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[#0052cc]/25 bg-[#e8f1ff] px-3.5 text-[13px] font-medium text-[#0047b3] hover:bg-[#dbeafe]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{formImageFile ? 'Đổi ảnh khác' : 'Tải ảnh từ máy lên'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        e.target.value = '';
                        handleSelectImageFile(file, setFormImageFile);
                      }}
                    />
                  </label>
                  {formImageFile && (
                    <span className="truncate text-[12px] font-medium text-[#0e8a4d]">
                      {formImageFile.name} ({Math.max(1, Math.round(formImageFile.size / 1024))} KB)
                    </span>
                  )}
                </div>
                <p className="text-[12px] text-[#64748b]">
                  Định dạng JPG, PNG hoặc WEBP, tối đa 2MB. {formImageFile ? 'Ảnh sẽ được tải lên tự động khi nhấn Lưu thông tin.' : ''}
                </p>
              </div>
            </div>

            <Input
              label="Hoặc nhập link ảnh trực tiếp (tùy chọn)"
              value={form.imageUrl}
              disabled={Boolean(formImageFile)}
              onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
              placeholder="/uploads/medicines/... hoặc https://..."
            />
          </div>

            {modal.editingId ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#0052cc]/20 bg-[#f2f7ff] p-3.5">
                <div>
                  <p className="text-[13px] font-semibold text-[#003a8c]">
                    Số lượng tồn bán hiện có:{' '}
                    <span className="tabular-nums">{modal.currentStock} {form.unit || 'đơn vị'}</span>
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#475569]">
                    Tồn bán được tính tự động từ tổng các lô còn hạn sử dụng (FEFO).
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const targetMed = {
                      id: modal.editingId,
                      code: form.code,
                      name: form.name,
                      unit: form.unit,
                      stockQuantity: modal.currentStock,
                      minStockLevel: Number(form.minStockLevel || 0),
                    };
                    setModal({ open: false, editingId: null, currentStock: 0 });
                    openStockModal(targetMed);
                  }}
                >
                  <Boxes className="h-3.5 w-3.5" />
                  Chỉnh sửa số lượng / Nhập lô
                </Button>
              </div>
            ) : (
              <div className="space-y-3 rounded-xl border border-slate-900/10 bg-[#f8fafc] p-3.5">
                <div>
                  <p className="text-[13px] font-semibold text-[#0f172a]">
                    Số lượng tồn kho ban đầu (tùy chọn — tạo lô FEFO đầu tiên)
                  </p>
                  <p className="text-[12px] text-[#64748b]">
                    Để trống nếu muốn nhập lô sau tại trang Kho & Lô FEFO.
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Số lượng nhập"
                    type="number"
                    min="1"
                    value={initialStock.quantity}
                    onChange={(e) => setInitialStock((s) => ({ ...s, quantity: e.target.value }))}
                    placeholder="VD: 100"
                  />
                  <BatchNumberInput
                    id="initial-medicine-batch-number"
                    label="Số lô"
                    value={initialStock.batchNumber}
                    onChange={(val) => setInitialStock((s) => ({ ...s, batchNumber: val }))}
                    medicineCode={form.code}
                    expiryDate={initialStock.expiryDate}
                  />
                  <Input
                    label="Hạn sử dụng"
                    type="date"
                    value={initialStock.expiryDate}
                    onChange={(e) => setInitialStock((s) => ({ ...s, expiryDate: e.target.value }))}
                  />
                  <Input
                    label="Giá nhập (VNĐ)"
                    type="number"
                    min="0"
                    value={initialStock.importPrice}
                    onChange={(e) => setInitialStock((s) => ({ ...s, importPrice: e.target.value }))}
                    placeholder="Tùy chọn"
                  />
                </div>
              </div>
            )}

            <Textarea
            label="Thành phần"
            required
            rows={2}
            value={form.ingredients}
            onChange={(e) => setForm((f) => ({ ...f, ingredients: e.target.value }))}
          />
          <Textarea
            label="Công dụng"
            required
            rows={2}
            value={form.usage}
            onChange={(e) => setForm((f) => ({ ...f, usage: e.target.value }))}
          />
          <Textarea
            label="Liều dùng"
            required
            rows={2}
            value={form.dosage}
            onChange={(e) => setForm((f) => ({ ...f, dosage: e.target.value }))}
          />
          <Textarea
            label="Lưu ý"
            rows={2}
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          />

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="flex items-center gap-2 text-[13px] text-[#0f172a]">
              <input
                type="checkbox"
                checked={form.isPrescription}
                onChange={(e) => setForm((f) => ({ ...f, isPrescription: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-[#0052cc]"
              />
              <span>Thuốc kê đơn (cần ảnh đơn thuốc khi đặt hàng)</span>
            </label>
            {!modal.editingId && (
              <label className="flex items-center gap-2 text-[13px] text-[#0f172a]">
                <input
                  type="checkbox"
                  checked={form.isHidden}
                  onChange={(e) => setForm((f) => ({ ...f, isHidden: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-[#0052cc]"
                />
                <span>Ẩn khỏi trang khách hàng</span>
              </label>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              onClick={() => setModal({ open: false, editingId: null, currentStock: 0 })}
            >
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              Lưu thông tin
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal quản lý số lượng tồn theo lô FEFO */}
      <Modal
        open={stockModal.open}
        onClose={() => setStockModal({ open: false, medicine: null })}
        title={`Tồn kho theo lô · ${stockModal.medicine?.name || ''}`}
        subtitle={`Mã ${stockModal.medicine?.code || ''} · Tổng bán khả dụng hiện tại được tổng hợp từ các lô còn hạn`}
        size="lg"
      >
        {stockModal.medicine && (
          <div className="space-y-5">
            <div className="rounded-xl border border-[#0052cc]/15 bg-[#f2f7ff] p-3.5 text-[13px] text-[#003a8c]">
              Tổng tồn bán khả dụng:{' '}
              <strong className="tabular-nums text-[15px]">
                {items.find((x) => x.id === stockModal.medicine.id)?.stockQuantity ??
                  stockModal.medicine.stockQuantity ??
                  0}{' '}
                {stockModal.medicine.unit || 'đơn vị'}
              </strong>
            </div>

            <div>
              <h3 className="mb-2 text-[14px] font-semibold text-[#0f172a]">
                Các lô hiện có ({medicineBatches.length})
              </h3>
              {loadingBatches ? (
                <Loading label="Đang tải các lô thuốc..." />
              ) : medicineBatches.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-900/15 p-4 text-center text-[13px] text-[#64748b]">
                  Thuốc này chưa có lô hàng nào trong kho. Hãy nhập lô đầu tiên bên dưới.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-900/10">
                  <table className="w-full text-left text-[13px]">
                    <thead className="border-b border-slate-900/8 bg-[#f8fafc] text-[#64748b]">
                      <tr>
                        <th className="px-3.5 py-2.5 font-medium">Số lô</th>
                        <th className="px-3.5 py-2.5 font-medium">Hạn dùng</th>
                        <th className="px-3.5 py-2.5 font-medium">Trạng thái</th>
                        <th className="px-3.5 py-2.5 text-right font-medium">Đã nhập</th>
                        <th className="px-3.5 py-2.5 text-right font-medium">Tồn còn lại</th>
                        <th className="px-3.5 py-2.5 text-right font-medium">Lưu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900/6">
                      {medicineBatches.map((b) => {
                        const meta = BATCH_STATUS_META[b.expiryStatus] || BATCH_STATUS_META.VALID;
                        const duplicateMedicine = useMemo(
    () => findDuplicateMedicine(form.code, allMedicines, modal.editingId),
    [form.code, allMedicines, modal.editingId],
  );

  const codeSuggestionMeta = useMemo(
    () =>
      buildMedicineCodeSuggestions({
        existingMedicines: allMedicines,
        excludeId: modal.editingId,
        currentInput: form.code,
      }),
    [allMedicines, modal.editingId, form.code],
  );

  return (
                          <tr key={b.id}>
                            <td className="font-mono-code px-3.5 py-2.5 font-medium text-[#0f172a]">
                              {b.batchNumber}
                            </td>
                            <td className="tabular-nums px-3.5 py-2.5 text-[#475569]">
                              {formatDate(b.expiryDate)}
                            </td>
                            <td className="px-3.5 py-2.5">
                              <StatusBadge label={meta.label} tone={meta.tone} />
                            </td>
                            <td className="tabular-nums px-3.5 py-2.5 text-right text-[#64748b]">
                              {b.importedQty}
                            </td>
                            <td className="px-3.5 py-2.5 text-right">
                              <input
                                type="number"
                                min="0"
                                max="1000000"
                                value={batchQtyDrafts[b.id] ?? ''}
                                onChange={(e) =>
                                  setBatchQtyDrafts((prev) => ({ ...prev, [b.id]: e.target.value }))
                                }
                                className="tabular-nums h-8 w-24 rounded-md border border-slate-900/18 bg-white px-2.5 text-right text-[13px] focus:border-[#0052cc] focus:outline-none"
                              />
                            </td>
                            <td className="px-3.5 py-2.5 text-right">
                              <Button
                                size="sm"
                                variant="subtle"
                                loading={savingBatchId === b.id}
                                onClick={() => handleSaveBatchQty(b)}
                              >
                                Lưu
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <form
              onSubmit={handleCreateBatchInModal}
              className="space-y-3 rounded-xl border border-slate-900/10 bg-[#f8fafc] p-4"
            >
              <h3 className="text-[14px] font-semibold text-[#0f172a]">Nhập thêm lô mới</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <BatchNumberInput
                    id="stock-modal-batch-number"
                    label="Số lô"
                    required
                    value={newBatchForm.batchNumber}
                    onChange={(val) =>
                      setNewBatchForm((f) => ({ ...f, batchNumber: val }))
                    }
                    medicineCode={stockModal.medicine?.code}
                    expiryDate={newBatchForm.expiryDate}
                    existingBatches={medicineBatches}
                  />
                </div>
                <Input
                  label="Hạn sử dụng"
                  type="date"
                  required
                  value={newBatchForm.expiryDate}
                  onChange={(e) =>
                    setNewBatchForm((f) => ({ ...f, expiryDate: e.target.value }))
                  }
                />
                <Input
                  label="Số lượng nhập"
                  type="number"
                  min="1"
                  required
                  value={newBatchForm.quantity}
                  onChange={(e) =>
                    setNewBatchForm((f) => ({ ...f, quantity: e.target.value }))
                  }
                />
                <Input
                  label="Giá nhập (VNĐ)"
                  type="number"
                  min="0"
                  value={newBatchForm.importPrice}
                  onChange={(e) =>
                    setNewBatchForm((f) => ({ ...f, importPrice: e.target.value }))
                  }
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setStockModal({ open: false, medicine: null })}
                >
                  Đóng
                </Button>
                <Button type="submit" loading={creatingBatch}>
                  <Plus className="h-3.5 w-3.5" />
                  Nhập lô mới
                </Button>
              </div>
            </form>
          </div>
        )}
      </Modal>

      {/* Modal tải ảnh thuốc */}
      <Modal
        open={imageModal.open}
        onClose={() => {
          setImageFile(null);
          setImageModal({ open: false, medicine: null });
        }}
        title={`Cập nhật ảnh: ${imageModal.medicine?.name || ''}`}
        size="sm"
      >
        <form onSubmit={handleUploadImage} className="space-y-4">
          {imageModalPreview && (
            <div className="flex h-36 w-full items-center justify-center overflow-hidden rounded-xl border border-slate-900/10 bg-[#f8fafc]">
              <img
                src={imageModalPreview}
                alt="Xem trước ảnh tải lên"
                className="h-full w-full object-contain p-2"
              />
            </div>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0] || null;
              if (file) {
                const errMsg = validateMedicineImageFile(file);
                if (errMsg) {
                  toast.error(errMsg);
                  e.target.value = '';
                  return;
                }
              }
              setImageFile(file);
            }}
            className="block w-full text-[13px] text-[#475569] file:mr-3 file:rounded-lg file:border-0 file:bg-[#e8f1ff] file:px-3 file:py-2 file:text-[13px] file:font-medium file:text-[#0047b3]"
          />
          <p className="text-[12px] text-[#64748b]">Định dạng JPG, PNG hoặc WEBP, tối đa 2MB.</p>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setImageFile(null);
                setImageModal({ open: false, medicine: null });
              }}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={!imageFile} loading={uploadingImage}>
              Tải ảnh lên
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
