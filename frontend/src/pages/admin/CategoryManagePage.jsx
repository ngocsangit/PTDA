import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Pencil, Plus, Search } from 'lucide-react';
import { categoryApi } from '../../api/categoryApi';
import { Button } from '../../components/Button';
import { Input, Select, Textarea } from '../../components/Input';
import { Loading, StatusBadge } from '../../components/Loading';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import { formatDateTime } from '../../utils/format';

const EMPTY_FORM = { code: '', name: '', description: '', isVisible: true };

export default function CategoryManagePage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('');

  const [modal, setModal] = useState({ open: false, editing: null });
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const data = await categoryApi.listAdmin({
        ...(keyword.trim() ? { keyword: keyword.trim() } : {}),
        ...(visibilityFilter ? { isVisible: visibilityFilter } : {}),
      });
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(err.message || 'Không tải được nhóm thuốc');
    } finally {
      setLoading(false);
    }
  }, [keyword, visibilityFilter, toast]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setModal({ open: true, editing: null });
  };

  const openEdit = (cat) => {
    setForm({
      code: cat.code,
      name: cat.name,
      description: cat.description || '',
      isVisible: cat.isVisible,
    });
    setModal({ open: true, editing: cat });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modal.editing) {
        await categoryApi.update(modal.editing.id, {
          code: form.code.trim().toUpperCase(),
          name: form.name.trim(),
          description: form.description.trim() || null,
        });
        toast.success('Đã cập nhật nhóm thuốc');
      } else {
        await categoryApi.create({
          code: form.code.trim().toUpperCase(),
          name: form.name.trim(),
          description: form.description.trim() || null,
          isVisible: form.isVisible,
        });
        toast.success('Đã thêm nhóm thuốc mới');
      }
      setModal({ open: false, editing: null });
      await loadCategories();
    } catch (err) {
      toast.error(err.message || 'Không lưu được nhóm thuốc');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (cat) => {
    try {
      await categoryApi.setVisibility(cat.id, !cat.isVisible);
      toast.success(cat.isVisible ? `Đã ẩn nhóm "${cat.name}"` : `Đã hiện nhóm "${cat.name}"`);
      await loadCategories();
    } catch (err) {
      toast.error(err.message || 'Không đổi được trạng thái hiển thị');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#0f172a]">
            Quản lý nhóm thuốc
          </h1>
          <p className="mt-1 text-[13px] text-[#64748b]">
            Thêm, chỉnh sửa và ẩn/hiện nhóm thuốc hiển thị trên trang khách hàng
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Thêm nhóm thuốc
        </Button>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-900/8 bg-white p-4">
        <Input
          label="Tìm kiếm"
          leftIcon={<Search className="h-4 w-4" />}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Tên hoặc mã nhóm..."
          className="min-w-[240px] flex-1"
        />
        <Select
          label="Trạng thái hiển thị"
          value={visibilityFilter}
          onChange={(e) => setVisibilityFilter(e.target.value)}
          className="min-w-[180px]"
        >
          <option value="">Tất cả</option>
          <option value="true">Đang hiển thị</option>
          <option value="false">Đã ẩn</option>
        </Select>
      </div>

      {loading ? (
        <Loading label="Đang tải danh sách nhóm thuốc..." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-900/8 bg-white">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-slate-900/8 bg-[#f8fafc] text-[#64748b]">
              <tr>
                <th className="px-4 py-3 font-medium">Mã nhóm</th>
                <th className="px-4 py-3 font-medium">Tên nhóm thuốc</th>
                <th className="px-4 py-3 font-medium">Mô tả</th>
                <th className="px-4 py-3 text-right font-medium">Số thuốc</th>
                <th className="px-4 py-3 font-medium">Trạng thái</th>
                <th className="px-4 py-3 font-medium">Cập nhật</th>
                <th className="px-4 py-3 text-right font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/6">
              {items.map((cat) => (
                <tr key={cat.id} className="hover:bg-[#f8fafc]">
                  <td className="font-mono-code px-4 py-3 font-medium text-[#0f172a]">{cat.code}</td>
                  <td className="px-4 py-3 font-medium text-[#0f172a]">{cat.name}</td>
                  <td className="max-w-xs truncate px-4 py-3 text-[#64748b]">
                    {cat.description || '—'}
                  </td>
                  <td className="tabular-nums px-4 py-3 text-right text-[#0f172a]">
                    {cat.medicineCount}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={cat.isVisible ? 'Hiển thị' : 'Đã ẩn'}
                      tone={cat.isVisible ? 'success' : 'neutral'}
                    />
                  </td>
                  <td className="tabular-nums px-4 py-3 text-[#64748b]">
                    {formatDateTime(cat.updatedAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button variant="secondary" size="sm" onClick={() => openEdit(cat)}>
                        <Pencil className="h-3.5 w-3.5" />
                        Sửa
                      </Button>
                      <Button
                        variant={cat.isVisible ? 'ghost' : 'subtle'}
                        size="sm"
                        onClick={() => handleToggleVisibility(cat)}
                      >
                        {cat.isVisible ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Ẩn
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            Hiện
                          </>
                        )}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modal.open}
        onClose={() => setModal({ open: false, editing: null })}
        title={modal.editing ? 'Chỉnh sửa nhóm thuốc' : 'Thêm nhóm thuốc mới'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Mã nhóm"
            required
            value={form.code}
            onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
            placeholder="NT09"
          />
          <Input
            label="Tên nhóm thuốc"
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <Textarea
            label="Mô tả"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
          {!modal.editing && (
            <label className="flex items-center gap-2 text-[13px] text-[#0f172a]">
              <input
                type="checkbox"
                checked={form.isVisible}
                onChange={(e) => setForm((f) => ({ ...f, isVisible: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-[#0052cc]"
              />
              <span>Hiển thị ngay trên trang khách hàng</span>
            </label>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModal({ open: false, editing: null })}>
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              Lưu nhóm thuốc
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
