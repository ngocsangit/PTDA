import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Plus, Search } from 'lucide-react';
import { inventoryApi } from '../../api/inventoryApi';
import { medicineApi } from '../../api/medicineApi';
import { BatchNumberInput } from '../../components/BatchNumberInput';
import { Button } from '../../components/Button';
import { Input, Select, Textarea } from '../../components/Input';
import { Loading, StatusBadge } from '../../components/Loading';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { useToast } from '../../components/Toast';
import { BATCH_STATUS_META, formatCurrency, formatDate } from '../../utils/format';

const EMPTY_BATCH = {
  medicineId: '',
  batchNumber: '',
  expiryDate: '',
  quantity: '',
  importPrice: '',
  notes: '',
};

export default function InventoryPage() {
  const toast = useToast();
  const [tab, setTab] = useState('batches');

  const [batches, setBatches] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loadingBatches, setLoadingBatches] = useState(true);

  const [alerts, setAlerts] = useState(null);
  const [daysWarning, setDaysWarning] = useState(90);
  const [loadingAlerts, setLoadingAlerts] = useState(false);

  const [medicines, setMedicines] = useState([]);
  const [importOpen, setImportOpen] = useState(false);
  const [batchForm, setBatchForm] = useState(EMPTY_BATCH);
  const [selectedMedBatches, setSelectedMedBatches] = useState([]);
  const [savingBatch, setSavingBatch] = useState(false);

  const [editingBatchId, setEditingBatchId] = useState(null);
  const [editingQty, setEditingQty] = useState('');
  const [savingBatchEdit, setSavingBatchEdit] = useState(false);

  useEffect(() => {
    medicineApi
      .listAdmin({ limit: 100, sort: 'name_asc' })
      .then((res) => setMedicines(res?.items || []))
      .catch(() => {});
  }, []);

  const loadBatches = useCallback(async () => {
    setLoadingBatches(true);
    try {
      const data = await inventoryApi.listBatches({
        page,
        limit: 12,
        ...(keyword.trim() ? { keyword: keyword.trim() } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      setBatches(data?.items || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      toast.error(err.message || 'Không tải được danh sách lô thuốc');
    } finally {
      setLoadingBatches(false);
    }
  }, [page, keyword, statusFilter, toast]);

  const loadAlerts = useCallback(async () => {
    setLoadingAlerts(true);
    try {
      const data = await inventoryApi.getAlerts({ days: daysWarning });
      setAlerts(data);
    } catch (err) {
      toast.error(err.message || 'Không tải được cảnh báo kho');
    } finally {
      setLoadingAlerts(false);
    }
  }, [daysWarning, toast]);

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  useEffect(() => {
    if (!importOpen || !batchForm.medicineId) {
      setSelectedMedBatches([]);
      return undefined;
    }
    let active = true;
    inventoryApi
      .listBatches({ medicineId: Number(batchForm.medicineId), limit: 50 })
      .then((res) => {
        if (active) setSelectedMedBatches(res?.items || []);
      })
      .catch(() => {
        if (active) setSelectedMedBatches([]);
      });
    return () => {
      active = false;
    };
  }, [importOpen, batchForm.medicineId]);

  const handleCreateBatch = async (e) => {
    e.preventDefault();
    setSavingBatch(true);
    try {
      await inventoryApi.createBatch({
        medicineId: Number(batchForm.medicineId),
        batchNumber: batchForm.batchNumber.trim(),
        expiryDate: batchForm.expiryDate,
        quantity: Number(batchForm.quantity),
        ...(batchForm.importPrice !== '' ? { importPrice: Number(batchForm.importPrice) } : {}),
        ...(batchForm.notes.trim() ? { notes: batchForm.notes.trim() } : {}),
      });
      toast.success('Đã nhập lô thuốc vào kho');
      setImportOpen(false);
      setBatchForm(EMPTY_BATCH);
      await Promise.all([loadBatches(), loadAlerts()]);
    } catch (err) {
      toast.error(err.message || 'Nhập kho thất bại');
    } finally {
      setSavingBatch(false);
    }
  };

  const handleSaveBatchQty = async (batch) => {
    const qty = Number(editingQty);
    if (!Number.isInteger(qty) || qty < 0 || qty > 1_000_000) {
      toast.error('Số lượng tồn phải là số nguyên từ 0 đến 1.000.000');
      return;
    }
    setSavingBatchEdit(true);
    try {
      await inventoryApi.updateBatchStock(batch.id, { remainingQty: qty });
      toast.success(`Đã cập nhật tồn lô ${batch.batchNumber} thành ${qty}`);
      setEditingBatchId(null);
      await Promise.all([loadBatches(), loadAlerts()]);
    } catch (err) {
      toast.error(err.message || 'Cập nhật tồn kho thất bại');
    } finally {
      setSavingBatchEdit(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#0f172a]">
            Quản lý kho & Lô thuốc FEFO
          </h1>
          <p className="mt-1 text-[13px] text-[#64748b]">
            Xuất bán tự động ưu tiên lô còn hạn dùng gần nhất (FEFO), cảnh báo hết hạn và tồn thấp
          </p>
        </div>
        <Button
          onClick={() => {
            const nextYear = new Date();
            nextYear.setFullYear(nextYear.getFullYear() + 1);
            setBatchForm({
              ...EMPTY_BATCH,
              medicineId: medicines[0]?.id ? String(medicines[0].id) : '',
              expiryDate: nextYear.toISOString().slice(0, 10),
            });
            setImportOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Nhập kho lô mới
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-900/8 pb-3">
        <button
          type="button"
          onClick={() => setTab('batches')}
          className={`ui-transition h-9 rounded-lg px-4 text-[13px] font-medium ${
            tab === 'batches'
              ? 'bg-[#0052cc] text-white'
              : 'border border-slate-900/10 bg-white text-[#475569] hover:bg-[#eef2f7]'
          }`}
        >
          Danh sách lô thuốc
        </button>
        <button
          type="button"
          onClick={() => setTab('alerts')}
          className={`ui-transition inline-flex h-9 items-center gap-2 rounded-lg px-4 text-[13px] font-medium ${
            tab === 'alerts'
              ? 'bg-[#0052cc] text-white'
              : 'border border-slate-900/10 bg-white text-[#475569] hover:bg-[#eef2f7]'
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          <span>
            Cảnh báo kho (
            {(alerts?.expired?.length || 0) +
              (alerts?.expiringSoon?.length || 0) +
              (alerts?.lowStock?.length || 0)}
            )
          </span>
        </button>
      </div>

      {tab === 'batches' ? (
        <>
          <div className="grid gap-3 rounded-xl border border-slate-900/8 bg-white p-4 sm:grid-cols-2">
            <Input
              label="Tìm thuốc hoặc mã"
              leftIcon={<Search className="h-4 w-4" />}
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(1);
              }}
              placeholder="Tên thuốc hoặc mã thuốc..."
            />
            <Select
              label="Trạng thái hạn dùng"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả</option>
              <option value="VALID">Còn hạn (&ge; 90 ngày)</option>
              <option value="EXPIRING_SOON">Sắp hết hạn (&lt; 90 ngày)</option>
              <option value="EXPIRED">Đã hết hạn</option>
              <option value="EMPTY">Đã xuất hết (tồn = 0)</option>
            </Select>
          </div>

          {loadingBatches ? (
            <Loading label="Đang tải danh sách lô..." />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-xl border border-slate-900/8 bg-white">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-slate-900/8 bg-[#f8fafc] text-[#64748b]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Số lô</th>
                      <th className="px-4 py-3 font-medium">Thuốc</th>
                      <th className="px-4 py-3 font-medium">Hạn dùng</th>
                      <th className="px-4 py-3 text-right font-medium">Nhập / Tồn</th>
                      <th className="px-4 py-3 text-right font-medium">Giá nhập</th>
                      <th className="px-4 py-3 font-medium">Trạng thái</th>
                      <th className="px-4 py-3 text-right font-medium">Điều chỉnh tồn</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/6">
                    {batches.map((b) => {
                      const meta = BATCH_STATUS_META[b.expiryStatus] || BATCH_STATUS_META.VALID;
                      const isEditing = editingBatchId === b.id;
                      return (
                        <tr key={b.id} className="hover:bg-[#f8fafc]">
                          <td className="font-mono-code px-4 py-3 font-medium text-[#0f172a]">
                            {b.batchNumber}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-[#0f172a]">{b.medicine?.name}</p>
                            <p className="font-mono-code text-[11px] text-[#64748b]">
                              {b.medicine?.code}
                            </p>
                          </td>
                          <td className="tabular-nums px-4 py-3 text-[#475569]">
                            {formatDate(b.expiryDate)}
                            <span className="block text-[11px] text-[#64748b]">
                              {b.daysToExpiry >= 0 ? `Còn ${b.daysToExpiry} ngày` : `Quá ${Math.abs(b.daysToExpiry)} ngày`}
                            </span>
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right">
                            <span className="font-semibold text-[#0f172a]">{b.remainingQty}</span>
                            <span className="text-[#64748b]"> / {b.importedQty}</span>
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right text-[#475569]">
                            {b.importPrice != null ? formatCurrency(b.importPrice) : '—'}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge label={meta.label} tone={meta.tone} />
                          </td>
                          <td className="px-4 py-3 text-right">
                            {isEditing ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <input
                                  type="number"
                                  min="0"
                                  max="1000000"
                                  value={editingQty}
                                  onChange={(e) => setEditingQty(e.target.value)}
                                  className="tabular-nums h-8 w-20 rounded-md border border-[#0052cc] px-2 text-right text-[13px] focus:outline-none"
                                />
                                <Button
                                  size="sm"
                                  loading={savingBatchEdit}
                                  onClick={() => handleSaveBatchQty(b)}
                                >
                                  Lưu
                                </Button>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => setEditingBatchId(null)}
                                >
                                  Hủy
                                </Button>
                              </div>
                            ) : (
                              <Button
                                size="sm"
                                variant="subtle"
                                onClick={() => {
                                  setEditingBatchId(b.id);
                                  setEditingQty(String(b.remainingQty));
                                }}
                              >
                                Sửa tồn
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination pagination={pagination} onPageChange={setPage} />
            </div>
          )}
        </>
      ) : (
        <div className="space-y-6">
          <div className="flex items-end gap-3 rounded-xl border border-slate-900/8 bg-white p-4">
            <Select
              label="Ngưỡng cảnh báo sắp hết hạn"
              value={daysWarning}
              onChange={(e) => setDaysWarning(Number(e.target.value))}
              className="w-56"
            >
              <option value={30}>30 ngày tới</option>
              <option value={60}>60 ngày tới</option>
              <option value={90}>90 ngày tới (mặc định)</option>
              <option value={180}>180 ngày tới</option>
            </Select>
          </div>

          {loadingAlerts ? (
            <Loading label="Đang kiểm tra cảnh báo..." />
          ) : (
            <div className="grid gap-5 lg:grid-cols-3">
              {/* Đã hết hạn */}
              <section className="rounded-xl border border-[#dc2626]/20 bg-white p-4">
                <h2 className="mb-3 text-[15px] font-semibold text-[#dc2626]">
                  Lô đã hết hạn ({alerts?.expired?.length || 0})
                </h2>
                <div className="space-y-2.5 text-[13px]">
                  {(alerts?.expired || []).map((b) => (
                    <div key={b.id} className="rounded-lg bg-[#fef2f2] p-3">
                      <p className="font-medium text-[#0f172a]">{b.medicine?.name}</p>
                      <p className="font-mono-code mt-0.5 text-[12px] text-[#64748b]">
                        {b.batchNumber} · HSD {formatDate(b.expiryDate)} · Tồn {b.remainingQty}
                      </p>
                    </div>
                  ))}
                  {(!alerts?.expired || alerts.expired.length === 0) && (
                    <p className="text-[#64748b]">Không có lô hết hạn còn tồn.</p>
                  )}
                </div>
              </section>

              {/* Sắp hết hạn */}
              <section className="rounded-xl border border-[#b45309]/20 bg-white p-4">
                <h2 className="mb-3 text-[15px] font-semibold text-[#b45309]">
                  Sắp hết hạn ({alerts?.expiringSoon?.length || 0})
                </h2>
                <div className="space-y-2.5 text-[13px]">
                  {(alerts?.expiringSoon || []).map((b) => (
                    <div key={b.id} className="rounded-lg bg-[#fffbeb] p-3">
                      <p className="font-medium text-[#0f172a]">{b.medicine?.name}</p>
                      <p className="font-mono-code mt-0.5 text-[12px] text-[#64748b]">
                        {b.batchNumber} · Còn {b.daysToExpiry} ngày · Tồn {b.remainingQty}
                      </p>
                    </div>
                  ))}
                  {(!alerts?.expiringSoon || alerts.expiringSoon.length === 0) && (
                    <p className="text-[#64748b]">Không có lô sắp hết hạn.</p>
                  )}
                </div>
              </section>

              {/* Tồn thấp */}
              <section className="rounded-xl border border-slate-900/12 bg-white p-4">
                <h2 className="mb-3 text-[15px] font-semibold text-[#0f172a]">
                  Thuốc tồn thấp ({alerts?.lowStock?.length || 0})
                </h2>
                <div className="space-y-2.5 text-[13px]">
                  {(alerts?.lowStock || []).map((item) => (
                    <div key={item.medicineId} className="rounded-lg bg-[#f8fafc] p-3">
                      <p className="font-medium text-[#0f172a]">{item.name}</p>
                      <p className="tabular-nums mt-0.5 text-[12px] text-[#64748b]">
                        <span className="font-mono-code mr-1.5">{item.code}</span>
                        Khả dụng: <strong className="text-[#dc2626]">{item.availableQty}</strong> / Mức tối thiểu {item.minStockLevel}
                      </p>
                    </div>
                  ))}
                  {(!alerts?.lowStock || alerts.lowStock.length === 0) && (
                    <p className="text-[#64748b]">Tất cả thuốc đều đủ mức tồn tối thiểu.</p>
                  )}
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {/* Modal nhập lô mới */}
      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="Nhập kho theo lô">
        <form onSubmit={handleCreateBatch} className="space-y-4">
          <Select
            label="Chọn thuốc"
            required
            value={batchForm.medicineId}
            onChange={(e) => setBatchForm((f) => ({ ...f, medicineId: e.target.value }))}
          >
            {medicines.map((m) => (
              <option key={m.id} value={m.id}>
                {m.code} — {m.name}
              </option>
            ))}
          </Select>

          <BatchNumberInput
            id="inventory-batch-number"
            label="Số lô"
            required
            value={batchForm.batchNumber}
            onChange={(val) => setBatchForm((f) => ({ ...f, batchNumber: val }))}
            medicineCode={
              medicines.find((m) => String(m.id) === String(batchForm.medicineId))?.code
            }
            expiryDate={batchForm.expiryDate}
            existingBatches={selectedMedBatches}
          />

          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Hạn sử dụng"
              type="date"
              required
              value={batchForm.expiryDate}
              onChange={(e) => setBatchForm((f) => ({ ...f, expiryDate: e.target.value }))}
            />
            <Input
              label="Số lượng nhập"
              type="number"
              min="1"
              required
              value={batchForm.quantity}
              onChange={(e) => setBatchForm((f) => ({ ...f, quantity: e.target.value }))}
            />
            <Input
              label="Giá nhập (VNĐ)"
              type="number"
              min="0"
              value={batchForm.importPrice}
              onChange={(e) => setBatchForm((f) => ({ ...f, importPrice: e.target.value }))}
            />
          </div>

          <Textarea
            label="Ghi chú"
            rows={2}
            value={batchForm.notes}
            onChange={(e) => setBatchForm((f) => ({ ...f, notes: e.target.value }))}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setImportOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={savingBatch}>
              Nhập kho
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
