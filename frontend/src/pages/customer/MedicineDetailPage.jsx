import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  MessageCircleQuestion,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
} from 'lucide-react';
import { cartApi } from '../../api/cartApi';
import { medicineApi } from '../../api/medicineApi';
import { Button } from '../../components/Button';
import { EmptyState, Loading, StatusBadge } from '../../components/Loading';
import { MedicineImage } from '../../components/MedicineImage';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../hooks/useAuth';
import { formatCurrency } from '../../utils/format';
import { SEED_MEDICINES } from '../../mocks/seedCatalog';

export default function MedicineDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, isAdmin, setCart } = useAuth();
  const toast = useToast();

  const [medicine, setMedicine] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    medicineApi
      .getPublicDetail(id)
      .then((data) => {
        if (active) {
          setMedicine(data);
          setQuantity(1);
        }
      })
      .catch((err) => {
        if (active) {
          if (!err?.status || err.status >= 500) {
            const found = SEED_MEDICINES.find((m) => String(m.id) === String(id));
            if (found) {
              setMedicine(found);
              setQuantity(1);
              return;
            }
          }
          setNotFound(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <Loading fullPage label="Đang tải thông tin thuốc..." />;

  if (notFound || !medicine) {
    return (
      <div className="mx-auto max-w-[960px] px-4 py-12 sm:px-6">
        <EmptyState
          title="Không tìm thấy sản phẩm"
          description="Thuốc không tồn tại hoặc hiện đã ngừng hiển thị trên hệ thống."
          action={
            <Link to="/medicines">
              <Button variant="secondary">Quay lại danh sách thuốc</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const maxAllowed = Math.min(10, Math.max(0, medicine.stockQuantity));
  const outOfStock = !medicine.inStock || medicine.stockQuantity <= 0;

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      toast.info('Vui lòng đăng nhập tài khoản khách hàng để thêm thuốc vào giỏ');
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    if (isAdmin) {
      toast.info('Tài khoản quản trị viên không dùng giỏ hàng');
      return;
    }
    setAdding(true);
    try {
      const updatedCart = await cartApi.addItem({ medicineId: medicine.id, quantity });
      setCart(updatedCart);
      toast.success(`Đã thêm ${quantity} ${medicine.unit.toLowerCase()} "${medicine.name}" vào giỏ`);
    } catch (err) {
      toast.error(err.message || 'Không thể thêm vào giỏ hàng');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
      <div className="mb-4 flex items-center gap-2 text-[13px] text-[#64748b]">
        <Link to="/medicines" className="ui-transition inline-flex items-center gap-1 hover:text-[#0052cc]">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Danh mục thuốc</span>
        </Link>
        <span>/</span>
        {medicine.category && (
          <>
            <Link
              to={`/medicines?categoryId=${medicine.category.id}`}
              className="ui-transition hover:text-[#0052cc]"
            >
              {medicine.category.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="truncate font-medium text-[#0f172a]">{medicine.name}</span>
      </div>

      <div className="grid gap-6 rounded-2xl border border-slate-900/8 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-7 lg:grid-cols-12">
        {/* Ảnh sản phẩm */}
        <div className="lg:col-span-5">
          <div className="aspect-[4/3] overflow-hidden rounded-xl border border-slate-900/8 bg-[#f8fafc]">
            <MedicineImage
              imageUrl={medicine.imageUrl}
              code={medicine.code}
              name={medicine.name}
              unit={medicine.unit}
              categoryCode={medicine.category?.code}
              isPrescription={medicine.isPrescription}
              className="h-full w-full"
            />
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-slate-900/8 bg-[#f8fafc] px-3.5 py-2.5 text-[12px] text-[#475569]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#0e8a4d]" strokeWidth={1.6} />
            <span>Tồn kho khả dụng được tính theo lô còn hạn sử dụng (FEFO).</span>
          </div>
        </div>

        {/* Thông tin chính */}
        <div className="flex flex-col lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-code rounded-md bg-[#eef2f7] px-2 py-0.5 text-[12px] font-medium text-[#475569]">
              {medicine.code}
            </span>
            {medicine.isPrescription ? (
              <StatusBadge label="Thuốc kê đơn (cần ảnh đơn thuốc)" tone="danger" />
            ) : (
              <StatusBadge label="Thuốc không kê đơn" tone="success" />
            )}
            {outOfStock ? (
              <StatusBadge label="Hết hàng" tone="neutral" />
            ) : (
              <StatusBadge label={`Còn ${medicine.stockQuantity} ${medicine.unit.toLowerCase()}`} tone="blue" />
            )}
          </div>

          <h1 className="mt-3 text-[24px] leading-[1.25] font-semibold text-[#0f172a] sm:text-[28px]">
            {medicine.name}
          </h1>

          <div className="mt-4 flex items-baseline gap-2 border-y border-slate-900/8 py-4">
            <span className="tabular-nums text-[28px] font-semibold text-[#0052cc]">
              {formatCurrency(medicine.price)}
            </span>
            <span className="text-[14px] text-[#64748b]">/ {medicine.unit}</span>
          </div>

          <dl className="mt-4 grid gap-3 text-[14px] sm:grid-cols-2">
            <div>
              <dt className="text-[12px] text-[#64748b]">Hoạt chất chính</dt>
              <dd className="mt-0.5 font-medium text-[#0f172a]">{medicine.activeIngredient}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-[#64748b]">Thương hiệu</dt>
              <dd className="mt-0.5 font-medium text-[#0f172a]">
                {medicine.brand ? `${medicine.brand.name} (${medicine.brand.country})` : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] text-[#64748b]">Nhóm thuốc</dt>
              <dd className="mt-0.5 font-medium text-[#0f172a]">{medicine.category?.name || '—'}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-[#64748b]">Đơn vị đóng gói</dt>
              <dd className="mt-0.5 font-medium text-[#0f172a]">{medicine.unit}</dd>
            </div>
          </dl>

          {medicine.isPrescription && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#dc2626]/20 bg-[#fef2f2] p-3.5 text-[13px] text-[#991b1b]">
              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#dc2626]" strokeWidth={1.75} />
              <span>
                Sản phẩm thuộc danh mục thuốc kê đơn. Sau khi đặt hàng, bạn cần tải ảnh đơn thuốc hợp lệ trên trang Chi tiết đơn hàng để quản trị viên duyệt trước khi giao.
              </span>
            </div>
          )}

          {/* Chọn số lượng & Mua hàng */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {!outOfStock && !isAdmin && (
              <div className="inline-flex h-11 items-center rounded-lg border border-slate-900/14 bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  className="ui-transition flex h-full w-10 items-center justify-center text-[#475569] hover:bg-[#eef2f7] disabled:opacity-40"
                  aria-label="Giảm số lượng"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="tabular-nums w-12 text-center text-[14px] font-semibold text-[#0f172a]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxAllowed, q + 1))}
                  disabled={quantity >= maxAllowed}
                  className="ui-transition flex h-full w-10 items-center justify-center text-[#475569] hover:bg-[#eef2f7] disabled:opacity-40"
                  aria-label="Tăng số lượng"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            )}

            <Button
              size="lg"
              disabled={outOfStock || isAdmin}
              loading={adding}
              onClick={handleAddToCart}
              className="flex-1 sm:flex-none sm:px-7"
            >
              <ShoppingCart className="h-4 w-4" strokeWidth={1.6} />
              <span>{outOfStock ? 'Sản phẩm tạm hết hàng' : 'Thêm vào giỏ hàng'}</span>
            </Button>

            <Link to={`/consultation?medicineId=${medicine.id}`}>
              <Button variant="secondary" size="lg">
                <MessageCircleQuestion className="h-4 w-4 text-[#0052cc]" strokeWidth={1.6} />
                <span>Hỏi dược sĩ</span>
              </Button>
            </Link>
          </div>
          {!outOfStock && (
            <p className="mt-2 text-[12px] text-[#64748b]">
              Tối đa 10 sản phẩm mỗi loại trong một giỏ hàng (theo quy định đặt thuốc trực tuyến)
            </p>
          )}
        </div>
      </div>

      {/* Thông tin chuyên môn chi tiết */}
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <section className="rounded-xl border border-slate-900/8 bg-white p-5">
          <h2 className="text-[16px] font-semibold text-[#0f172a]">Thành phần</h2>
          <p className="mt-2 text-[14px] leading-6 whitespace-pre-line text-[#475569]">{medicine.ingredients}</p>
        </section>

        <section className="rounded-xl border border-slate-900/8 bg-white p-5">
          <h2 className="text-[16px] font-semibold text-[#0f172a]">Công dụng</h2>
          <p className="mt-2 text-[14px] leading-6 whitespace-pre-line text-[#475569]">{medicine.usage}</p>
        </section>

        <section className="rounded-xl border border-slate-900/8 bg-white p-5">
          <h2 className="flex items-center gap-2 text-[16px] font-semibold text-[#0f172a]">
            <CheckCircle2 className="h-4 w-4 text-[#0e8a4d]" strokeWidth={1.75} />
            <span>Liều dùng tham khảo</span>
          </h2>
          <p className="mt-2 text-[14px] leading-6 whitespace-pre-line text-[#475569]">{medicine.dosage}</p>
        </section>

        <section className="rounded-xl border border-slate-900/8 bg-white p-5">
          <h2 className="flex items-center gap-2 text-[16px] font-semibold text-[#0f172a]">
            <AlertTriangle className="h-4 w-4 text-[#b45309]" strokeWidth={1.75} />
            <span>Lưu ý khi sử dụng</span>
          </h2>
          <p className="mt-2 text-[14px] leading-6 whitespace-pre-line text-[#475569]">
            {medicine.notes || 'Đọc kỹ hướng dẫn sử dụng trước khi dùng.'}
          </p>
        </section>
      </div>
    </div>
  );
}
