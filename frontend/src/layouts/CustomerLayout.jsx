import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ClipboardList,
  LogOut,
  MapPin,
  Menu,
  MessageCircleQuestion,
  Pill,
  Search,
  ShieldCheck,
  ShoppingCart,
  Stethoscope,
  Truck,
  User,
  X,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/Toast';

export function CustomerLayout() {
  const { isAuthenticated, isAdmin, isCustomer, user, cartCount, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [keyword, setKeyword] = useState(() => searchParams.get('keyword') || '');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setKeyword(searchParams.get('keyword') || '');
  }, [searchParams]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = keyword.trim();
    navigate(q ? `/medicines?keyword=${encodeURIComponent(q)}` : '/medicines');
  };

  const handleLogout = async () => {
    await logout();
    toast.info('Đã đăng xuất khỏi tài khoản');
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f7fa] text-[#0f172a]">
      {/* Thanh tiện ích trên cùng */}
      <div className="bg-[#003a8c] text-[12px] text-white/90">
        <div className="mx-auto flex h-9 max-w-[1320px] items-center justify-between px-4 sm:px-6">
          <div className="hidden items-center gap-5 md:flex">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#6ee7b7]" strokeWidth={1.6} />
              Thuốc chính hãng kiểm định
            </span>
            <span className="h-3 w-px bg-white/20" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5 text-white/85" strokeWidth={1.6} />
              Giao tận nơi hoặc nhận tại nhà thuốc
            </span>
            <span className="h-3 w-px bg-white/20" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5">
              <Stethoscope className="h-3.5 w-3.5 text-white/85" strokeWidth={1.6} />
              Hỏi đáp dược sĩ trực tuyến
            </span>
          </div>
          <div className="flex items-center gap-1.5 md:hidden">
            <ShieldCheck className="h-3.5 w-3.5 text-[#6ee7b7]" strokeWidth={1.6} />
            <span>Nhà thuốc trực tuyến chuẩn GPP</span>
          </div>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <>
                {isAdmin ? (
                  <Link
                    to="/admin"
                    className="ui-transition rounded px-2 py-0.5 font-medium text-white hover:bg-white/10"
                  >
                    Cổng quản trị
                  </Link>
                ) : (
                  <Link
                    to="/profile"
                    className="ui-transition inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 hover:bg-white/10"
                  >
                    <User className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span className="max-w-[160px] truncate font-medium text-white">{user?.fullName}</span>
                  </Link>
                )}
                <span className="h-3 w-px bg-white/25" aria-hidden="true" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="ui-transition inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-white/85 hover:bg-white/10 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>Đăng xuất</span>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <User className="h-3.5 w-3.5 text-white/80" strokeWidth={1.6} />
                <Link to="/login" className="ui-transition hover:text-white hover:underline">
                  Đăng nhập
                </Link>
                <span className="text-white/40">|</span>
                <Link to="/register" className="ui-transition hover:text-white hover:underline">
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Header chính */}
      <header className="sticky top-0 z-30 border-b border-slate-900/8 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="mx-auto flex max-w-[1320px] items-center gap-4 px-4 py-3 sm:px-6 lg:gap-6">
          <div className="shrink-0">
            <BrandMark />
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="hidden flex-1 items-center overflow-hidden rounded-lg border border-slate-900/12 bg-[#f8fafc] focus-within:border-[#0052cc] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0052cc]/15 md:flex"
          >
            <Search className="ml-3.5 h-4 w-4 shrink-0 text-[#64748b]" strokeWidth={1.6} />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm thuốc, hoạt chất hoặc mã thuốc"
              className="h-10 w-full bg-transparent px-3 text-[14px] text-[#0f172a] placeholder:text-[#94a3b8] focus:outline-none"
              aria-label="Tìm kiếm thuốc"
            />
            <button
              type="submit"
              className="ui-transition h-10 shrink-0 bg-[#0052cc] px-5 text-[14px] font-medium text-white hover:bg-[#0042a6]"
            >
              Tìm kiếm
            </button>
          </form>

          <nav className="ml-auto hidden items-center gap-1 lg:flex" aria-label="Điều hướng chính">
            <NavLink
              to="/medicines"
              className={({ isActive }) =>
                `ui-transition inline-flex h-9 items-center gap-2 rounded-lg px-3 text-[14px] font-medium ${
                  isActive
                    ? 'bg-[#e8f1ff] text-[#0047b3]'
                    : 'text-[#475569] hover:bg-[#eef2f7] hover:text-[#0f172a]'
                }`
              }
            >
              <Pill className="h-4 w-4" strokeWidth={1.5} />
              <span>Danh mục thuốc</span>
            </NavLink>

            <NavLink
              to="/pharmacies"
              className={({ isActive }) =>
                `ui-transition inline-flex h-9 items-center gap-2 rounded-lg px-3 text-[14px] font-medium ${
                  isActive
                    ? 'bg-[#e8f1ff] text-[#0047b3]'
                    : 'text-[#475569] hover:bg-[#eef2f7] hover:text-[#0f172a]'
                }`
              }
            >
              <MapPin className="h-4 w-4" strokeWidth={1.5} />
              <span>Hệ thống nhà thuốc</span>
            </NavLink>

            <NavLink
              to="/consultation"
              className={({ isActive }) =>
                `ui-transition inline-flex h-9 items-center gap-2 rounded-lg px-3 text-[14px] font-medium ${
                  isActive
                    ? 'bg-[#e8f1ff] text-[#0047b3]'
                    : 'text-[#475569] hover:bg-[#eef2f7] hover:text-[#0f172a]'
                }`
              }
            >
              <MessageCircleQuestion className="h-4 w-4" strokeWidth={1.5} />
              <span>Tư vấn</span>
            </NavLink>

            {isCustomer && (
              <NavLink
                to="/orders"
                className={({ isActive }) =>
                  `ui-transition inline-flex h-9 items-center gap-2 rounded-lg px-3 text-[14px] font-medium ${
                    isActive
                      ? 'bg-[#e8f1ff] text-[#0047b3]'
                      : 'text-[#475569] hover:bg-[#eef2f7] hover:text-[#0f172a]'
                  }`
                }
              >
                <ClipboardList className="h-4 w-4" strokeWidth={1.5} />
                <span>Đơn hàng</span>
              </NavLink>
            )}

            {!isAdmin && (
              <Link
                to="/cart"
                className="ui-transition ml-1 inline-flex h-9 items-center gap-2 rounded-lg border border-slate-900/12 bg-white px-3.5 text-[14px] font-medium text-[#0f172a] hover:border-[#0052cc]/30 hover:bg-[#f2f7ff] hover:text-[#0047b3]"
              >
                <ShoppingCart className="h-4 w-4 text-[#0052cc]" strokeWidth={1.6} />
                <span>Giỏ hàng</span>
                <span className="tabular-nums inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-[#0052cc] px-1.5 text-[11px] font-medium text-white">
                  {cartCount}
                </span>
              </Link>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-2 lg:hidden">
            {!isAdmin && (
              <Link
                to="/cart"
                className="ui-transition inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-900/12 bg-white px-3 text-[13px] font-medium text-[#0f172a]"
                aria-label="Giỏ hàng"
              >
                <ShoppingCart className="h-4 w-4 text-[#0052cc]" strokeWidth={1.6} />
                <span className="tabular-nums font-semibold text-[#0052cc]">{cartCount}</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="ui-transition inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-900/12 bg-white text-[#0f172a] hover:bg-[#eef2f7]"
              aria-label="Mở menu"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Thanh tìm kiếm mobile */}
        <div className="border-t border-slate-900/6 px-4 py-2.5 md:hidden">
          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center overflow-hidden rounded-lg border border-slate-900/12 bg-[#f8fafc]"
          >
            <Search className="ml-3 h-4 w-4 shrink-0 text-[#64748b]" strokeWidth={1.6} />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm thuốc, hoạt chất hoặc mã thuốc"
              className="h-9 w-full bg-transparent px-2.5 text-[13px] text-[#0f172a] placeholder:text-[#94a3b8] focus:outline-none"
            />
            <button
              type="submit"
              className="h-9 shrink-0 bg-[#0052cc] px-3.5 text-[13px] font-medium text-white"
            >
              Tìm
            </button>
          </form>
        </div>

        {/* Menu mobile */}
        {mobileOpen && (
          <div className="border-t border-slate-900/8 bg-white px-4 py-3 lg:hidden">
            <div className="flex flex-col gap-1">
              <Link to="/" className="rounded-lg px-3 py-2 text-[14px] font-medium text-[#0f172a] hover:bg-[#eef2f7]">
                Trang chủ
              </Link>
              <Link
                to="/medicines"
                className="rounded-lg px-3 py-2 text-[14px] font-medium text-[#0f172a] hover:bg-[#eef2f7]"
              >
                Danh mục thuốc
              </Link>
              <Link
                to="/pharmacies"
                className="rounded-lg px-3 py-2 text-[14px] font-medium text-[#0f172a] hover:bg-[#eef2f7]"
              >
                Hệ thống nhà thuốc
              </Link>
              <Link
                to="/consultation"
                className="rounded-lg px-3 py-2 text-[14px] font-medium text-[#0f172a] hover:bg-[#eef2f7]"
              >
                Tư vấn dược sĩ
              </Link>
              {isCustomer && (
                <>
                  <Link
                    to="/orders"
                    className="rounded-lg px-3 py-2 text-[14px] font-medium text-[#0f172a] hover:bg-[#eef2f7]"
                  >
                    Đơn hàng của tôi
                  </Link>
                  <Link
                    to="/profile"
                    className="rounded-lg px-3 py-2 text-[14px] font-medium text-[#0f172a] hover:bg-[#eef2f7]"
                  >
                    Hồ sơ & Sổ địa chỉ
                  </Link>
                </>
              )}
              {isAdmin && (
                <Link
                  to="/admin"
                  className="rounded-lg bg-[#e8f1ff] px-3 py-2 text-[14px] font-medium text-[#0047b3]"
                >
                  Vào trang quản trị
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer chuẩn mực trắng xanh */}
      <footer className="mt-12 border-t border-slate-900/8 bg-white">
        <div className="mx-auto grid max-w-[1320px] gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="space-y-3">
            <BrandMark />
            <p className="text-[13px] leading-5 text-[#64748b]">
              Hệ thống nhà thuốc trực tuyến Pharmacity cung cấp thuốc chính hãng, quy trình duyệt đơn thuốc kê đơn chặt chẽ và hỏi đáp trực tiếp cùng dược sĩ.
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-[13px] font-semibold text-[#0f172a]">Danh mục phổ biến</h3>
            <ul className="space-y-2 text-[13px] text-[#475569]">
              <li>
                <Link to="/medicines?isPrescription=false" className="ui-transition hover:text-[#0052cc]">
                  Thuốc không kê đơn
                </Link>
              </li>
              <li>
                <Link to="/medicines?isPrescription=true" className="ui-transition hover:text-[#0052cc]">
                  Thuốc kê đơn theo toa
                </Link>
              </li>
              <li>
                <Link to="/medicines?sort=newest" className="ui-transition hover:text-[#0052cc]">
                  Sản phẩm mới cập nhật
                </Link>
              </li>
              <li>
                <Link to="/medicines?inStock=true" className="ui-transition hover:text-[#0052cc]">
                  Sản phẩm đang sẵn hàng
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-[13px] font-semibold text-[#0f172a]">Khách hàng</h3>
            <ul className="space-y-2 text-[13px] text-[#475569]">
              <li>
                <Link to="/cart" className="ui-transition hover:text-[#0052cc]">
                  Giỏ hàng của tôi
                </Link>
              </li>
              <li>
                <Link to="/pharmacies" className="ui-transition hover:text-[#0052cc]">
                  Hệ thống nhà thuốc
                </Link>
              </li>
              <li>
                <Link to="/orders" className="ui-transition hover:text-[#0052cc]">
                  Theo dõi đơn hàng
                </Link>
              </li>
              <li>
                <Link to="/consultation" className="ui-transition hover:text-[#0052cc]">
                  Đặt câu hỏi cho dược sĩ
                </Link>
              </li>
              <li>
                <Link to="/profile" className="ui-transition hover:text-[#0052cc]">
                  Hồ sơ & Sổ địa chỉ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-[13px] font-semibold text-[#0f172a]">Giao nhận & Thanh toán</h3>
            <ul className="space-y-2 text-[13px] text-[#475569]">
              <li>Giao nội thành (15.000đ) · Ngoại thành (25.000đ) · Tỉnh khác (35.000đ)</li>
              <li>Nhận trực tiếp tại nhà thuốc (0đ)</li>
              <li>Thanh toán COD, chuyển khoản hoặc ví điện tử</li>
              <li>Đơn có thuốc kê đơn cần tải ảnh toa để duyệt</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-900/8 bg-[#f8fafc]">
          <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-2 px-4 py-4 text-[12px] text-[#64748b] sm:flex-row sm:px-6">
            <span>© 2026 Pharmacity — Nhóm 11 · Website bán thuốc trực tuyến</span>
            <span>Dữ liệu tồn kho theo lô FEFO · Kiểm định hạn dùng</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default CustomerLayout;
