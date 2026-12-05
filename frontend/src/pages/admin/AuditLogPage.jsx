import { useCallback, useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import { auditApi } from '../../api/auditApi';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Loading } from '../../components/Loading';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { useToast } from '../../components/Toast';
import { formatDateTime } from '../../utils/format';

export default function AuditLogPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [action, setAction] = useState('');
  const [targetType, setTargetType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);

  const [selectedLog, setSelectedLog] = useState(null);

  const loadLogs = useCallback(async () => {
    if (from && to && from > to) {
      toast.error('Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc');
      return;
    }
    setLoading(true);
    try {
      const data = await auditApi.listAdmin({
        page,
        limit: 20,
        ...(action.trim() ? { action: action.trim() } : {}),
        ...(targetType.trim() ? { targetType: targetType.trim() } : {}),
        ...(from ? { from } : {}),
        ...(to ? { to } : {}),
      });
      setItems(data?.items || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      toast.error(err.message || 'Không tải được nhật ký thao tác');
    } finally {
      setLoading(false);
    }
  }, [page, action, targetType, from, to, toast]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#0f172a]">
          Nhật ký thao tác hệ thống
        </h1>
        <p className="mt-1 text-[13px] text-[#64748b]">
          Theo dõi lịch sử các tác vụ quan trọng (cập nhật giá thuốc, duyệt đơn, khóa tài khoản...)
        </p>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-900/8 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          label="Hành động"
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          placeholder="Ví dụ: UPDATE_MEDICINE_PRICE"
        />
        <Input
          label="Đối tượng"
          value={targetType}
          onChange={(e) => {
            setTargetType(e.target.value);
            setPage(1);
          }}
          placeholder="Ví dụ: thuoc, don_hang"
        />
        <Input
          label="Từ ngày"
          type="date"
          value={from}
          onChange={(e) => {
            setFrom(e.target.value);
            setPage(1);
          }}
        />
        <Input
          label="Đến ngày"
          type="date"
          value={to}
          onChange={(e) => {
            setTo(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {loading ? (
        <Loading label="Đang tải nhật ký..." />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-slate-900/8 bg-white">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-slate-900/8 bg-[#f8fafc] text-[#64748b]">
                <tr>
                  <th className="px-4 py-3 font-medium">Thời gian</th>
                  <th className="px-4 py-3 font-medium">Người thực hiện</th>
                  <th className="px-4 py-3 font-medium">Hành động</th>
                  <th className="px-4 py-3 font-medium">Đối tượng</th>
                  <th className="px-4 py-3 font-medium">IP</th>
                  <th className="px-4 py-3 text-right font-medium">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/6">
                {items.map((log) => (
                  <tr key={log.id} className="hover:bg-[#f8fafc]">
                    <td className="tabular-nums px-4 py-3 text-[#64748b]">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      {log.user ? (
                        <>
                          <p className="font-medium text-[#0f172a]">{log.user.fullName}</p>
                          <p className="text-[12px] text-[#64748b]">{log.user.email}</p>
                        </>
                      ) : (
                        <span className="text-[#64748b]">Hệ thống</span>
                      )}
                    </td>
                    <td className="font-mono-code px-4 py-3 text-[12px] font-medium text-[#0052cc]">
                      {log.action}
                    </td>
                    <td className="font-mono-code px-4 py-3 text-[12px] text-[#475569]">
                      {log.targetType}
                      {log.targetId ? ` #${log.targetId}` : ''}
                    </td>
                    <td className="font-mono-code px-4 py-3 text-[12px] text-[#64748b]">
                      {log.ipAddress || '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="sm" onClick={() => setSelectedLog(log)}>
                        <Eye className="h-3.5 w-3.5" />
                        Dữ liệu
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      <Modal
        open={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={`Nhật ký #${selectedLog?.id || ''} · ${selectedLog?.action || ''}`}
        size="lg"
      >
        {selectedLog && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="mb-2 text-[13px] font-semibold text-[#0f172a]">Giá trị cũ</h3>
              <pre className="font-mono-code max-h-72 overflow-auto rounded-lg border border-slate-900/10 bg-[#f8fafc] p-3 text-[12px] text-[#334155]">
                {selectedLog.oldValue ? JSON.stringify(selectedLog.oldValue, null, 2) : 'null'}
              </pre>
            </div>
            <div>
              <h3 className="mb-2 text-[13px] font-semibold text-[#0f172a]">Giá trị mới</h3>
              <pre className="font-mono-code max-h-72 overflow-auto rounded-lg border border-slate-900/10 bg-[#f8fafc] p-3 text-[12px] text-[#334155]">
                {selectedLog.newValue ? JSON.stringify(selectedLog.newValue, null, 2) : 'null'}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
