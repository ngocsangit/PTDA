import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Boxes,
  ClipboardCheck,
  ExternalLink,
  FileCheck2,
  FolderTree,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquareText,
  Pill,
  TicketPercent,
  Users,
  X,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/Toast';

const NAV_GROUPS = [
  {
    label: 'Tổng quan',
    items: [
      { to: '/admin', label: 'Bảng điều khiển', icon: LayoutDashboard, end: true },
      { to: '/admin/reports', label: 'Báo cáo doanh thu', icon: BarChart3 },
    ],
  },
  {
    label: 'Bán hàng & Đơn thuốc',
    items: [
      { to: '/admin/orders', label: 'Quản lý đơn hàng', icon: ClipboardCheck },
      { to: '/admin/prescriptions', label: 'Duyệt đơn thuốc', icon: FileCheck2 },
      { to: '/admin/promotions', label: 'Mã giảm giá', icon: TicketPercent },
    ],
  },
  {
    label: 'Danh mục & Kho',
    items: [
      { to: '/admin/categories', label: 'Nhóm thuốc', icon: FolderTree },
      { to: '/admin/medicines', label: 'Danh sách thuốc', icon: Pill },
      { to: '/admin/inventory', label: 'Kho & Lô FEFO', icon: Boxes },
    ],
  },
  {
    label: 'Khách hàng & Hệ thống',
    items: [
      { to: '/admin/pharmacies', label: 'Hệ thống nhà thuốc', icon: MapPin },
      { to: '/admin/consultations', label: 'Hỏi đáp tư vấn', icon: MessageSquareText },
      { to: '/admin/customers', label: 'Khách hàng', icon: Users },
      { to: '/admin/audit-logs', label: 'Nhật ký thao tác', icon: Activity },
    ],
  },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.info('Đã đăng xuất khỏi cổng quản trị');
    navigate('/login');
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between border-b border-slate-900/8 px-4">
        <BrandMark to="/admin" showTagline={false} />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-[#64748b] hover:bg-[#eef2f7] lg:hidden"
          aria-label="Đóng thanh điều hướng"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Điều hướng quản trị">
        {NAV_GROUPS.map((group, groupIndex) => (
          <div key={group.label} className={groupIndex > 0 ? 'mt-6' : ''}>
            <div className="mb-2 px-2.5 text-[12px] font-medium text-[#64748b]">
              {group.label}
            </div>
            <div className="flex flex-col gap-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `ui-transition relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[14px] ${
                        isActive
                          ? 'bg-[#e8f1ff] font-medium text-[#0047b3]'
                          : 'font-normal text-[#475569] hover:bg-[#eef2f7] hover:text-[#0f172a]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-r bg-[#0052cc]"
                          />
                        )}
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                          <Icon
                            className={`h-4 w-4 ${isActive ? 'text-[#0052cc]' : 'text-[#64748b]'}`}
                            strokeWidth={1.6}
                          />
                        </span>
                        <span className="truncate">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-900/8 p-3">
        <Link
          to="/"
          className="ui-transition flex h-9 items-center gap-2 rounded-lg px-2.5 text-[13px] font-medium text-[#475569] hover:bg-[#eef2f7] hover:text-[#0f172a]"
        >
          <ExternalLink className="h-4 w-4 text-[#64748b]" strokeWidth={1.6} />
          <span>Xem cửa hàng</span>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f5f7fa] text-[#0f172a]">
      {/* Sidebar Desktop */}
      <aside className="hidden w-[256px] shrink-0 border-r border-slate-900/8 bg-white lg:block">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Sidebar Mobile Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-slate-900/35 lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSidebarOpen(false);
          }}
        >
          <aside className="h-full w-[264px] border-r border-slate-900/8 bg-white shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-900/8 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="ui-transition inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-900/12 text-[#0f172a] hover:bg-[#eef2f7] lg:hidden"
              aria-label="Mở điều hướng"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-[13px] text-[#64748b]">
              <span className="font-medium text-[#0f172a]">Quản trị Pharmacity</span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">Dữ liệu vận hành theo thời gian thực</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-lg border border-slate-900/8 bg-[#f8fafc] px-3 py-1.5 text-[13px] sm:flex">
              <span className="h-2 w-2 rounded-full bg-[#0e8a4d]" aria-hidden="true" />
              <span className="font-medium text-[#0f172a]">{user?.fullName || 'Quản trị viên'}</span>
              <span className="font-mono-code text-[11px] text-[#64748b]">ADMIN</span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="ui-transition inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-900/12 bg-white px-3 text-[13px] font-medium text-[#475569] hover:bg-[#eef2f7] hover:text-[#0f172a]"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.6} />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
