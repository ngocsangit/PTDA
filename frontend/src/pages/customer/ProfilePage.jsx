import { useCallback, useEffect, useState } from 'react';
import { Lock, MapPin, Pencil, Plus, Star, Trash2, User } from 'lucide-react';
import { accountApi } from '../../api/accountApi';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Input, Select } from '../../components/Input';
import { Loading, StatusBadge } from '../../components/Loading';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../hooks/useAuth';
import {
  ACCOUNT_STATUS_META,
  ADDRESS_AREA_META,
  formatCurrency,
  formatDateTime,
} from '../../utils/format';

const EMPTY_ADDR = {
  recipientName: '',
  phone: '',
  streetAddress: '',
  ward: '',
  district: '',
  city: 'Hà Nội',
  area: 'NOI_THANH',
  isDefault: false,
};

export default function ProfilePage() {
  const { updateUser } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState('profile');
  const [loading, setLoading] = useState(true);

  const [profile, setProfile] = useState(null);
  const [profileForm, setProfileForm] = useState({ fullName: '', phone: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [addresses, setAddresses] = useState([]);
  const [addrModal, setAddrModal] = useState({ open: false, editingId: null });
  const [addrForm, setAddrForm] = useState(EMPTY_ADDR);
  const [savingAddr, setSavingAddr] = useState(false);
  const [deleteAddrTarget, setDeleteAddrTarget] = useState(null);
  const [deletingAddr, setDeletingAddr] = useState(false);

  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPwd, setSavingPwd] = useState(false);

  const loadProfileAndAddresses = useCallback(async () => {
    setLoading(true);
    try {
      const [me, addrList] = await Promise.all([accountApi.getMe(), accountApi.listAddresses()]);
      setProfile(me);
      setProfileForm({ fullName: me.fullName || '', phone: me.phone || '' });
      setAddresses(Array.isArray(addrList) ? addrList : []);
    } catch (err) {
      toast.error(err.message || 'Không tải được hồ sơ cá nhân');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadProfileAndAddresses();
  }, [loadProfileAndAddresses]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const fullName = profileForm.fullName.trim();
    const phone = profileForm.phone.trim();
    if (fullName.length < 2 || fullName.length > 150) {
      toast.error('Họ và tên phải từ 2 đến 150 ký tự');
      return;
    }
    if (phone && !/^0\d{9}$/.test(phone)) {
      toast.error('Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0');
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await accountApi.updateMe({
        fullName,
        phone: phone || null,
      });
      setProfile(updated);
      updateUser({ fullName: updated.fullName, phone: updated.phone });
      toast.success('Đã cập nhật hồ sơ cá nhân');
    } catch (err) {
      toast.error(err.message || 'Cập nhật hồ sơ thất bại');
    } finally {
      setSavingProfile(false);
    }
  };

  const openCreateAddress = () => {
    setAddrForm({
      ...EMPTY_ADDR,
      recipientName: profile?.fullName || '',
      phone: profile?.phone || '',
      isDefault: addresses.length === 0,
    });
    setAddrModal({ open: true, editingId: null });
  };

  const openEditAddress = (addr) => {
    setAddrForm({
      recipientName: addr.recipientName,
      phone: addr.phone,
      streetAddress: addr.streetAddress,
      ward: addr.ward || '',
      district: addr.district || '',
      city: addr.city,
      area: addr.area,
      isDefault: Boolean(addr.isDefault),
    });
    setAddrModal({ open: true, editingId: addr.id });
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setSavingAddr(true);
    const payload = {
      ...addrForm,
      ward: addrForm.ward.trim() || null,
      district: addrForm.district.trim() || null,
    };
    try {
      if (addrModal.editingId) {
        await accountApi.updateAddress(addrModal.editingId, payload);
        toast.success('Đã cập nhật địa chỉ');
      } else {
        await accountApi.createAddress(payload);
        toast.success('Đã thêm địa chỉ giao hàng');
      }
      const list = await accountApi.listAddresses();
      setAddresses(list);
      setAddrModal({ open: false, editingId: null });
    } catch (err) {
      toast.error(err.message || 'Không lưu được địa chỉ');
    } finally {
      setSavingAddr(false);
    }
  };

  const handleSetDefault = async (addrId) => {
    try {
      await accountApi.setDefaultAddress(addrId);
      setAddresses(await accountApi.listAddresses());
      toast.success('Đã đặt làm địa chỉ mặc định');
    } catch (err) {
      toast.error(err.message || 'Thao tác thất bại');
    }
  };

  const handleDeleteAddress = async () => {
    if (!deleteAddrTarget) return;
    setDeletingAddr(true);
    try {
      await accountApi.deleteAddress(deleteAddrTarget.id);
      setAddresses(await accountApi.listAddresses());
      setDeleteAddrTarget(null);
      toast.success('Đã xóa địa chỉ');
    } catch (err) {
      toast.error(err.message || 'Không xóa được địa chỉ');
    } finally {
      setDeletingAddr(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword === pwdForm.currentPassword) {
      toast.error('Mật khẩu mới phải khác mật khẩu hiện tại');
      return;
    }
    if (
      pwdForm.newPassword.length < 8 ||
      pwdForm.newPassword.length > 72 ||
      !/[A-Za-z]/.test(pwdForm.newPassword) ||
      !/\d/.test(pwdForm.newPassword)
    ) {
      toast.error('Mật khẩu mới phải từ 8–72 ký tự, gồm ít nhất 1 chữ cái và 1 chữ số');
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp');
      return;
    }
    setSavingPwd(true);
    try {
      await accountApi.changePassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Đổi mật khẩu thành công');
    } catch (err) {
      toast.error(err.message || 'Đổi mật khẩu thất bại');
    } finally {
      setSavingPwd(false);
    }
  };

  if (loading) return <Loading fullPage label="Đang tải hồ sơ cá nhân..." />;

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-6 sm:px-6">
      <div className="mb-5">
        <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-[#0f172a]">
          Tài khoản của tôi
        </h1>
        <p className="mt-1 text-[13px] text-[#64748b]">
          Quản lý thông tin cá nhân, sổ địa chỉ giao hàng và bảo mật mật khẩu
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-[240px_minmax(0,1fr)]">
        {/* Tabs bên trái */}
        <aside className="h-fit rounded-xl border border-slate-900/8 bg-white p-2">
          {[
            { id: 'profile', label: 'Hồ sơ cá nhân', icon: User },
            { id: 'addresses', label: 'Sổ địa chỉ', icon: MapPin },
            { id: 'password', label: 'Đổi mật khẩu', icon: Lock },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`ui-transition flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-[14px] ${
                  active
                    ? 'bg-[#e8f1ff] font-medium text-[#0047b3]'
                    : 'text-[#475569] hover:bg-[#eef2f7] hover:text-[#0f172a]'
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.6} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Nội dung chính */}
        <div className="min-w-0">
          {tab === 'profile' && (
            <section className="rounded-xl border border-slate-900/8 bg-white p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/8 pb-4">
                <div>
                  <h2 className="text-[18px] font-semibold text-[#0f172a]">Thông tin cá nhân</h2>
                  <p className="tabular-nums mt-0.5 text-[12px] text-[#64748b]">
                    Tham gia từ {formatDateTime(profile?.createdAt)}
                    {profile?.lastLoginAt ? ` · Đăng nhập cuối: ${formatDateTime(profile.lastLoginAt)}` : ''}
                  </p>
                </div>
                {(() => {
                  const stMeta =
                    ACCOUNT_STATUS_META[profile?.status || 'ACTIVE'] || ACCOUNT_STATUS_META.ACTIVE;
                  return <StatusBadge label={stMeta.label} tone={stMeta.tone} />;
                })()}
              </div>

              <form onSubmit={handleSaveProfile} className="max-w-lg space-y-4">
                <Input
                  label="Email đăng nhập"
                  value={profile?.email || ''}
                  disabled
                  hint="Email là định danh tài khoản và không thể thay đổi"
                />
                <Input
                  label="Họ và tên"
                  required
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                />
                <Input
                  label="Số điện thoại"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="0912345678"
                />
                <Button type="submit" loading={savingProfile}>
                  Lưu thay đổi
                </Button>
              </form>
            </section>
          )}

          {tab === 'addresses' && (
            <section className="rounded-xl border border-slate-900/8 bg-white p-6">
              <div className="mb-5 flex items-center justify-between gap-3 border-b border-slate-900/8 pb-4">
                <div>
                  <h2 className="text-[18px] font-semibold text-[#0f172a]">Sổ địa chỉ giao hàng</h2>
                  <p className="mt-0.5 text-[13px] text-[#64748b]">
                    Phí giao hàng được tính tự động theo khu vực bạn chọn
                  </p>
                </div>
                <Button size="sm" onClick={openCreateAddress}>
                  <Plus className="h-4 w-4" />
                  Thêm địa chỉ
                </Button>
              </div>

              {addresses.length === 0 ? (
                <p className="py-6 text-center text-[14px] text-[#64748b]">
                  Chưa có địa chỉ nào được lưu.
                </p>
              ) : (
                <div className="space-y-3">
                  {addresses.map((addr) => {
                    const areaMeta = ADDRESS_AREA_META[addr.area];
                    return (
                      <div
                        key={addr.id}
                        className="flex flex-col justify-between gap-4 rounded-xl border border-slate-900/10 p-4 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[14px] font-semibold text-[#0f172a]">
                              {addr.recipientName}
                            </span>
                            <span className="font-mono-code text-[13px] text-[#475569]">
                              {addr.phone}
                            </span>
                            {addr.isDefault && <StatusBadge label="Mặc định" tone="blue" />}
                          </div>
                          <p className="text-[13px] text-[#475569]">
                            {[addr.streetAddress, addr.ward, addr.district, addr.city]
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                          <p className="text-[12px] text-[#64748b]">
                            Khu vực: {areaMeta?.label || addr.area} · Phí giao{' '}
                            {formatCurrency(areaMeta?.fee ?? 15000)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {!addr.isDefault && (
                            <Button
                              variant="subtle"
                              size="sm"
                              onClick={() => handleSetDefault(addr.id)}
                            >
                              <Star className="h-3.5 w-3.5" />
                              Đặt mặc định
                            </Button>
                          )}
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => openEditAddress(addr)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Sửa
                          </Button>
                          <Button
                            variant="dangerOutline"
                            size="sm"
                            onClick={() => setDeleteAddrTarget(addr)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {tab === 'password' && (
            <section className="rounded-xl border border-slate-900/8 bg-white p-6">
              <div className="mb-5 border-b border-slate-900/8 pb-4">
                <h2 className="text-[18px] font-semibold text-[#0f172a]">Đổi mật khẩu</h2>
                <p className="mt-0.5 text-[13px] text-[#64748b]">
                  Mật khẩu mới tối thiểu 8 ký tự, gồm ít nhất 1 chữ cái và 1 chữ số
                </p>
              </div>

              <form onSubmit={handleChangePassword} className="max-w-md space-y-4">
                <Input
                  label="Mật khẩu hiện tại"
                  type="password"
                  required
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                />
                <Input
                  label="Mật khẩu mới"
                  type="password"
                  required
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                />
                <Input
                  label="Xác nhận mật khẩu mới"
                  type="password"
                  required
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                />
                <Button type="submit" loading={savingPwd}>
                  Cập nhật mật khẩu
                </Button>
              </form>
            </section>
          )}
        </div>
      </div>

      <Modal
        open={addrModal.open}
        onClose={() => setAddrModal({ open: false, editingId: null })}
        title={addrModal.editingId ? 'Sửa địa chỉ giao hàng' : 'Thêm địa chỉ giao hàng'}
      >
        <form onSubmit={handleSaveAddress} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Họ tên người nhận"
              required
              value={addrForm.recipientName}
              onChange={(e) => setAddrForm((a) => ({ ...a, recipientName: e.target.value }))}
            />
            <Input
              label="Số điện thoại"
              required
              value={addrForm.phone}
              onChange={(e) => setAddrForm((a) => ({ ...a, phone: e.target.value }))}
              placeholder="0912345678"
            />
          </div>
          <Input
            label="Địa chỉ chi tiết"
            required
            value={addrForm.streetAddress}
            onChange={(e) => setAddrForm((a) => ({ ...a, streetAddress: e.target.value }))}
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Phường / Xã"
              value={addrForm.ward}
              onChange={(e) => setAddrForm((a) => ({ ...a, ward: e.target.value }))}
            />
            <Input
              label="Quận / Huyện"
              value={addrForm.district}
              onChange={(e) => setAddrForm((a) => ({ ...a, district: e.target.value }))}
            />
            <Input
              label="Tỉnh / Thành"
              required
              value={addrForm.city}
              onChange={(e) => setAddrForm((a) => ({ ...a, city: e.target.value }))}
            />
          </div>
          <Select
            label="Khu vực giao hàng"
            value={addrForm.area}
            onChange={(e) => setAddrForm((a) => ({ ...a, area: e.target.value }))}
          >
            <option value="NOI_THANH">Nội thành (15.000đ)</option>
            <option value="NGOAI_THANH">Ngoại thành (25.000đ)</option>
            <option value="TINH_KHAC">Tỉnh khác (35.000đ)</option>
          </Select>

          {(() => {
            const editingExistingDefault = Boolean(
              addrModal.editingId &&
                addresses.find((item) => item.id === addrModal.editingId)?.isDefault,
            );
            return (
              <div className="pt-1">
                <label
                  className={`flex items-center gap-2 text-[13px] ${
                    editingExistingDefault ? 'cursor-not-allowed text-[#64748b]' : 'text-[#0f172a]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={addrForm.isDefault}
                    disabled={editingExistingDefault}
                    onChange={(e) => setAddrForm((a) => ({ ...a, isDefault: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300 text-[#0052cc] disabled:opacity-60"
                  />
                  <span>Đặt làm địa chỉ mặc định</span>
                </label>
                {editingExistingDefault && (
                  <p className="mt-1 text-[11px] text-[#64748b]">
                    Không thể bỏ mặc định trực tiếp; hãy đặt địa chỉ khác làm mặc định nếu muốn thay đổi.
                  </p>
                )}
              </div>
            );
          })()}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              onClick={() => setAddrModal({ open: false, editingId: null })}
            >
              Hủy
            </Button>
            <Button type="submit" loading={savingAddr}>
              Lưu địa chỉ
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteAddrTarget)}
        onClose={() => setDeleteAddrTarget(null)}
        onConfirm={handleDeleteAddress}
        loading={deletingAddr}
        title="Xóa địa chỉ giao hàng"
        message={`Bạn chắc chắn muốn xóa địa chỉ của "${deleteAddrTarget?.recipientName}"?`}
        confirmText="Xóa địa chỉ"
      />
    </div>
  );
}

