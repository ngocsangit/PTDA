import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Power, Search } from 'lucide-react';
import { promotionApi } from '../../api/promotionApi';
import { Button } from '../../components/Button';
import { Input, Select, Textarea } from '../../components/Input';
import { Loading, StatusBadge } from '../../components/Loading';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { useToast } from '../../components/Toast';
import { formatCurrency, formatDateTime, PROMOTION_STATUS_META } from '../../utils/format';

function toLocalDateTimeInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offsetMs = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

const EMPTY_PROMO = {
  code: '',
  campaignName: '',
  description: '',
  discountType: 'PERCENT',
  discountValue: '10',
  maxDiscountAmt: '50000',
  minOrderValue: '100000',
  startDate: '',
  endDate: '',
  maxUses: '100',
  isActive: true,
};

export default function PromotionPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modal, setModal] = useState({ open: false, editingId: null });
  const [form, setForm] = useState(EMPTY_PROMO);
  const [saving, setSaving] = useState(false);

  const loadPromotions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await promotionApi.listAdmin({
        page,
        limit: 10,
        ...(keyword.trim() ? { keyword: keyword.trim() } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      setItems(data?.items || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      toast.error(err.message || 'Không tải được mã giảm giá');
    } finally {
      setLoading(false);
    }
  }, [page, keyword, statusFilter, toast]);

  useEffect(() => {
    loadPromotions();
  }, [loadPromotions]);

  const openCreate = () => {
    const now = new Date();
    const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    setForm({
      ...EMPTY_PROMO,
      startDate: toLocalDateTimeInput(now.toISOString()),
      endDate: toLocalDateTimeInput(nextMonth.toISOString()),
    });
    setModal({ open: true, editingId: null });
  };

  const openEdit = (promo) => {
    setForm({
      code: promo.code,
      campaignName: promo.campaignName,
      description: promo.description || '',
      discountType: promo.discountType,
      discountValue: String(promo.discountValue),
      maxDiscountAmt: promo.maxDiscountAmt != null ? String(promo.maxDiscountAmt) : '',
      minOrderValue: String(promo.minOrderValue ?? 0),
      startDate: toLocalDateTimeInput(promo.startDate),
      endDate: toLocalDateTimeInput(promo.endDate),
      maxUses: String(promo.maxUses),
      isActive: Boolean(promo.isActive),
    });
    setModal({ open: true, editingId: promo.id });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const startObj = new Date(form.startDate);
    const endObj = new Date(form.endDate);
    if (Number.isNaN(startObj.getTime()) || Number.isNaN(endObj.getTime())) {
      toast.error('Ngày bắt đầu và ngày kết thúc không hợp lệ');
      return;
    }
    if (endObj <= startObj) {
      toast.error('Ngày kết thúc phải sau ngày bắt đầu');
      return;
    }

    setSaving(true);
    const common = {
      campaignName: form.campaignName.trim(),
      description: form.description.trim() || null,
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      maxDiscountAmt:
        form.discountType === 'PERCENT' && form.maxDiscountAmt !== ''
          ? Number(form.maxDiscountAmt)
          : null,
      minOrderValue: Number(form.minOrderValue || 0),
      startDate: startObj.toISOString(),
      endDate: endObj.toISOString(),
      maxUses: Number(form.maxUses),
      isActive: Boolean(form.isActive),
    };

    try {
      if (modal.editingId) {
        await promotionApi.update(modal.editingId, common);
        toast.success('Đã cập nhật mã giảm giá');
      } else {
        await promotionApi.create({
          code: form.code.trim().toUpperCase(),
          ...common,
        });
        toast.success('Đã tạo mã giảm giá mới');
      }
      setModal({ open: false, editingId: null });
      await loadPromotions();
    } catch (err) {
      toast.error(err.message || 'Không lưu được mã giảm giá');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (promo) => {
    try {
      await promotionApi.setStatus(promo.id, !promo.isActive);
      toast.success(promo.isActive ? `Đã tắt mã ${promo.code}` : `Đã kích hoạt mã ${promo.code}`);
      await loadPromotions();
    } catch (err) {
      toast.error(err.message || 'Không đổi được trạng thái mã');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#0f172a]">
            Quản lý khuyến mãi
          </h1>
          <p className="mt-1 text-[13px] text-[#64748b]">
            Tạo mã giảm theo phần trăm hoặc số tiền cố định và theo dõi lượt sử dụng
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Tạo mã giảm giá
        </Button>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-900/8 bg-white p-4 sm:grid-cols-2">
        <Input
          label="Tìm kiếm"
          leftIcon={<Search className="h-4 w-4" />}
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
          placeholder="Mã code hoặc tên chương trình..."
        />
        <Select
          label="Trạng thái"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả</option>
          <option value="ACTIVE">Đang hiệu lực</option>
          <option value="UPCOMING">Sắp diễn ra</option>
          <option value="USED_UP">Đã hết lượt</option>
          <option value="EXPIRED">Đã hết hạn</option>
          <option value="INACTIVE">Đã tạm tắt</option>
        </Select>
      </div>

      {loading ? (
        <Loading label="Đang tải mã giảm giá..." />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-slate-900/8 bg-white">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-slate-900/8 bg-[#f8fafc] text-[#64748b]">
                <tr>
                  <th className="px-4 py-3 font-medium">Mã code</th>
                  <th className="px-4 py-3 font-medium">Chương trình</th>
                  <th className="px-4 py-3 font-medium">Mức giảm</th>
                  <th className="px-4 py-3 text-right font-medium">Đơn tối thiểu</th>
                  <th className="px-4 py-3 text-right font-medium">Lượt dùng</th>
                  <th className="px-4 py-3 font-medium">Thời hạn</th>
                  <th className="px-4 py-3 font-medium">Trạng thái</th>
                  <th className="px-4 py-3 text-right font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/6">
                {items.map((p) => {
                  const meta = PROMOTION_STATUS_META[p.status] || PROMOTION_STATUS_META.INACTIVE;
                  return (
                    <tr key={p.id} className="hover:bg-[#f8fafc]">
                      <td className="font-mono-code px-4 py-3 font-semibold text-[#0052cc]">
                        {p.code}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#0f172a]">{p.campaignName}</p>
                        {p.description && (
                          <p className="max-w-xs truncate text-[12px] text-[#64748b]">{p.description}</p>
                        )}
                      </td>
                      <td className="tabular-nums px-4 py-3 text-[#0f172a]">
                        {p.discountType === 'PERCENT'
                          ? `${p.discountValue}%${p.maxDiscountAmt ? ` (tối đa ${formatCurrency(p.maxDiscountAmt)})` : ''}`
                          : formatCurrency(p.discountValue)}
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right text-[#475569]">
                        {formatCurrency(p.minOrderValue)}
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right">
                        <span className="font-medium text-[#0f172a]">{p.usedCount}</span>
                        <span className="text-[#64748b]"> / {p.maxUses}</span>
                      </td>
                      <td className="tabular-nums px-4 py-3 text-[12px] text-[#64748b]">
                        <div>{formatDateTime(p.startDate)}</div>
                        <div>đến {formatDateTime(p.endDate)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={meta.label} tone={meta.tone} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <Button variant="secondary" size="sm" onClick={() => openEdit(p)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant={p.isActive ? 'ghost' : 'subtle'}
                            size="sm"
                            onClick={() => handleToggleActive(p)}
                            title={p.isActive ? 'Tạm tắt' : 'Kích hoạt'}
                          >
                            <Power className="h-3.5 w-3.5" />
                          </Button>
                        </div>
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

      <Modal
        open={modal.open}
        onClose={() => setModal({ open: false, editingId: null })}
        title={modal.editingId ? `Sửa mã giảm giá ${form.code}` : 'Tạo mã giảm giá mới'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Mã giảm giá"
              required
              disabled={Boolean(modal.editingId)}
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
              placeholder="SALE15"
            />
            <Input
              label="Tên chương trình"
              required
              value={form.campaignName}
              onChange={(e) => setForm((f) => ({ ...f, campaignName: e.target.value }))}
            />
          </div>

          <Textarea
            label="Mô tả"
            rows={2}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />

          <div className="grid gap-3 sm:grid-cols-3">
            <Select
              label="Loại giảm"
              value={form.discountType}
              onChange={(e) => setForm((f) => ({ ...f, discountType: e.target.value }))}
            >
              <option value="PERCENT">Theo phần trăm (%)</option>
              <option value="AMOUNT">Số tiền cố định (đ)</option>
            </Select>
            <Input
              label={form.discountType === 'PERCENT' ? 'Phần trăm giảm (1–100)' : 'Số tiền giảm (đ)'}
              type="number"
              required
              min="1"
              max={form.discountType === 'PERCENT' ? '100' : undefined}
              value={form.discountValue}
              onChange={(e) => setForm((f) => ({ ...f, discountValue: e.target.value }))}
            />
            {form.discountType === 'PERCENT' ? (
              <Input
                label="Giảm tối đa (đ)"
                type="number"
                min="1"
                value={form.maxDiscountAmt}
                onChange={(e) => setForm((f) => ({ ...f, maxDiscountAmt: e.target.value }))}
              />
            ) : (
              <Input
                label="Đơn tối thiểu (đ)"
                type="number"
                min="0"
                value={form.minOrderValue}
                onChange={(e) => setForm((f) => ({ ...f, minOrderValue: e.target.value }))}
              />
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {form.discountType === 'PERCENT' && (
              <Input
                label="Đơn tối thiểu (đ)"
                type="number"
                min="0"
                value={form.minOrderValue}
                onChange={(e) => setForm((f) => ({ ...f, minOrderValue: e.target.value }))}
              />
            )}
            <Input
              label="Lượt tối đa"
              type="number"
              required
              min="1"
              value={form.maxUses}
              onChange={(e) => setForm((f) => ({ ...f, maxUses: e.target.value }))}
            />
            <Input
              label="Ngày bắt đầu"
              type="datetime-local"
              required
              value={form.startDate}
              onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
            />
            <Input
              label="Ngày kết thúc"
              type="datetime-local"
              required
              value={form.endDate}
              onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
            />
          </div>

          <label className="flex items-center gap-2 text-[13px] text-[#0f172a]">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-[#0052cc]"
            />
            <span>Kích hoạt chương trình khuyến mãi</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModal({ open: false, editingId: null })}>
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              Lưu mã giảm giá
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
