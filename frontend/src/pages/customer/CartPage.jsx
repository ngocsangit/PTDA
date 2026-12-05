import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, FileText, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { cartApi } from '../../api/cartApi';
import { Button } from '../../components/Button';
import { EmptyState, Loading, StatusBadge } from '../../components/Loading';
import { MedicineImage } from '../../components/MedicineImage';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../hooks/useAuth';
import { formatCurrency } from '../../utils/format';

export default function CartPage() {
  const { setCart } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [cartData, setCartData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyItemId, setBusyItemId] = useState(null);

  const loadCart = async () => {
    setLoading(true);
    try {
      const data = await cartApi.getCart();
      setCartData(data);
      setCart(data);
    } catch (err) {
      toast.error(err.message || 'Không tải được giỏ hàng');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
  }, []);

  const handleQuantityChange = async (item, nextQty) => {
    const maxAllowed = Math.min(10, item.stockQuantity);
    if (nextQty < 1 || nextQty > maxAllowed) return;
    setBusyItemId(item.id);
    try {
      const updated = await cartApi.updateItemQuantity(item.id, nextQty);
      setCartData(updated);
      setCart(updated);
    } catch (err) {
      toast.error(err.message || 'Không cập nhật được số lượng');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemoveItem = async (item) => {
    setBusyItemId(item.id);
    try {
      await cartApi.removeItem(item.id);
      const updated = await cartApi.getCart();
      setCartData(updated);
      setCart(updated);
      toast.info(`Đã xóa "${item.medicine?.name}" khỏi giỏ`);
    } catch (err) {
      toast.error(err.message || 'Không thể xóa sản phẩm');
    } finally {
      setBusyItemId(null);
    }
  };

  if (loading) return <Loading fullPage label="Đang tải giỏ hàng..." />;

  const items = cartData?.items || [];
  const hasUnavailable = items.some((item) => !item.isAvailable);

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
      <div className="mb-5 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-[#0f172a]">Giỏ hàng</h1>
          <p className="mt-1 text-[13px] text-[#64748b]">
            Giỏ hàng được lưu đồng bộ theo tài khoản, tối đa 10 sản phẩm mỗi loại thuốc
          </p>
        </div>
        <Link to="/medicines">
          <Button variant="secondary" size="sm">
            Tiếp tục mua thuốc
          </Button>
        </Link>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="Giỏ hàng đang trống"
          description="Tìm kiếm thuốc không kê đơn hoặc thuốc kê đơn trong danh mục để thêm vào giỏ."
          action={
            <Link to="/medicines">
              <Button>Khám phá danh mục thuốc</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Danh sách sản phẩm */}
          <div className="space-y-3 lg:col-span-8">
            {items.map((item) => {
              const med = item.medicine || {};
              const maxAllowed = Math.min(10, Math.max(1, item.stockQuantity));
              const isBusy = busyItemId === item.id;

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-4 rounded-xl border border-slate-900/8 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center"
                >
                  <Link
                    to={`/medicines/${item.medicineId}`}
                    className="h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-900/8 bg-[#f8fafc]"
                  >
                    <MedicineImage
                      imageUrl={med.imageUrl}
                      code={med.code}
                      name={med.name}
                      unit={med.unit}
                      categoryCode={med.category?.code}
                      isPrescription={med.isPrescription}
                      className="h-full w-full"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-code text-[11px] text-[#64748b]">{med.code}</span>
                      {med.isPrescription && <StatusBadge label="Thuốc kê đơn" tone="danger" />}
                      {!item.isAvailable && (
                        <StatusBadge
                          label={
                            med.isHidden
                              ? 'Ngừng kinh doanh'
                              : med.category?.isVisible === false
                                ? 'Danh mục tạm ẩn'
                                : item.stockQuantity <= 0
                                  ? 'Hết hàng'
                                  : `Chỉ còn ${item.stockQuantity}`
                          }
                          tone="warn"
                        />
                      )}
                    </div>

                    <Link
                      to={`/medicines/${item.medicineId}`}
                      className="ui-transition mt-1 block text-[15px] font-medium text-[#0f172a] hover:text-[#0052cc]"
                    >
                      {med.name}
                    </Link>

                    <div className="mt-1 flex items-center gap-2 text-[13px] text-[#64748b]">
                      <span className="tabular-nums font-medium text-[#0f172a]">
                        {formatCurrency(item.unitPrice)}
                      </span>
                      <span>/ {med.unit}</span>
                      <span>·</span>
                      <span className="tabular-nums">Tồn: {item.stockQuantity}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="inline-flex h-9 items-center rounded-lg border border-slate-900/12 bg-white">
                      <button
                        type="button"
                        disabled={isBusy || item.quantity <= 1}
                        onClick={() => handleQuantityChange(item, item.quantity - 1)}
                        className="ui-transition flex h-full w-8 items-center justify-center text-[#475569] hover:bg-[#eef2f7] disabled:opacity-40"
                        aria-label="Giảm số lượng"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="tabular-nums w-9 text-center text-[13px] font-semibold text-[#0f172a]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={isBusy || item.quantity >= maxAllowed}
                        onClick={() => handleQuantityChange(item, item.quantity + 1)}
                        className="ui-transition flex h-full w-8 items-center justify-center text-[#475569] hover:bg-[#eef2f7] disabled:opacity-40"
                        aria-label="Tăng số lượng"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="min-w-[96px] text-right">
                      <p className="tabular-nums text-[15px] font-semibold text-[#0052cc]">
                        {formatCurrency(item.lineTotal)}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRemoveItem(item)}
                      className="ui-transition rounded-lg p-2 text-[#64748b] hover:bg-[#fef2f2] hover:text-[#dc2626] disabled:opacity-40"
                      aria-label="Xóa sản phẩm"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Cột tóm tắt đơn hàng */}
          <aside className="h-fit rounded-xl border border-slate-900/8 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-4">
            <h2 className="text-[16px] font-semibold text-[#0f172a]">Tóm tắt giỏ hàng</h2>

            <dl className="mt-4 space-y-2.5 border-b border-slate-900/8 pb-4 text-[14px]">
              <div className="flex justify-between">
                <dt className="text-[#64748b]">Số mặt hàng</dt>
                <dd className="tabular-nums font-medium text-[#0f172a]">{cartData.totalItems} loại</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748b]">Tổng số lượng</dt>
                <dd className="tabular-nums font-medium text-[#0f172a]">{cartData.totalQuantity} sản phẩm</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748b]">Tạm tính tiền hàng</dt>
                <dd className="tabular-nums font-semibold text-[#0f172a]">
                  {formatCurrency(cartData.subtotalAmount)}
                </dd>
              </div>
            </dl>

            {cartData.requiresPrescription && (
              <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] p-3 text-[12px] leading-5 text-[#991b1b]">
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#dc2626]" strokeWidth={1.75} />
                <span>
                  Giỏ hàng có thuốc kê đơn. Sau khi đặt hàng, bạn cần tải ảnh đơn thuốc tại trang Chi tiết đơn hàng để dược sĩ duyệt.
                </span>
              </div>
            )}

            {hasUnavailable && (
              <div className="mt-4 rounded-lg border border-[#b45309]/25 bg-[#fffbeb] p-3 text-[12px] text-[#b45309]">
                Có sản phẩm vượt quá tồn kho hoặc ngừng kinh doanh. Vui lòng điều chỉnh hoặc xóa khỏi giỏ trước khi đặt hàng.
              </div>
            )}

            <Button
              size="lg"
              className="mt-5 w-full"
              disabled={hasUnavailable}
              onClick={() => navigate('/checkout')}
            >
              <span>Tiến hành đặt hàng</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Button>
          </aside>
        </div>
      )}
    </div>
  );
}
