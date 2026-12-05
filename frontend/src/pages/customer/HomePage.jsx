import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  ChevronRight,
  Copy,
  CreditCard,
  Droplets,
  Eye,
  FileCheck2,
  HeartPulse,
  LayoutGrid,
  MapPin,
  Pill,
  ShieldCheck,
  ShieldPlus,
  Stethoscope,
  Sun,
  TicketPercent,
  Truck,
  Wind,
} from 'lucide-react';
import { categoryApi } from '../../api/categoryApi';
import { medicineApi } from '../../api/medicineApi';
import { Button } from '../../components/Button';
import { Loading } from '../../components/Loading';
import { MedicineCard } from '../../components/MedicineCard';
import { useToast } from '../../components/Toast';
import { SEED_CATEGORIES, SEED_MEDICINES } from '../../mocks/seedCatalog';

const CATEGORY_ICON_MAP = {
  NT01: Pill,
  NT02: ShieldPlus,
  NT03: HeartPulse,
  NT04: Activity,
  NT05: Wind,
  NT06: Sun,
  NT07: Droplets,
  NT08: Eye,
};

const TRUST_ITEMS = [
  { icon: ShieldCheck, title: 'Thuốc chính hãng', desc: 'Kiểm định xuất xứ' },
  { icon: Truck, title: 'Giao nhận linh hoạt', desc: 'Tận nơi hoặc tại quầy' },
  { icon: FileCheck2, title: 'Duyệt đơn thuốc', desc: 'Bảo mật ảnh đơn bác sĩ' },
  { icon: TicketPercent, title: 'Ưu đãi minh bạch', desc: 'Áp mã trực tiếp giỏ hàng' },
  { icon: CreditCard, title: 'Thanh toán đa dạng', desc: 'COD, chuyển khoản, ví' },
];

const ACTIVE_PROMO_GUIDE = [
  { code: 'PHARMA10', title: 'Giảm 10% tối đa 50.000đ', rule: 'Cho đơn hàng từ 100.000đ' },
  { code: 'GIAM30K', title: 'Giảm trực tiếp 30.000đ', rule: 'Cho đơn hàng từ 200.000đ' },
  { code: 'VIP20', title: 'Giảm 20% tối đa 100.000đ', rule: 'Cho đơn hàng từ 300.000đ' },
];

