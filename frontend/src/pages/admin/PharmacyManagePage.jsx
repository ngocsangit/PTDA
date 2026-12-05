import { useCallback, useEffect, useState } from 'react';
import {
  Clock,
  LocateFixed,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Power,
  Search,
  Trash2,
} from 'lucide-react';
import { pharmacyApi } from '../../api/pharmacyApi';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Input, Select } from '../../components/Input';
import { EmptyState, Loading, StatusBadge } from '../../components/Loading';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { PharmacyMap } from '../../components/PharmacyMap';
import { useToast } from '../../components/Toast';
import { geocodeAddress, reverseGeocodeCoords } from '../../utils/googleMaps';

const EMPTY_PHARMACY = {
  pharmacyName: '',
  address: '',
  province: 'Hà Nội',
  district: '',
  phone: '',
  latitude: 21.028511,
  longitude: 105.804817,
  openingHours: '07:00 - 22:00',
  isActive: true,
};

export default function PharmacyManagePage() {
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [regions, setRegions] = useState({ provinces: [], districtsByProvince: {} });
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState('');
  const [provinceFilter, setProvinceFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPharmacy, setEditingPharmacy] = useState(null);
  const [form, setForm] = useState(EMPTY_PHARMACY);
  const [saving, setSaving] = useState(false);
  const [geocoding, setGeocoding] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadRegions = useCallback(() => {
    pharmacyApi
      .getRegions()
      .then((res) => setRegions(res || { provinces: [], districtsByProvince: {} }))
      .catch(() => {});
  }, []);

  const loadPharmacies = useCallback(async () => {
    setLoading(true);
    try {
      const data = await pharmacyApi.list({
        page,
        limit: 12,
        keyword: keyword.trim() || undefined,
        province: provinceFilter || undefined,
        district: districtFilter || undefined,
        isActive: statusFilter,
      });
      setItems(data?.items || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      toast.error(err?.message || 'Không tải được danh sách nhà thuốc');
    } finally {
      setLoading(false);
    }
  }, [page, keyword, provinceFilter, districtFilter, statusFilter, toast]);

  useEffect(() => {
    loadRegions();
  }, [loadRegions]);

  useEffect(() => {
    loadPharmacies();
  }, [loadPharmacies]);

  const openCreateModal = () => {
    setEditingPharmacy(null);
    setForm(EMPTY_PHARMACY);
    setModalOpen(true);
  };

  const openEditModal = (pharmacy) => {
    setEditingPharmacy(pharmacy);
    setForm({
      pharmacyName: pharmacy.pharmacyName || '',
      address: pharmacy.address || '',
      province: pharmacy.province || '',
      district: pharmacy.district || '',
      phone: pharmacy.phone || '',
      latitude: Number(pharmacy.latitude),
      longitude: Number(pharmacy.longitude),
      openingHours: pharmacy.openingHours || '07:00 - 22:00',
      isActive: Boolean(pharmacy.isActive),
    });
    setModalOpen(true);
  };

  const handlePickLocation = async ({ lat, lng }) => {
    setForm((prev) => ({
      ...prev,
      latitude: lat,
      longitude: lng,
    }));

    const rev = await reverseGeocodeCoords(lat, lng);
    if (rev) {
      setForm((prev) => ({
        ...prev,
        address: prev.address.trim() ? prev.address : rev.formattedAddress || prev.address,
        province: prev.province.trim() ? prev.province : rev.province || prev.province,
        district: prev.district.trim() ? prev.district : rev.district || prev.district,
      }));
    }
  };

  const handleGeocodeFromAddress = async () => {
    const query = [form.address, form.district, form.province].filter(Boolean).join(', ').trim();
    if (!query) {
      toast.error('Vui lòng nhập địa chỉ hoặc quận/tỉnh trước khi định vị');
      return;
    }

    setGeocoding(true);
    try {
      const res = await geocodeAddress(query);
      setForm((prev) => ({
        ...prev,
        latitude: Number(Number(res.latitude).toFixed(7)),
        longitude: Number(Number(res.longitude).toFixed(7)),
      }));
      toast.success('Đã lấy tọa độ Latitude / Longitude từ Google Maps Geocoding');
    } catch (err) {
      toast.error(err?.message || 'Chưa lấy được tọa độ tự động. Hãy chọn trực tiếp trên bản đồ.');
    } finally {
      setGeocoding(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      pharmacyName: form.pharmacyName.trim(),
      address: form.address.trim(),
      province: form.province.trim(),
      district: form.district.trim(),
      phone: form.phone.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      openingHours: form.openingHours.trim() || '07:00 - 22:00',
      isActive: Boolean(form.isActive),
    };

    if (payload.pharmacyName.length < 2 || payload.pharmacyName.length > 200) {
      toast.error('Tên nhà thuốc phải từ 2 đến 200 ký tự');
      return;
    }
    if (payload.address.length < 5 || payload.address.length > 500) {
      toast.error('Địa chỉ chi tiết phải từ 5 đến 500 ký tự');
      return;
    }
    if (payload.province.length < 2 || payload.district.length < 2) {
      toast.error('Tỉnh/Thành phố và Quận/Huyện tối thiểu 2 ký tự');
      return;
    }
    if (!/^[\d\s+()-]{8,25}$/.test(payload.phone)) {
      toast.error('Số điện thoại phải gồm 8–25 ký tự hợp lệ');
      return;
    }
    if (payload.openingHours.length < 3 || payload.openingHours.length > 120) {
      toast.error('Giờ mở cửa phải từ 3 đến 120 ký tự');
      return;
    }
    if (
      !Number.isFinite(payload.latitude) ||
      payload.latitude < -90 ||
      payload.latitude > 90 ||
      !Number.isFinite(payload.longitude) ||
      payload.longitude < -180 ||
      payload.longitude > 180
    ) {
      toast.error('Vĩ độ phải từ -90 đến 90 và Kinh độ phải từ -180 đến 180');
      return;
    }

    setSaving(true);
    try {
      if (editingPharmacy) {
        await pharmacyApi.update(editingPharmacy.id, payload);
        toast.success('Đã cập nhật thông tin nhà thuốc');
      } else {
        await pharmacyApi.create(payload);
        toast.success('Đã thêm nhà thuốc mới');
      }
      setModalOpen(false);
      loadRegions();
      loadPharmacies();
    } catch (err) {
      toast.error(err?.message || 'Không lưu được thông tin nhà thuốc');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (pharmacy) => {
    try {
      await pharmacyApi.setStatus(pharmacy.id, !pharmacy.isActive);
      toast.success(
        pharmacy.isActive ? `Đã tạm ngưng ${pharmacy.pharmacyName}` : `Đã kích hoạt ${pharmacy.pharmacyName}`,
      );
      loadRegions();
      loadPharmacies();
    } catch (err) {
      toast.error(err?.message || 'Không cập nhật được trạng thái nhà thuốc');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await pharmacyApi.remove(deleteTarget.id);
      if (res?.softDisabled) {
        toast.info('Nhà thuốc đã phát sinh đơn hàng nên được chuyển sang trạng thái Tạm ngưng');
      } else {
        toast.success(`Đã xóa ${deleteTarget.pharmacyName}`);
      }
      setDeleteTarget(null);
      loadRegions();
      loadPharmacies();
    } catch (err) {
      toast.error(err?.message || 'Không xóa được nhà thuốc');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#0f172a]">
            Quản lý hệ thống nhà thuốc
          </h1>
          <p className="mt-0.5 text-[13px] text-[#64748b]">
            Quản lý chi nhánh Pharmacity, tọa độ Google Maps, giờ mở cửa và trạng thái nhận hàng tại quầy
          </p>
        </div>

        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Thêm nhà thuốc
        </Button>
      </div>

      {/* Bộ lọc tìm kiếm */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-900/8 bg-white p-4 md:grid-cols-12">
        <div className="md:col-span-4">
          <Input
            label="Tìm kiếm nhà thuốc"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            placeholder="Tên nhà thuốc, địa chỉ, SĐT..."
            leftIcon={<Search className="h-4 w-4" strokeWidth={1.75} />}
          />
        </div>

        <div className="md:col-span-3">
          <Select
            label="Tỉnh / Thành phố"
            value={provinceFilter}
            onChange={(e) => {
              setProvinceFilter(e.target.value);
              setDistrictFilter('');
              setPage(1);
            }}
          >
            <option value="">Tất cả tỉnh/thành</option>
            {(regions.provinces || []).map((prov) => (
              <option key={prov} value={prov}>
                {prov}
              </option>
            ))}
          </Select>
        </div>

        <div className="md:col-span-3">
          <Select
            label="Quận / Huyện"
            value={districtFilter}
            onChange={(e) => {
              setDistrictFilter(e.target.value);
              setPage(1);
            }}
            disabled={!provinceFilter}
          >
            <option value="">
              {provinceFilter ? 'Tất cả quận/huyện' : 'Chọn tỉnh trước'}
            </option>
            {(regions.districtsByProvince?.[provinceFilter] || []).map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </Select>
        </div>

        <div className="md:col-span-2">
          <Select
            label="Trạng thái"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="true">Đang hoạt động</option>
            <option value="false">Đã tạm ngưng</option>
          </Select>
        </div>
      </div>

      {/* Danh sách nhà thuốc */}
      {loading ? (
        <Loading label="Đang tải danh sách nhà thuốc..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="Chưa có nhà thuốc phù hợp"
          description="Thử thay đổi điều kiện lọc hoặc thêm chi nhánh Pharmacity mới."
          action={
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Thêm nhà thuốc mới
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-900/8 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-slate-900/8 bg-[#f8fafc] text-[12px] font-semibold text-[#475569]">
                <tr>
                  <th className="px-4 py-3">Nhà thuốc</th>
                  <th className="px-4 py-3">Địa chỉ & Khu vực</th>
                  <th className="px-4 py-3">Liên hệ & Giờ mở cửa</th>
                  <th className="px-4 py-3">Tọa độ (Lat, Lng)</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/6">
                {items.map((p) => (
                  <tr key={p.id} className="ui-transition hover:bg-[#f8fafc]">
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-semibold text-[#0f172a]">{p.pharmacyName}</div>
                      <div className="font-mono-code mt-0.5 text-[11px] text-[#64748b]">
                        ID #{p.id}
                      </div>
                    </td>
                    <td className="max-w-xs px-4 py-3.5 align-top">
                      <div className="text-[#334155]">{p.address}</div>
                      <div className="mt-0.5 text-[12px] font-medium text-[#0052cc]">
                        {p.district}, {p.province}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center gap-1.5 tabular-nums text-[#0f172a]">
                        <Phone className="h-3.5 w-3.5 text-[#0052cc]" />
                        {p.phone}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 tabular-nums text-[12px] text-[#475569]">
                        <Clock className="h-3.5 w-3.5 text-[#0e8a4d]" />
                        {p.openingHours}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span className="font-mono-code inline-block rounded bg-[#eef2f7] px-2 py-0.5 text-[11px] text-[#334155]">
                        {Number(p.latitude).toFixed(6)}, {Number(p.longitude).toFixed(6)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <StatusBadge
                        label={p.isActive ? 'Đang hoạt động' : 'Tạm ngưng'}
                        tone={p.isActive ? 'success' : 'neutral'}
                      />
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => openEditModal(p)}
                          title="Chỉnh sửa nhà thuốc"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Sửa
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleToggleStatus(p)}
                          title={p.isActive ? 'Vô hiệu hóa nhà thuốc' : 'Kích hoạt nhà thuốc'}
                        >
                          <Power
                            className={`h-3.5 w-3.5 ${
                              p.isActive ? 'text-[#d97706]' : 'text-[#0e8a4d]'
                            }`}
                          />
                        </Button>
                        <Button
                          size="sm"
                          variant="dangerOutline"
                          onClick={() => setDeleteTarget(p)}
                          title="Xóa nhà thuốc"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-4">
            <Pagination pagination={pagination} onPageChange={setPage} />
          </div>
        </div>
      )}

      {/* Modal Thêm / Chỉnh sửa nhà thuốc + Google Maps Picker */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPharmacy ? `Cập nhật: ${editingPharmacy.pharmacyName}` : 'Thêm nhà thuốc Pharmacity mới'}
        subtitle="Điền thông tin chi nhánh và nhấn trực tiếp lên bản đồ để lấy tọa độ chính xác"
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Hủy
            </Button>
            <Button type="submit" form="admin-pharmacy-form" loading={saving}>
              {editingPharmacy ? 'Lưu cập nhật' : 'Tạo nhà thuốc'}
            </Button>
          </>
        }
      >
        <form id="admin-pharmacy-form" onSubmit={handleSave} className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-3.5 lg:col-span-6">
            <Input
              label="Tên nhà thuốc"
              required
              value={form.pharmacyName}
              onChange={(e) => setForm((prev) => ({ ...prev, pharmacyName: e.target.value }))}
              placeholder="VD: Pharmacity 156 Cầu Giấy"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Số điện thoại"
                required
                value={form.phone}
                onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                placeholder="1800 6821"
              />
              <Input
                label="Giờ mở cửa"
                required
                value={form.openingHours}
                onChange={(e) => setForm((prev) => ({ ...prev, openingHours: e.target.value }))}
                placeholder="06:30 - 22:30"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Tỉnh / Thành phố"
                required
                value={form.province}
                onChange={(e) => setForm((prev) => ({ ...prev, province: e.target.value }))}
                placeholder="Hà Nội"
              />
              <Input
                label="Quận / Huyện"
                required
                value={form.district}
                onChange={(e) => setForm((prev) => ({ ...prev, district: e.target.value }))}
                placeholder="Quận Cầu Giấy"
              />
            </div>

            <div>
              <Input
                label="Địa chỉ chi tiết"
                required
                value={form.address}
                onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
                placeholder="156 Cầu Giấy, Phường Quan Hoa, Quận Cầu Giấy, Hà Nội"
              />
              <div className="mt-2">
                <Button
                  type="button"
                  size="sm"
                  variant="subtle"
                  loading={geocoding}
                  onClick={handleGeocodeFromAddress}
                >
                  <LocateFixed className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Lấy tọa độ từ địa chỉ (Geocoding)
                </Button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Vĩ độ (Latitude)"
                type="number"
                step="any"
                required
                value={form.latitude}
                onChange={(e) => setForm((prev) => ({ ...prev, latitude: e.target.value }))}
              />
              <Input
                label="Kinh độ (Longitude)"
                type="number"
                step="any"
                required
                value={form.longitude}
                onChange={(e) => setForm((prev) => ({ ...prev, longitude: e.target.value }))}
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-900/10 bg-[#f8fafc] px-3 py-2.5 text-[13px] font-medium text-[#0f172a]">
              <input
                type="checkbox"
                checked={Boolean(form.isActive)}
                onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-[#0052cc] focus:ring-[#0052cc]"
              />
              <span>Nhà thuốc đang hoạt động (Hiển thị với khách hàng & cho phép nhận tại quầy)</span>
            </label>
          </div>

          <div className="space-y-2 lg:col-span-6">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-[#0f172a]">
                Chọn vị trí trên Google Maps
              </span>
              <span className="font-mono-code text-[11px] text-[#0052cc]">
                {Number(form.latitude || 0).toFixed(5)}, {Number(form.longitude || 0).toFixed(5)}
              </span>
            </div>
            <PharmacyMap
              pharmacies={items}
              pickMode
              pickedCoords={{
                lat: Number(form.latitude),
                lng: Number(form.longitude),
              }}
              onPickLocation={handlePickLocation}
              heightClass="h-[360px]"
            />
            <p className="text-[12px] text-[#64748b]">
              Nhấn lên bản đồ hoặc kéo ghim đỏ để tự động cập nhật Latitude và Longitude.
            </p>
          </div>
        </form>
      </Modal>

      {/* Hộp thoại xác nhận xóa */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Xóa / Ngừng hoạt động nhà thuốc"
        message={
          deleteTarget
            ? `Bạn muốn xóa nhà thuốc "${deleteTarget.pharmacyName}"? Nếu chi nhánh đã từng gắn với đơn hàng, hệ thống sẽ tự động chuyển sang trạng thái Tạm ngưng để bảo toàn lịch sử đơn.`
            : ''
        }
        confirmText="Xác nhận xóa"
      />
    </div>
  );
}
