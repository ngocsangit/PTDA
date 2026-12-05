import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  FileText,
  LocateFixed,
  MapPin,
  Phone,
  Plus,
  ShoppingBag,
  TicketPercent,
  Truck,
} from 'lucide-react';
import { accountApi } from '../../api/accountApi';
import { cartApi } from '../../api/cartApi';
import { orderApi } from '../../api/orderApi';
import { paymentApi } from '../../api/paymentApi';
import { pharmacyApi } from '../../api/pharmacyApi';
import { promotionApi } from '../../api/promotionApi';
import { Button } from '../../components/Button';
import { Input, Select, Textarea } from '../../components/Input';
import { EmptyState, Loading, StatusBadge } from '../../components/Loading';
import { Modal } from '../../components/Modal';
import { PharmacyMap } from '../../components/PharmacyMap';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../hooks/useAuth';
import { ADDRESS_AREA_META, formatCurrency } from '../../utils/format';
import { buildGoogleMapsDirectionsUrl, formatDistance, geocodeAddress } from '../../utils/googleMaps';

const EMPTY_ADDRESS = {
  recipientName: '',
  phone: '',
  streetAddress: '',
  ward: '',
  district: '',
  city: 'Hà Nội',
  area: 'NOI_THANH',
  isDefault: true,
};

