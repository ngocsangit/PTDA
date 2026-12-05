import { useCallback, useEffect, useState } from 'react';
import { Lock, Search, Unlock } from 'lucide-react';
import { accountApi } from '../../api/accountApi';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Input, Select } from '../../components/Input';
import { Loading, StatusBadge } from '../../components/Loading';
import { Pagination } from '../../components/Pagination';
import { useToast } from '../../components/Toast';
import { ACCOUNT_STATUS_META, formatDateTime } from '../../utils/format';

export default function CustomerManagePage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [actionModal, setActionModal] = useState({ type: null, customer: null });
  const [busy, setBusy] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await accountApi.listAdminCustomers({
        page,
        limit: 12,
        ...(keyword.trim() ? { keyword: keyword.trim() } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      setItems(data?.items || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      toast.error(err.message || 'Không tải được danh sách khách hàng');
    } finally {
      setLoading(false);
    }
  }, [page, keyword, statusFilter, toast]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleConfirmAction = async (reason) => {
    const { type, customer } = actionModal;
    if (!customer) return;
    setBusy(true);
    try {
      if (type === 'lock') {
        await accountApi.lockCustomer(customer.id, reason ? { reason } : {});
        toast.success(`Đã khóa tài khoản ${customer.email}`);
      } else {
        await accountApi.unlockCustomer(customer.id);
        toast.success(`Đã mở khóa tài khoản ${customer.email}`);
      }
      setActionModal({ type: null, customer: null });
      await loadCustomers();
    } catch (err) {
      toast.error(err.message || 'Thao tác thất bại');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#0f172a]">
          Quản lý khách hàng
        </h1>
        <p className="mt-1 text-[13px] text-[#64748b]">
          Theo dõi tài khoản khách hàng và khóa hoặc mở khóa quyền truy cập khi cần thiết
        </p>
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
          placeholder="Họ tên, email hoặc số điện thoại..."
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
          <option value="ACTIVE">Đang hoạt động</option>
          <option value="LOCKED">Đã khóa</option>
        </Select>
      </div>

      {loading ? (
        <Loading label="Đang tải danh sách khách hàng..." />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-slate-900/8 bg-white">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-slate-900/8 bg-[#f8fafc] text-[#64748b]">
                <tr>
                  <th className="px-4 py-3 font-medium">Khách hàng</th>
                  <th className="px-4 py-3 font-medium">Email / SĐT</th>
                  <th className="px-4 py-3 text-right font-medium">Sai MK</th>
                  <th className="px-4 py-3 font-medium">Đăng nhập cuối</th>
                  <th className="px-4 py-3 font-medium">Trạng thái</th>
                  <th className="px-4 py-3 text-right font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/6">
                {items.map((c) => {
                  const isTempLocked = Boolean(
                    c.lockedUntil && new Date(c.lockedUntil).getTime() > Date.now(),
                  );
                  const meta =
                    c.status === 'ACTIVE' && isTempLocked
                      ? { label: 'Khóa tạm thời', tone: 'warn' }
                      : ACCOUNT_STATUS_META[c.status] || ACCOUNT_STATUS_META.ACTIVE;
                  return (
                    <tr key={c.id} className="hover:bg-[#f8fafc]">
                      <td className="px-4 py-3 font-medium text-[#0f172a]">{c.fullName}</td>
                      <td className="px-4 py-3">
                        <p className="text-[#0f172a]">{c.email}</p>
                        <p className="font-mono-code text-[12px] text-[#64748b]">
                          {c.phone || '—'}
                        </p>
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right text-[#475569]">
                        {c.failedLoginCount ?? 0}
                      </td>
                      <td className="tabular-nums px-4 py-3 text-[#64748b]">
                        {formatDateTime(c.lastLoginAt)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge label={meta.label} tone={meta.tone} />
                        {isTempLocked && (
                          <p className="tabular-nums mt-1 text-[11px] text-[#b45309]">
                            Đến {formatDateTime(c.lockedUntil)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {c.status === 'ACTIVE' && !isTempLocked ? (
                          <Button
                            variant="dangerOutline"
                            size="sm"
                            onClick={() => setActionModal({ type: 'lock', customer: c })}
                          >
                            <Lock className="h-3.5 w-3.5" />
                            Khóa
                          </Button>
                        ) : (
                          <Button
                            variant="subtle"
                            size="sm"
                            onClick={() => setActionModal({ type: 'unlock', customer: c })}
                          >
                            <Unlock className="h-3.5 w-3.5" />
                            Mở khóa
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

      <ConfirmDialog
        open={Boolean(actionModal.customer)}
        onClose={() => setActionModal({ type: null, customer: null })}
        onConfirm={handleConfirmAction}
        loading={busy}
        variant={actionModal.type === 'lock' ? 'danger' : 'primary'}
        title={
          actionModal.type === 'lock'
            ? `Khóa tài khoản ${actionModal.customer?.fullName || ''}`
            : `Mở khóa tài khoản ${actionModal.customer?.fullName || ''}`
        }
        message={
          actionModal.type === 'lock'
            ? 'Khách hàng bị khóa sẽ bị thu hồi phiên truy cập và không thể đăng nhập cho đến khi được mở khóa.'
            : 'Tài khoản sẽ hoạt động bình thường trở lại và đặt lại bộ đếm đăng nhập sai.'
        }
        confirmText={actionModal.type === 'lock' ? 'Khóa tài khoản' : 'Mở khóa'}
        reasonLabel={actionModal.type === 'lock' ? 'Lý do khóa (tùy chọn)' : undefined}
        reasonPlaceholder="Ví dụ: Vi phạm chính sách đặt đơn..."
        reasonMaxLength={255}
      />
    </div>
  );
}