export default function HomePage() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [otcMedicines, setOtcMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiUnavailable, setApiUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadHome() {
      setLoading(true);
      setApiUnavailable(false);
      try {
        const [cats, featRes, otcRes] = await Promise.all([
          categoryApi.listPublic(),
          medicineApi.listPublic({ inStock: true, limit: 8, sort: 'newest' }),
          medicineApi.listPublic({ isPrescription: false, inStock: true, limit: 4, sort: 'name_asc' }),
        ]);
        if (!active) return;
        setCategories(Array.isArray(cats) ? cats : []);
        setFeatured(featRes?.items || []);
        setOtcMedicines(otcRes?.items || []);
      } catch {
        if (active) {
          setApiUnavailable(true);
          setCategories(SEED_CATEGORIES);
          setFeatured(SEED_MEDICINES.slice(0, 8));
          setOtcMedicines(SEED_MEDICINES.filter((m) => !m.isPrescription).slice(0, 4));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHome();
    return () => {
      active = false;
    };
  }, []);

  const handleCopyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`Đã sao chép mã ${code}`);
    } catch {
      toast.info(`Mã ưu đãi: ${code}`);
    }
  };

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6">
      {/* Khối đầu trang: Sidebar danh mục + Hero scene + Thanh niềm tin */}
      <section className="grid gap-5 lg:grid-cols-[264px_minmax(0,1fr)]">
        {/* Sidebar Danh mục sản phẩm */}
        <aside className="flex flex-col overflow-hidden rounded-xl border border-slate-900/8 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex h-11 items-center gap-2.5 bg-[#0052cc] px-4 text-white">
            <LayoutGrid className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <h2 className="text-[14px] font-semibold">Danh mục sản phẩm</h2>
          </div>

          <div className="flex flex-1 flex-col gap-0.5 p-2">
            {categories.length > 0 ? (
              categories.map((cat) => {
                const Icon = CATEGORY_ICON_MAP[cat.code] || Pill;
                return (
                  <Link
                    key={cat.id}
                    to={`/medicines?categoryId=${cat.id}`}
                    className="ui-transition group flex h-9 items-center justify-between rounded-lg px-2.5 text-[13px] text-[#0f172a] hover:bg-[#e8f1ff] hover:text-[#0047b3]"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center text-[#0052cc]">
                        <Icon className="h-4 w-4" strokeWidth={1.6} />
                      </span>
                      <span className="truncate font-medium">{cat.name}</span>
                    </span>
                    <ChevronRight
                      className="h-3.5 w-3.5 shrink-0 text-[#94a3b8] group-hover:text-[#0052cc]"
                      strokeWidth={1.75}
                    />
                  </Link>
                );
              })
            ) : (
              <div className="px-3 py-4 text-[13px] text-[#64748b]">
                {loading ? 'Đang tải danh mục...' : 'Chưa tải được danh mục từ API'}
              </div>
            )}

            <div className="mt-1 border-t border-slate-900/6 pt-1">
              <Link
                to="/medicines?isPrescription=true"
                className="ui-transition flex h-9 items-center justify-between rounded-lg px-2.5 text-[13px] text-[#475569] hover:bg-[#eef2f7] hover:text-[#0f172a]"
              >
                <span className="flex items-center gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center text-[#dc2626]">
                    <FileCheck2 className="h-4 w-4" strokeWidth={1.6} />
                  </span>
                  <span className="font-medium">Thuốc kê đơn</span>
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-[#94a3b8]" strokeWidth={1.75} />
              </Link>
            </div>
          </div>
        </aside>

        {/* Cột phải: Hero banner + 5 thẻ niềm tin */}
        <div className="flex min-w-0 flex-col gap-4">
          {/* Hero Scene Banner */}
          <div className="relative flex min-h-[290px] items-center overflow-hidden rounded-2xl border border-slate-900/8 bg-[#edf4fc] shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:min-h-[316px]">
            <img
              src="/images/hero-pharmacy.jpg"
              alt="Gia đình và quầy tư vấn thuốc Pharmacity"
              className="hero-image-mask pointer-events-none absolute inset-y-0 right-0 h-full w-full object-cover object-right opacity-95 sm:w-[74%] md:w-[70%]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#edf4fc] via-[#edf4fc]/92 to-transparent sm:w-[62%]"
            />

            <div className="relative z-10 max-w-[490px] p-6 sm:p-8 lg:p-10">
              <div className="inline-flex items-center gap-2 rounded-md border border-[#0052cc]/15 bg-white/90 px-2.5 py-1 text-[12px] font-medium text-[#0047b3]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0e8a4d]" aria-hidden="true" />
                <span>Nhà thuốc trực tuyến chuẩn GPP</span>
              </div>

              <h1 className="mt-4 text-[32px] leading-[1.1] font-semibold tracking-[-0.025em] text-[#0f172a] sm:text-[40px]">
                Sống khỏe hơn mỗi ngày
              </h1>
              <div className="mt-2.5 h-[3px] w-20 rounded-full bg-[#0e8a4d]" aria-hidden="true" />

              <p className="mt-3.5 max-w-[400px] text-[15px] leading-6 text-[#475569]">
                Thuốc chính hãng kiểm soát hạn dùng theo lô FEFO, đặt mua nhanh hoặc nhận tư vấn từ dược sĩ.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link to="/medicines">
                  <Button size="lg">
                    <span>Mua thuốc ngay</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </Button>
                </Link>
                <Link to="/consultation">
                  <Button variant="secondary" size="lg">
                    Hỏi dược sĩ
                  </Button>
                </Link>
                <Link to="/pharmacies">
                  <Button variant="subtle" size="lg">
                    <MapPin className="h-4 w-4" strokeWidth={1.75} />
                    <span>Tìm nhà thuốc</span>
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* 5 thẻ cam kết dịch vụ */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {TRUST_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-center gap-3 rounded-xl border border-slate-900/8 bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e8f1ff] text-[#0052cc]">
                    <Icon className="h-4 w-4" strokeWidth={1.6} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-[#0f172a]">{item.title}</p>
                    <p className="truncate text-[11px] text-[#64748b]">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Thông báo nếu chưa kết nối được backend */}
      {apiUnavailable && (
        <div className="mt-6 rounded-xl border border-[#0052cc]/15 bg-[#f2f7ff] px-4 py-3 text-[13px] text-[#0047b3]">
          Chưa kết nối được API backend (<code className="font-mono-code">/api/v1</code>). Đang hiển thị danh mục mẫu đồng bộ với <code className="font-mono-code">database/02_seed.sql</code> để xem trước giao diện.
        </div>
      )}

      {/* Sản phẩm nổi bật + Cột mã giảm giá thật từ hệ thống */}
      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="h-5 w-1 rounded-full bg-[#0052cc]" aria-hidden="true" />
            <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[#0f172a]">
              Sản phẩm nổi bật
            </h2>
          </div>
          <Link
            to="/medicines"
            className="ui-transition inline-flex items-center gap-1 text-[13px] font-medium text-[#0052cc] hover:text-[#003a8c]"
          >
            <span>Xem tất cả</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>

        {loading ? (
          <Loading label="Đang tải danh sách thuốc..." />
        ) : (
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_272px]">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {featured.map((medicine) => (
                <MedicineCard key={medicine.id} medicine={medicine} />
              ))}
            </div>

            {/* Panel mã giảm giá thực tế bên phải */}
            <aside className="flex flex-col justify-between rounded-xl border border-[#0047b3]/20 bg-[#003a8c] p-5 text-white shadow-[0_8px_24px_rgba(0,58,140,0.12)]">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-md bg-white/12 px-2.5 py-1 text-[12px] font-medium text-white">
                  <TicketPercent className="h-3.5 w-3.5 text-[#6ee7b7]" strokeWidth={1.75} />
                  <span>Mã giảm giá đang mở</span>
                </div>
                <h3 className="mt-3 text-[20px] leading-7 font-semibold">
                  Áp mã ưu đãi tại bước thanh toán
                </h3>
                <p className="mt-1.5 text-[13px] leading-5 text-white/80">
                  Sao chép mã hợp lệ bên dưới và kiểm tra mức giảm trước khi xác nhận đặt hàng.
                </p>

                <div className="mt-4 space-y-2.5">
                  {ACTIVE_PROMO_GUIDE.map((promo) => (
                    <div
                      key={promo.code}
                      className="rounded-lg border border-white/15 bg-white/8 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-code rounded bg-white px-2 py-0.5 text-[12px] font-medium text-[#003a8c]">
                          {promo.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(promo.code)}
                          className="ui-transition inline-flex items-center gap-1 rounded px-2 py-0.5 text-[12px] text-white/85 hover:bg-white/15 hover:text-white"
                        >
                          <Copy className="h-3 w-3" strokeWidth={1.75} />
                          <span>Sao chép</span>
                        </button>
                      </div>
                      <p className="mt-2 text-[13px] font-medium text-white">{promo.title}</p>
                      <p className="text-[11px] text-white/75">{promo.rule}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <Link to="/cart" className="block">
                  <Button
                    variant="secondary"
                    size="md"
                    className="w-full border-transparent bg-white text-[#003a8c] hover:bg-[#e8f1ff]"
                  >
                    <span>Tới giỏ hàng</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </Button>
                </Link>
              </div>
            </aside>
          </div>
        )}
      </section>

      {/* Thuốc không kê đơn dùng trong gia đình */}
      {!loading && otcMedicines.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="h-5 w-1 rounded-full bg-[#0e8a4d]" aria-hidden="true" />
              <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[#0f172a]">
                Thuốc không kê đơn sẵn hàng
              </h2>
            </div>
            <Link
              to="/medicines?isPrescription=false"
              className="ui-transition inline-flex items-center gap-1 text-[13px] font-medium text-[#0052cc] hover:text-[#003a8c]"
            >
              <span>Lọc thuốc không kê đơn</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {otcMedicines.map((medicine) => (
              <MedicineCard key={medicine.id} medicine={medicine} />
            ))}
          </div>
        </section>
      )}

      {/* 3 khối tiện ích chân trang */}
      <section className="mt-10 grid gap-4 md:grid-cols-3">
        <Link
          to="/consultation"
          className="ui-transition flex items-start gap-4 rounded-xl border border-slate-900/8 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#0052cc]/25 hover:bg-[#f2f7ff]/40"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e8f1ff] text-[#0052cc]">
            <Stethoscope className="h-5 w-5" strokeWidth={1.6} />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-[#0f172a]">Hỏi đáp cùng dược sĩ</h3>
            <p className="mt-1 text-[13px] leading-5 text-[#64748b]">
              Gửi câu hỏi về liều dùng, cách sử dụng từng loại thuốc và xem phản hồi trực tiếp trong hồ sơ.
            </p>
          </div>
        </Link>

        <Link
          to="/orders"
          className="ui-transition flex items-start gap-4 rounded-xl border border-slate-900/8 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#0052cc]/25 hover:bg-[#f2f7ff]/40"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eefaf3] text-[#0e8a4d]">
            <FileCheck2 className="h-5 w-5" strokeWidth={1.6} />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-[#0f172a]">Duyệt ảnh đơn thuốc kê đơn</h3>
            <p className="mt-1 text-[13px] leading-5 text-[#64748b]">
              Đơn hàng chứa thuốc kê đơn cho phép tải ảnh đơn JPG/PNG bảo mật và theo dõi kết quả xét duyệt.
            </p>
          </div>
        </Link>

        <Link
          to="/cart"
          className="ui-transition flex items-start gap-4 rounded-xl border border-slate-900/8 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#0052cc]/25 hover:bg-[#f2f7ff]/40"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e8f1ff] text-[#0052cc]">
            <Truck className="h-5 w-5" strokeWidth={1.6} />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-[#0f172a]">Nhận tại nhà thuốc 0đ phí giao</h3>
            <p className="mt-1 text-[13px] leading-5 text-[#64748b]">
              Chọn giao tận nơi theo khu vực (15.000đ–35.000đ) hoặc ghé nhận trực tiếp tại quầy miễn phí.
            </p>
          </div>
        </Link>
      </section>
    </div>
  );
}