export default function CheckoutPage() {
  const { refreshCart } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialPickupId = searchParams.get('pickupPharmacyId') || '';

  const [cartData, setCartData] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [deliveryMethod, setDeliveryMethod] = useState(() =>
    searchParams.get('pickupPharmacyId') ? 'PICKUP' : 'DELIVERY',
  );
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [pickupInfo, setPickupInfo] = useState({
    recipientName: '',
    recipientPhone: '',
  });
  const [pharmacies, setPharmacies] = useState([]);
  const [regions, setRegions] = useState({ provinces: [], districtsByProvince: {} });
  const [pickupProvince, setPickupProvince] = useState('');
  const [selectedPharmacyId, setSelectedPharmacyId] = useState('');
  const [userGpsLocation, setUserGpsLocation] = useState(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const [stockCheck, setStockCheck] = useState({ loading: false, data: null, error: '' });
  const [deliveryNearest, setDeliveryNearest] = useState({
    loading: false,
    pharmacies: [],
    centerPoint: null,
    showMap: false,
  });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [notes, setNotes] = useState('');

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState('');
  const [validatingPromo, setValidatingPromo] = useState(false);

  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [newAddress, setNewAddress] = useState(EMPTY_ADDRESS);
  const [savingAddr, setSavingAddr] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      try {
        const [cart, addrList, profile, pharmacyPage, regionData] = await Promise.all([
          cartApi.getCart(),
          accountApi.listAddresses(),
          accountApi.getMe(),
          pharmacyApi.list({ limit: 50 }).catch(() => ({ items: [] })),
          pharmacyApi.getRegions().catch(() => ({ provinces: [], districtsByProvince: {} })),
        ]);
        if (!active) return;
        setCartData(cart);
        const list = Array.isArray(addrList) ? addrList : [];
        setAddresses(list);
        const defaultAddr = list.find((a) => a.isDefault) || list[0];
        if (defaultAddr) setSelectedAddressId(String(defaultAddr.id));

        const pharmacyItems = pharmacyPage?.items || [];
        setPharmacies(pharmacyItems);
        setRegions(regionData || { provinces: [], districtsByProvince: {} });
        const matchedInitial =
          initialPickupId &&
          pharmacyItems.find((item) => String(item.id) === String(initialPickupId));
        const chosenPharmacy = matchedInitial || pharmacyItems[0];
        if (chosenPharmacy) {
          setSelectedPharmacyId(String(chosenPharmacy.id));
        }

        setPickupInfo((prev) => ({
          ...prev,
          recipientName: profile?.fullName || '',
          recipientPhone: profile?.phone || '',
        }));
      } catch (err) {
        toast.error(err.message || 'Không tải được dữ liệu thanh toán');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [toast]);

  const selectedAddress = useMemo(
    () => addresses.find((a) => String(a.id) === String(selectedAddressId)) || null,
    [addresses, selectedAddressId],
  );

  const selectedPickupPharmacy = useMemo(
    () => pharmacies.find((p) => String(p.id) === String(selectedPharmacyId)) || null,
    [pharmacies, selectedPharmacyId],
  );

  const filteredPickupPharmacies = useMemo(() => {
    if (!pickupProvince) return pharmacies;
    return pharmacies.filter((p) => p.province === pickupProvince);
  }, [pharmacies, pickupProvince]);

  // Kiểm tra khả năng đáp ứng hàng hóa tại cửa hàng khi chọn nhận tại nhà thuốc
  useEffect(() => {
    const cartItems = cartData?.items || [];
    if (deliveryMethod !== 'PICKUP' || !selectedPharmacyId || cartItems.length === 0) {
      setStockCheck({ loading: false, data: null, error: '' });
      return undefined;
    }

    let active = true;
    setStockCheck((prev) => ({ ...prev, loading: true, error: '' }));
    pharmacyApi
      .checkStock(Number(selectedPharmacyId), {
        items: cartItems.map((it) => ({ medicineId: it.medicineId, quantity: it.quantity })),
      })
      .then((res) => {
        if (!active) return;
        setStockCheck({ loading: false, data: res, error: '' });
      })
      .catch((err) => {
        if (!active) return;
        setStockCheck({
          loading: false,
          data: null,
          error: err?.message || 'Không kiểm tra được tồn kho tại nhà thuốc',
        });
      });

    return () => {
      active = false;
    };
  }, [deliveryMethod, selectedPharmacyId, cartData]);

  // Tìm nhà thuốc gần địa chỉ giao hàng đã chọn khi chọn Giao hàng tận nơi
  useEffect(() => {
    if (deliveryMethod !== 'DELIVERY' || !selectedAddress || pharmacies.length === 0) {
      return undefined;
    }

    let active = true;
    async function findNearestForAddress() {
      setDeliveryNearest((prev) => ({ ...prev, loading: true }));
      const fullAddress = [
        selectedAddress.streetAddress,
        selectedAddress.ward,
        selectedAddress.district,
        selectedAddress.city,
      ]
        .filter(Boolean)
        .join(', ');

      try {
        const geo = await geocodeAddress(fullAddress);
        if (!active) return;
        const nearby = await pharmacyApi.nearby({
          lat: geo.latitude,
          lng: geo.longitude,
          limit: 3,
        });
        if (!active) return;
        setDeliveryNearest((prev) => ({
          ...prev,
          loading: false,
          pharmacies: Array.isArray(nearby) ? nearby : [],
          centerPoint: { lat: geo.latitude, lng: geo.longitude, label: fullAddress },
        }));
      } catch {
        if (!active) return;
        const cityNorm = (selectedAddress.city || '').toLowerCase();
        const distNorm = (selectedAddress.district || '').toLowerCase();
        const sameDistrict = pharmacies.filter(
          (p) =>
            p.province.toLowerCase().includes(cityNorm) &&
            distNorm &&
            p.district.toLowerCase().includes(distNorm),
        );
        const sameCity = pharmacies.filter((p) => p.province.toLowerCase().includes(cityNorm));
        const fallbackList = (sameDistrict.length > 0 ? sameDistrict : sameCity.length > 0 ? sameCity : pharmacies).slice(
          0,
          3,
        );
        setDeliveryNearest((prev) => ({
          ...prev,
          loading: false,
          pharmacies: fallbackList,
          centerPoint: null,
        }));
      }
    }

    findNearestForAddress();
    return () => {
      active = false;
    };
  }, [deliveryMethod, selectedAddress, pharmacies]);

  const handleFindPickupNearMe = () => {
    if (!navigator.geolocation) {
      toast.error('Trình duyệt không hỗ trợ định vị GPS');
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const loc = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            label: 'Vị trí hiện tại của bạn',
          };
          setUserGpsLocation(loc);
          const nearby = await pharmacyApi.nearby({
            lat: loc.lat,
            lng: loc.lng,
            province: pickupProvince || undefined,
            limit: 50,
          });
          const list = Array.isArray(nearby) ? nearby : [];
          setPharmacies(list);
          if (list[0]) {
            setSelectedPharmacyId(String(list[0].id));
          }
          toast.success('Đã sắp xếp các nhà thuốc gần vị trí của bạn');
        } catch (err) {
          toast.error(err?.message || 'Không tìm được nhà thuốc gần đây');
        } finally {
          setLocatingGps(false);
        }
      },
      () => {
        setLocatingGps(false);
        toast.info('Không thể lấy GPS. Bạn có thể chọn nhà thuốc từ danh sách bên dưới.');
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const shippingFee = useMemo(() => {
    if (deliveryMethod === 'PICKUP') return 0;
    const area = selectedAddress?.area || 'NOI_THANH';
    return ADDRESS_AREA_META[area]?.fee ?? 15000;
  }, [deliveryMethod, selectedAddress]);

  const subtotalAmount = cartData?.subtotalAmount ?? 0;
  const discountAmount = appliedPromo?.discountAmount ?? 0;
  const totalAmount = Math.max(0, subtotalAmount + shippingFee - discountAmount);

  const handleApplyPromo = async (e) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoError('Vui lòng nhập mã giảm giá');
      return;
    }
    setPromoError('');
    setValidatingPromo(true);
    try {
      const result = await promotionApi.validate({ code, subtotal: subtotalAmount });
      setAppliedPromo(result);
      setPromoInput(result.code);
      toast.success(`Đã áp dụng mã ${result.code}`);
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(err.message || 'Mã giảm giá không hợp lệ');
    } finally {
      setValidatingPromo(false);
    }
  };

  const handleSaveNewAddress = async (e) => {
    e.preventDefault();
    setSavingAddr(true);
    try {
      const created = await accountApi.createAddress({
        ...newAddress,
        ward: newAddress.ward.trim() || undefined,
        district: newAddress.district.trim() || undefined,
      });
      const updatedList = await accountApi.listAddresses();
      setAddresses(updatedList);
      setSelectedAddressId(String(created.id));
      setAddrModalOpen(false);
      setNewAddress(EMPTY_ADDRESS);
      toast.success('Đã thêm địa chỉ giao hàng mới');
    } catch (err) {
      toast.error(err.message || 'Không thêm được địa chỉ');
    } finally {
      setSavingAddr(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (deliveryMethod === 'DELIVERY' && !selectedAddressId) {
      toast.error('Vui lòng chọn hoặc thêm địa chỉ giao hàng');
      return;
    }
    if (deliveryMethod === 'PICKUP') {
      const phone = pickupInfo.recipientPhone.trim();
      const recipientName = pickupInfo.recipientName.trim();
      if (!/^0\d{9}$/.test(phone)) {
        toast.error('Số điện thoại người nhận phải gồm 10 chữ số bắt đầu bằng 0');
        return;
      }
      if (recipientName && recipientName.length < 2) {
        toast.error('Tên người nhận tối thiểu 2 ký tự');
        return;
      }
      if (!selectedPharmacyId || !selectedPickupPharmacy) {
        toast.error('Vui lòng chọn nhà thuốc Pharmacity để nhận hàng');
        return;
      }
      if (stockCheck.loading) {
        toast.info('Đang kiểm tra tồn kho tại nhà thuốc, vui lòng đợi giây lát');
        return;
      }
      if (stockCheck.data && !stockCheck.data.available) {
        toast.error('Nhà thuốc đang chọn không đủ tồn kho cho giỏ hàng. Vui lòng chọn chi nhánh khác.');
        return;
      }
    }
    if (notes.trim().length > 500) {
      toast.error('Ghi chú đơn hàng tối đa 500 ký tự');
      return;
    }

    setSubmitting(true);
    try {
      const orderPayload = {
        deliveryMethod,
        ...(deliveryMethod === 'DELIVERY'
          ? { addressId: Number(selectedAddressId) }
          : {
              pharmacyId: Number(selectedPharmacyId),
              recipientName: pickupInfo.recipientName.trim() || undefined,
              recipientPhone: pickupInfo.recipientPhone.trim(),
            }),
        ...(appliedPromo?.code ? { promotionCode: appliedPromo.code } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      };

      const order = await orderApi.create(orderPayload);
      const payment = await paymentApi.create({ orderId: order.id, method: paymentMethod });
      await refreshCart();

      if (paymentMethod === 'COD') {
        toast.success(`Đặt đơn ${order.orderCode} thành công`);
        navigate(`/orders/${order.id}`, { replace: true });
      } else {
        navigate(
          `/payment-result?orderId=${order.id}&transactionCode=${encodeURIComponent(
            payment.transactionCode,
          )}`,
          { replace: true },
        );
      }
    } catch (err) {
      toast.error(err.message || 'Đặt hàng thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading fullPage label="Đang chuẩn bị thông tin thanh toán..." />;

  const items = cartData?.items || [];
  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-[960px] px-4 py-12 sm:px-6">
        <EmptyState
          icon={ShoppingBag}
          title="Chưa có sản phẩm để thanh toán"
          description="Vui lòng thêm thuốc vào giỏ hàng trước khi chuyển sang bước thanh toán."
          action={
            <Link to="/medicines">
              <Button>Xem danh mục thuốc</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
      <div className="mb-5">
        <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-[#0f172a]">
          Thanh toán & Đặt hàng
        </h1>
        <p className="mt-1 text-[13px] text-[#64748b]">
          Kiểm tra địa chỉ nhận hàng, áp dụng mã giảm giá và chọn phương thức thanh toán
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          {/* Hình thức nhận hàng */}
          <section className="rounded-xl border border-slate-900/8 bg-white p-5">
            <h2 className="text-[16px] font-semibold text-[#0f172a]">1. Hình thức nhận hàng</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setDeliveryMethod('DELIVERY')}
                className={`ui-transition flex items-start gap-3 rounded-xl border p-4 text-left ${
                  deliveryMethod === 'DELIVERY'
                    ? 'border-[#0052cc] bg-[#f2f7ff]'
                    : 'border-slate-900/12 bg-white hover:bg-[#f8fafc]'
                }`}
              >
                <Truck
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    deliveryMethod === 'DELIVERY' ? 'text-[#0052cc]' : 'text-[#64748b]'
                  }`}
                  strokeWidth={1.6}
                />
                <div>
                  <p className="text-[14px] font-semibold text-[#0f172a]">Giao hàng tận nơi</p>
                  <p className="mt-0.5 text-[12px] text-[#64748b]">
                    Nội thành 15.000đ · Ngoại thành 25.000đ · Tỉnh khác 35.000đ
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryMethod('PICKUP')}
                className={`ui-transition flex items-start gap-3 rounded-xl border p-4 text-left ${
                  deliveryMethod === 'PICKUP'
                    ? 'border-[#0052cc] bg-[#f2f7ff]'
                    : 'border-slate-900/12 bg-white hover:bg-[#f8fafc]'
                }`}
              >
                <Building2
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    deliveryMethod === 'PICKUP' ? 'text-[#0052cc]' : 'text-[#64748b]'
                  }`}
                  strokeWidth={1.6}
                />
                <div>
                  <p className="text-[14px] font-semibold text-[#0f172a]">Nhận tại nhà thuốc</p>
                  <p className="mt-0.5 text-[12px] text-[#0e8a4d]">Miễn phí giao hàng (0đ)</p>
                </div>
              </button>
            </div>

            {deliveryMethod === 'DELIVERY' ? (
              <div className="mt-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[13px] font-medium text-[#0f172a]">Địa chỉ giao hàng</span>
                  <Button variant="subtle" size="sm" onClick={() => setAddrModalOpen(true)}>
                    <Plus className="h-3.5 w-3.5" />
                    Thêm địa chỉ mới
                  </Button>
                </div>

                {addresses.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-900/15 bg-[#f8fafc] p-4 text-center text-[13px] text-[#64748b]">
                    Bạn chưa có địa chỉ giao hàng. Vui lòng thêm địa chỉ mới để tiếp tục.
                  </div>
                ) : (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {addresses.map((addr) => {
                      const active = String(addr.id) === String(selectedAddressId);
                      const areaMeta = ADDRESS_AREA_META[addr.area];
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => setSelectedAddressId(String(addr.id))}
                          className={`ui-transition flex flex-col justify-between rounded-xl border p-3.5 text-left ${
                            active
                              ? 'border-[#0052cc] bg-[#f2f7ff]'
                              : 'border-slate-900/10 bg-white hover:bg-[#f8fafc]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[14px] font-semibold text-[#0f172a]">
                                {addr.recipientName}
                              </span>
                              {addr.isDefault && <StatusBadge label="Mặc định" tone="blue" />}
                            </div>
                            <p className="font-mono-code mt-0.5 text-[12px] text-[#475569]">{addr.phone}</p>
                            <p className="mt-1.5 flex items-start gap-1.5 text-[12px] text-[#64748b]">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                              <span>
                                {[addr.streetAddress, addr.ward, addr.district, addr.city]
                                  .filter(Boolean)
                                  .join(', ')}
                              </span>
                            </p>
                          </div>
                          <p className="mt-2 text-[11px] font-medium text-[#0047b3]">
                            {areaMeta?.label || addr.area} · Phí giao {formatCurrency(areaMeta?.fee ?? 15000)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedAddress && deliveryNearest.pharmacies.length > 0 && (
                  <div className="mt-4 rounded-xl border border-[#0052cc]/15 bg-[#f7faff] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[13px] font-semibold text-[#0f172a]">
                          Nhà thuốc Pharmacity gần địa chỉ giao hàng
                        </p>
                        <p className="text-[12px] text-[#475569]">
                          Hỗ trợ điều phối đơn nhanh từ chi nhánh gần nhất
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDeliveryNearest((prev) => ({ ...prev, showMap: !prev.showMap }))
                        }
                        className="text-[12px] font-medium text-[#0052cc] hover:underline"
                      >
                        {deliveryNearest.showMap ? 'Ẩn bản đồ' : 'Xem trên bản đồ'}
                      </button>
                    </div>

                    <div className="mt-3 grid gap-2 sm:grid-cols-3">
                      {deliveryNearest.pharmacies.map((p, idx) => (
                        <div
                          key={p.id}
                          className="rounded-lg border border-slate-900/10 bg-white p-2.5 text-[12px]"
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <span className="font-semibold text-[#0f172a]">{p.pharmacyName}</span>
                            {p.distanceKm !== null && p.distanceKm !== undefined ? (
                              <span className="shrink-0 tabular-nums font-medium text-[#0e8a4d]">
                                {formatDistance(p.distanceKm)}
                              </span>
                            ) : idx === 0 ? (
                              <span className="shrink-0 text-[11px] font-medium text-[#0052cc]">
                                Gần nhất
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 line-clamp-2 text-[#64748b]">{p.address}</p>
                        </div>
                      ))}
                    </div>

                    {deliveryNearest.showMap && (
                      <div className="mt-3">
                        <PharmacyMap
                          pharmacies={deliveryNearest.pharmacies}
                          selectedPharmacy={deliveryNearest.pharmacies[0] || null}
                          userLocation={deliveryNearest.centerPoint}
                          heightClass="h-[260px]"
                          showInfoWindow={false}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Tên người nhận"
                    value={pickupInfo.recipientName}
                    onChange={(e) => setPickupInfo((p) => ({ ...p, recipientName: e.target.value }))}
                    placeholder="Họ và tên người đến lấy"
                  />
                  <Input
                    label="Số điện thoại liên hệ"
                    required
                    value={pickupInfo.recipientPhone}
                    onChange={(e) => setPickupInfo((p) => ({ ...p, recipientPhone: e.target.value }))}
                    placeholder="0912345678"
                  />
                </div>

                {/* Bộ lọc & nút tìm gần tôi */}
                <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-slate-900/8 bg-[#f8fafc] p-3.5">
                  <div className="w-full sm:w-64">
                    <label
                      htmlFor="checkout-pickup-province"
                      className="mb-1 block text-[12px] font-medium text-[#475569]"
                    >
                      Chọn nhà thuốc nhận hàng theo Tỉnh/Thành
                    </label>
                    <select
                      id="checkout-pickup-province"
                      value={pickupProvince}
                      onChange={(e) => {
                        const prov = e.target.value;
                        setPickupProvince(prov);
                        const matching = prov
                          ? pharmacies.filter((item) => item.province === prov)
                          : pharmacies;
                        if (matching[0]) {
                          setSelectedPharmacyId(String(matching[0].id));
                        }
                      }}
                      className="ui-transition h-9 w-full rounded-lg border border-slate-900/14 bg-white px-3 text-[13px] text-[#0f172a] focus:border-[#0052cc] focus:outline-none"
                    >
                      <option value="">Tất cả khu vực ({pharmacies.length})</option>
                      {(regions.provinces || []).map((prov) => (
                        <option key={prov} value={prov}>
                          {prov}
                        </option>
                      ))}
                    </select>
                  </div>

                  <Button
                    variant="subtle"
                    size="sm"
                    loading={locatingGps}
                    onClick={handleFindPickupNearMe}
                  >
                    <LocateFixed className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Tìm nhà thuốc gần tôi
                  </Button>
                </div>

                {/* Danh sách chọn nhà thuốc + Bản đồ Google Maps */}
                <div className="grid gap-4 lg:grid-cols-12">
                  <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1 lg:col-span-6">
                    {filteredPickupPharmacies.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-900/15 p-4 text-center text-[13px] text-[#64748b]">
                        Không có nhà thuốc nào trong khu vực đã chọn.
                      </div>
                    ) : (
                      filteredPickupPharmacies.map((p) => {
                        const active = String(p.id) === String(selectedPharmacyId);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedPharmacyId(String(p.id))}
                            className={`ui-transition w-full rounded-xl border p-3 text-left ${
                              active
                                ? 'border-[#0052cc] bg-[#f2f7ff]'
                                : 'border-slate-900/10 bg-white hover:bg-[#f8fafc]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-[13px] font-semibold text-[#0f172a]">
                                {p.pharmacyName}
                              </span>
                              {p.distanceKm !== null && p.distanceKm !== undefined ? (
                                <StatusBadge label={formatDistance(p.distanceKm)} tone="success" />
                              ) : active ? (
                                <StatusBadge label="Đang chọn" tone="blue" />
                              ) : null}
                            </div>
                            <p className="mt-1 text-[12px] text-[#475569]">{p.address}</p>
                            <div className="mt-1.5 flex flex-wrap gap-3 text-[11px] text-[#64748b]">
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Phone className="h-3 w-3" /> {p.phone}
                              </span>
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Clock className="h-3 w-3" /> {p.openingHours}
                              </span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>

                  <div className="lg:col-span-6">
                    <PharmacyMap
                      pharmacies={filteredPickupPharmacies}
                      selectedPharmacy={selectedPickupPharmacy}
                      userLocation={userGpsLocation}
                      onSelectPharmacy={(p) => setSelectedPharmacyId(String(p.id))}
                      heightClass="h-[300px]"
                      showInfoWindow={false}
                    />
                  </div>
                </div>

                {/* Kiểm tra khả năng đáp ứng hàng hóa tại nhà thuốc */}
                {selectedPickupPharmacy && (
                  <div
                    className={`rounded-xl border p-3.5 text-[13px] ${
                      stockCheck.loading
                        ? 'border-slate-900/10 bg-[#f8fafc] text-[#475569]'
                        : stockCheck.error || (stockCheck.data && !stockCheck.data.available)
                          ? 'border-[#dc2626]/25 bg-[#fef2f2] text-[#991b1b]'
                          : 'border-[#0e8a4d]/25 bg-[#f0fdf4] text-[#14532d]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-semibold">
                        {stockCheck.loading ? (
                          <span>Đang kiểm tra tồn kho tại {selectedPickupPharmacy.pharmacyName}...</span>
                        ) : stockCheck.data?.available ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-[#0e8a4d]" strokeWidth={1.75} />
                            <span>
                              {selectedPickupPharmacy.pharmacyName} đáp ứng đủ hàng cho đơn của bạn
                            </span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="h-4 w-4 text-[#dc2626]" strokeWidth={1.75} />
                            <span>
                              {stockCheck.error ||
                                `Một số thuốc không đủ số lượng tại ${selectedPickupPharmacy.pharmacyName}`}
                            </span>
                          </>
                        )}
                      </div>
                      <a
                        href={buildGoogleMapsDirectionsUrl({
                          originLat: userGpsLocation?.lat,
                          originLng: userGpsLocation?.lng,
                          destLat: selectedPickupPharmacy.latitude,
                          destLng: selectedPickupPharmacy.longitude,
                        })}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0052cc] hover:underline"
                      >
                        Xem trên Google Maps
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>

                    {!stockCheck.loading && stockCheck.data?.items?.length > 0 && (
                      <ul className="mt-2 space-y-1 border-t border-black/8 pt-2 text-[12px]">
                        {stockCheck.data.items.map((it) => (
                          <li key={it.medicineId} className="flex items-center justify-between gap-2">
                            <span className="truncate">{it.medicineName}</span>
                            <span
                              className={`tabular-nums shrink-0 font-medium ${
                                it.sufficient ? 'text-[#0e8a4d]' : 'text-[#dc2626]'
                              }`}
                            >
                              Cần {it.requestedQuantity} · Tại quầy còn {it.storeStock}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Phương thức thanh toán */}
          <section className="rounded-xl border border-slate-900/8 bg-white p-5">
            <h2 className="text-[16px] font-semibold text-[#0f172a]">2. Phương thức thanh toán</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {[
                {
                  id: 'COD',
                  title: 'Tiền mặt (COD)',
                  desc: 'Thanh toán khi nhận thuốc',
                },
                {
                  id: 'BANK_TRANSFER',
                  title: 'Chuyển khoản',
                  desc: 'Xác nhận qua cổng sandbox',
                },
                {
                  id: 'E_WALLET',
                  title: 'Ví điện tử',
                  desc: 'Xác nhận qua cổng sandbox',
                },
              ].map((method) => {
                const active = paymentMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setPaymentMethod(method.id)}
                    className={`ui-transition flex items-start gap-2.5 rounded-xl border p-3.5 text-left ${
                      active
                        ? 'border-[#0052cc] bg-[#f2f7ff]'
                        : 'border-slate-900/12 bg-white hover:bg-[#f8fafc]'
                    }`}
                  >
                    <CreditCard
                      className={`mt-0.5 h-4 w-4 shrink-0 ${active ? 'text-[#0052cc]' : 'text-[#64748b]'}`}
                      strokeWidth={1.6}
                    />
                    <div>
                      <p className="text-[13px] font-semibold text-[#0f172a]">{method.title}</p>
                      <p className="mt-0.5 text-[12px] text-[#64748b]">{method.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Ghi chú đơn hàng */}
          <section className="rounded-xl border border-slate-900/8 bg-white p-5">
            <Textarea
              label="Ghi chú đơn hàng"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={500}
              placeholder="Ví dụ: Giao giờ hành chính, gọi điện trước khi tới"
              rows={2}
            />
          </section>
        </div>

        {/* Cột phải: Danh sách thuốc & Áp mã */}
        <aside className="h-fit space-y-4 rounded-xl border border-slate-900/8 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-4">
          <h2 className="text-[16px] font-semibold text-[#0f172a]">Đơn hàng ({cartData.totalQuantity} sản phẩm)</h2>

          <div className="max-h-60 space-y-2.5 overflow-y-auto border-b border-slate-900/8 pb-4">
            {items.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-2 text-[13px]">
                <div className="min-w-0">
                  <p className="line-clamp-2 font-medium text-[#0f172a]">{item.medicine?.name}</p>
                  <p className="tabular-nums text-[12px] text-[#64748b]">
                    {item.quantity} × {formatCurrency(item.unitPrice)}
                  </p>
                </div>
                <span className="tabular-nums shrink-0 font-medium text-[#0f172a]">
                  {formatCurrency(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          {/* Áp mã giảm giá */}
          <form onSubmit={handleApplyPromo} className="space-y-2 border-b border-slate-900/8 pb-4">
            <label className="flex items-center gap-1.5 text-[13px] font-medium text-[#0f172a]">
              <TicketPercent className="h-4 w-4 text-[#0052cc]" strokeWidth={1.6} />
              <span>Mã giảm giá</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => {
                  setPromoInput(e.target.value.toUpperCase());
                  if (promoError) setPromoError('');
                }}
                placeholder="PHARMA10, GIAM30K..."
                className="font-mono-code h-9 flex-1 rounded-lg border border-slate-900/14 bg-white px-3 text-[13px] text-[#0f172a] uppercase focus:border-[#0052cc] focus:outline-none"
              />
              <Button type="submit" variant="subtle" size="md" loading={validatingPromo}>
                Áp dụng
              </Button>
            </div>
            {promoError && <p className="text-[12px] text-[#dc2626]">{promoError}</p>}
            {appliedPromo && (
              <div className="flex items-center justify-between rounded-lg bg-[#eefaf3] px-3 py-2 text-[12px] text-[#0e8a4d]">
                <span className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {appliedPromo.code}: giảm {formatCurrency(appliedPromo.discountAmount)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedPromo(null);
                    setPromoInput('');
                  }}
                  className="text-[#475569] hover:underline"
                >
                  Bỏ mã
                </button>
              </div>
            )}
          </form>

          {/* Bảng tính tiền */}
          <dl className="space-y-2 text-[14px]">
            <div className="flex justify-between">
              <dt className="text-[#64748b]">Tiền hàng</dt>
              <dd className="tabular-nums font-medium text-[#0f172a]">{formatCurrency(subtotalAmount)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#64748b]">Phí giao hàng</dt>
              <dd className="tabular-nums font-medium text-[#0f172a]">{formatCurrency(shippingFee)}</dd>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#0e8a4d]">
                <dt>Giảm giá</dt>
                <dd className="tabular-nums font-medium">−{formatCurrency(discountAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-900/8 pt-3">
              <dt className="font-semibold text-[#0f172a]">Tổng thanh toán</dt>
              <dd className="tabular-nums text-[20px] font-semibold text-[#0052cc]">
                {formatCurrency(totalAmount)}
              </dd>
            </div>
          </dl>

          {cartData.requiresPrescription && (
            <div className="flex items-start gap-2 rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] p-3 text-[12px] leading-5 text-[#991b1b]">
              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#dc2626]" strokeWidth={1.75} />
              <span>
                Đơn có thuốc kê đơn: sau bước này hãy tải ảnh đơn thuốc tại trang Chi tiết đơn hàng.
              </span>
            </div>
          )}

          <Button
            size="lg"
            className="w-full"
            loading={submitting}
            disabled={deliveryMethod === 'PICKUP' && (stockCheck.loading || stockCheck.data?.available === false)}
            onClick={handlePlaceOrder}
          >
            Xác nhận đặt hàng
          </Button>
        </aside>
      </div>

      {/* Modal thêm địa chỉ nhanh */}
      <Modal
        open={addrModalOpen}
        onClose={() => setAddrModalOpen(false)}
        title="Thêm địa chỉ giao hàng mới"
      >
        <form id="checkout-new-addr-form" onSubmit={handleSaveNewAddress} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Họ tên người nhận"
              required
              value={newAddress.recipientName}
              onChange={(e) => setNewAddress((a) => ({ ...a, recipientName: e.target.value }))}
            />
            <Input
              label="Số điện thoại"
              required
              value={newAddress.phone}
              onChange={(e) => setNewAddress((a) => ({ ...a, phone: e.target.value }))}
              placeholder="0912345678"
            />
          </div>
          <Input
            label="Địa chỉ chi tiết"
            required
            value={newAddress.streetAddress}
            onChange={(e) => setNewAddress((a) => ({ ...a, streetAddress: e.target.value }))}
            placeholder="Số 12 Trần Duy Hưng"
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Phường / Xã"
              value={newAddress.ward}
              onChange={(e) => setNewAddress((a) => ({ ...a, ward: e.target.value }))}
            />
            <Input
              label="Quận / Huyện"
              value={newAddress.district}
              onChange={(e) => setNewAddress((a) => ({ ...a, district: e.target.value }))}
            />
            <Input
              label="Tỉnh / Thành"
              required
              value={newAddress.city}
              onChange={(e) => setNewAddress((a) => ({ ...a, city: e.target.value }))}
            />
          </div>
          <Select
            label="Khu vực tính phí giao"
            value={newAddress.area}
            onChange={(e) => setNewAddress((a) => ({ ...a, area: e.target.value }))}
          >
            <option value="NOI_THANH">Nội thành (15.000đ)</option>
            <option value="NGOAI_THANH">Ngoại thành (25.000đ)</option>
            <option value="TINH_KHAC">Tỉnh khác (35.000đ)</option>
          </Select>
          <label className="flex items-center gap-2 pt-1 text-[13px] text-[#0f172a]">
            <input
              type="checkbox"
              checked={newAddress.isDefault}
              onChange={(e) => setNewAddress((a) => ({ ...a, isDefault: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-[#0052cc]"
            />
            <span>Đặt làm địa chỉ giao hàng mặc định</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setAddrModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={savingAddr}>
              Lưu địa chỉ
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
