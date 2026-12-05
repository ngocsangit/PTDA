import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FileText, ShoppingCart } from 'lucide-react';
import { cartApi } from '../api/cartApi';
import { useAuth } from '../hooks/useAuth';
import { Button } from './Button';
import { MedicineImage } from './MedicineImage';
import { useToast } from './Toast';
import { formatCurrency } from '../utils/format';

export function MedicineCard({ medicine }) {
  const { isAuthenticated, isAdmin, setCart } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [adding, setAdding] = useState(false);

  const outOfStock = !medicine.inStock || medicine.stockQuantity <= 0;
  const lowStock = !outOfStock && medicine.stockQuantity <= 10;

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      toast.info('Vui lòng đăng nhập tài khoản khách hàng để thêm thuốc vào giỏ');
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    if (isAdmin) {
      toast.info('Tài khoản quản trị viên không thể đặt mua hàng');
      return;
    }
    setAdding(true);
    try {
      const updatedCart = await cartApi.addItem({ medicineId: medicine.id, quantity: 1 });
      setCart(updatedCart);
      toast.success(`Đã thêm "${medicine.name}" vào giỏ hàng`);
    } catch (err) {
      toast.error(err.message || 'Không thể thêm vào giỏ hàng');
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="ui-transition group flex h-full flex-col rounded-xl border border-slate-900/8 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-[#0052cc]/25 hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
      <Link
        to={`/medicines/${medicine.id}`}
        className="relative mb-3 block aspect-[4/3] overflow-hidden rounded-lg border border-slate-900/6 bg-[#f8fafc]"
      >
        <MedicineImage
          imageUrl={medicine.imageUrl}
          code={medicine.code}
          name={medicine.name}
          unit={medicine.unit}
          categoryCode={medicine.category?.code}
          isPrescription={medicine.isPrescription}
          className="h-full w-full"
        />

        <div className="absolute top-2 left-2 flex flex-wrap gap-1.5">
          {medicine.isPrescription && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#dc2626]/20 bg-white/95 px-2 py-0.5 text-[11px] font-medium text-[#dc2626]">
              <FileText className="h-3 w-3" strokeWidth={1.75} />
              Kê đơn
            </span>
          )}
          {outOfStock && (
            <span className="inline-flex items-center rounded-md border border-slate-900/12 bg-white/95 px-2 py-0.5 text-[11px] font-medium text-[#475569]">
              Hết hàng
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col">
        <div className="mb-1 flex items-center justify-between gap-2 text-[12px] text-[#64748b]">
          <span className="truncate">{medicine.category?.name || 'Dược phẩm'}</span>
          <span className="font-mono-code shrink-0 text-[11px] text-[#64748b]">{medicine.code}</span>
        </div>

        <Link
          to={`/medicines/${medicine.id}`}
          className="ui-transition line-clamp-2 min-h-[40px] text-[14px] leading-5 font-medium text-[#0f172a] group-hover:text-[#0052cc]"
        >
          {medicine.name}
        </Link>

        <p className="mt-1 truncate text-[12px] text-[#64748b]">
          {medicine.activeIngredient}
          {medicine.brand?.name ? ` · ${medicine.brand.name}` : ''}
        </p>

        <div className="mt-auto pt-3">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1">
              <span className="tabular-nums text-[16px] font-semibold text-[#0052cc]">
                {formatCurrency(medicine.price)}
              </span>
              <span className="text-[12px] text-[#64748b]">/ {medicine.unit}</span>
            </div>
            <span
              className={`tabular-nums text-[11px] font-medium ${
                outOfStock
                  ? 'text-[#64748b]'
                  : lowStock
                    ? 'text-[#b45309]'
                    : 'text-[#0e8a4d]'
              }`}
            >
              {outOfStock ? 'Tạm hết' : `Còn ${medicine.stockQuantity}`}
            </span>
          </div>

          {outOfStock ? (
            <Link to={`/medicines/${medicine.id}`} className="block">
              <Button variant="secondary" size="md" className="w-full">
                Xem thông tin
              </Button>
            </Link>
          ) : (
            <Button
              variant="primary"
              size="md"
              className="w-full"
              loading={adding}
              disabled={isAdmin}
              onClick={handleAddToCart}
            >
              <ShoppingCart className="h-4 w-4" strokeWidth={1.6} />
              Thêm vào giỏ
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

export default MedicineCard;
