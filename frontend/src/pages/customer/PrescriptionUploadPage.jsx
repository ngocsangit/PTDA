import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, FileCheck2, ImagePlus, ShieldCheck, Upload } from 'lucide-react';
import { orderApi } from '../../api/orderApi';
import { prescriptionApi } from '../../api/prescriptionApi';
import { Button } from '../../components/Button';
import { EmptyState, Loading, StatusBadge } from '../../components/Loading';
import { useToast } from '../../components/Toast';
import { PRESCRIPTION_STATUS_META } from '../../utils/format';

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png'];

export default function PrescriptionUploadPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    orderApi
      .getMyDetail(id)
      .then((data) => {
        if (active) setOrder(data);
      })
      .catch(() => {
        if (active) setOrder(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error('Chỉ chấp nhận ảnh định dạng JPG hoặc PNG');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      toast.error('Dung lượng ảnh tối đa 5MB');
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error('Vui lòng chọn tệp ảnh đơn thuốc');
      return;
    }
    setUploading(true);
    try {
      await prescriptionApi.upload(order.id, selectedFile);
      toast.success('Đã tải ảnh đơn thuốc lên, đang chờ quản trị viên duyệt');
      navigate(`/orders/${order.id}`);
    } catch (err) {
      toast.error(err.message || 'Tải ảnh đơn thuốc thất bại');
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <Loading fullPage label="Đang kiểm tra đơn hàng..." />;

  if (!order) {
    return (
      <div className="mx-auto max-w-[800px] px-4 py-12 sm:px-6">
        <EmptyState
          title="Không tìm thấy đơn hàng"
          action={
            <Link to="/orders">
              <Button variant="secondary">Quay lại lịch sử đơn hàng</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const rxMeta = order.prescription ? PRESCRIPTION_STATUS_META[order.prescription.status] : null;
  const blockedReason = !order.requiresPrescription
    ? 'Đơn hàng này không chứa thuốc kê đơn.'
    : order.status !== 'PENDING'
      ? 'Chỉ có thể tải ảnh đơn thuốc khi đơn hàng đang ở trạng thái Chờ xác nhận (PENDING).'
      : order.prescription?.status === 'APPROVED'
        ? 'Ảnh đơn thuốc của đơn hàng này đã được duyệt.'
        : null;

  return (
    <div className="mx-auto max-w-[820px] px-4 py-6 sm:px-6">
      <div className="mb-4">
        <Link
          to={`/orders/${order.id}`}
          className="ui-transition inline-flex items-center gap-1.5 text-[13px] text-[#64748b] hover:text-[#0052cc]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Quay lại đơn {order.orderCode}</span>
        </Link>
      </div>

      <div className="rounded-2xl border border-slate-900/8 bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-900/8 pb-4">
          <div>
            <h1 className="text-[22px] font-semibold text-[#0f172a]">Tải ảnh đơn thuốc bác sĩ</h1>
            <p className="mt-1 text-[13px] text-[#64748b]">
              Đơn hàng <span className="font-mono-code font-medium text-[#0f172a]">{order.orderCode}</span>
            </p>
          </div>
          {rxMeta && <StatusBadge label={rxMeta.label} tone={rxMeta.tone} />}
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-[#f2f7ff] p-3.5 text-[13px] text-[#003a8c]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0052cc]" strokeWidth={1.75} />
          <span>
            Ảnh đơn thuốc được lưu ở vùng lưu trữ riêng tư của máy chủ, chỉ chủ đơn và quản trị viên có quyền xem. Hỗ trợ JPG/PNG, tối đa 5MB.
          </span>
        </div>

        {order.prescription?.status === 'REJECTED' && order.prescription.rejectionReason && (
          <div className="mt-4 rounded-xl border border-[#dc2626]/20 bg-[#fef2f2] p-3.5 text-[13px] text-[#991b1b]">
            <span className="font-semibold">Đơn thuốc trước đó bị từ chối:</span>{' '}
            {order.prescription.rejectionReason}
          </div>
        )}

        {/* Các thuốc kê đơn trong đơn */}
        <div className="mt-5">
          <h2 className="mb-2 text-[14px] font-semibold text-[#0f172a]">Thuốc cần đơn trong đơn hàng</h2>
          <ul className="space-y-1.5 rounded-xl border border-slate-900/8 bg-[#f8fafc] p-3.5 text-[13px]">
            {(order.items || [])
              .filter((item) => item.medicine?.isPrescription)
              .map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2">
                  <span className="font-medium text-[#0f172a]">{item.medicineName}</span>
                  <span className="tabular-nums text-[#64748b]">Số lượng: {item.quantity}</span>
                </li>
              ))}
          </ul>
        </div>

        {blockedReason ? (
          <div className="mt-6 rounded-xl border border-slate-900/10 bg-[#f8fafc] p-5 text-center">
            <FileCheck2 className="mx-auto h-7 w-7 text-[#0e8a4d]" strokeWidth={1.6} />
            <p className="mt-2 text-[14px] font-medium text-[#0f172a]">{blockedReason}</p>
            <div className="mt-4">
              <Link to={`/orders/${order.id}`}>
                <Button variant="secondary">Quay về chi tiết đơn</Button>
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleUpload} className="mt-6 space-y-5">
            <label className="ui-transition flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#0052cc]/25 bg-[#f8fafc] p-6 text-center hover:border-[#0052cc]/50 hover:bg-[#f2f7ff]">
              <input
                type="file"
                accept="image/jpeg,image/png"
                onChange={handleFileChange}
                className="sr-only"
              />
              {previewUrl ? (
                <div className="space-y-3">
                  <img
                    src={previewUrl}
                    alt="Xem trước đơn thuốc"
                    className="mx-auto max-h-64 rounded-lg border border-slate-900/10 object-contain"
                  />
                  <p className="text-[13px] font-medium text-[#0052cc]">
                    {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB) — Nhấn để đổi ảnh khác
                  </p>
                </div>
              ) : (
                <>
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#e8f1ff] text-[#0052cc]">
                    <ImagePlus className="h-5 w-5" strokeWidth={1.6} />
                  </div>
                  <p className="text-[14px] font-medium text-[#0f172a]">
                    Chọn ảnh chụp hoặc bản scan đơn thuốc
                  </p>
                  <p className="mt-1 text-[12px] text-[#64748b]">
                    Chụp rõ tên bệnh nhân, tên thuốc và chữ ký bác sĩ (JPG, PNG · Tối đa 5MB)
                  </p>
                </>
              )}
            </label>

            <div className="flex justify-end gap-3">
              <Link to={`/orders/${order.id}`}>
                <Button variant="secondary">Hủy</Button>
              </Link>
              <Button type="submit" loading={uploading} disabled={!selectedFile}>
                <Upload className="h-4 w-4" />
                Gửi ảnh đơn thuốc
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
