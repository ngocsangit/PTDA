import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../hooks/useAuth';

export default function LoginPage() {
  const { login, refreshCart } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = location.state?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!email.trim() || !password) {
      setFormError('Vui lòng nhập đầy đủ email và mật khẩu');
      return;
    }

    setLoading(true);
    try {
      const loggedInUser = await login({ email: email.trim(), password });
      toast.success(`Xin chào ${loggedInUser.fullName}`);
      if (loggedInUser.role === 'ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        await refreshCart();
        navigate(returnTo || '/', { replace: true });
      }
    } catch (err) {
      setFormError(err.message || 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setFormError('');
  };

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-10 sm:px-6 sm:py-14">
      <div className="grid overflow-hidden rounded-2xl border border-slate-900/8 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.06)] md:grid-cols-12">
        {/* Cột thông tin bên trái */}
        <div className="flex flex-col justify-between bg-[#003a8c] p-7 text-white md:col-span-5 md:p-9">
          <div>
            <div className="inline-flex items-center gap-2 rounded-md bg-white/10 px-2.5 py-1 text-[12px] font-medium text-white/95">
              <ShieldCheck className="h-3.5 w-3.5 text-[#6ee7b7]" strokeWidth={1.6} />
              <span>Hệ thống Pharmacity</span>
            </div>

            <h1 className="mt-5 text-[26px] leading-[1.2] font-semibold tracking-[-0.02em]">
              Đăng nhập tài khoản nhà thuốc
            </h1>
            <p className="mt-3 text-[14px] leading-6 text-white/80">
              Quản lý giỏ thuốc, tải ảnh đơn thuốc kê đơn, theo dõi tiến độ giao hàng và trao đổi trực tiếp với dược sĩ.
            </p>
          </div>

          <div className="mt-8 rounded-xl border border-white/15 bg-white/8 p-4">
            <p className="text-[12px] font-medium text-white/90">Tài khoản mẫu từ dữ liệu seed</p>
            <div className="mt-2.5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => fillDemoAccount('an.nguyen@gmail.com', 'Customer@123')}
                className="ui-transition flex items-center justify-between rounded-lg bg-white/10 px-3 py-2 text-left text-[12px] hover:bg-white/18"
              >
                <span>Khách hàng · an.nguyen@gmail.com</span>
                <span className="font-mono-code text-white/75">Điền nhanh</span>
              </button>
              <button
                type="button"
                onClick={() => fillDemoAccount('admin@pharmacity.vn', 'Admin@123')}
                className="ui-transition flex items-center justify-between rounded-lg bg-white/10 px-3 py-2 text-left text-[12px] hover:bg-white/18"
              >
                <span>Quản trị viên · admin@pharmacity.vn</span>
                <span className="font-mono-code text-white/75">Điền nhanh</span>
              </button>
            </div>
          </div>
        </div>

        {/* Form đăng nhập bên phải */}
        <div className="p-7 md:col-span-7 md:p-9">
          <h2 className="text-[22px] font-semibold text-[#0f172a]">Đăng nhập</h2>
          <p className="mt-1 text-[13px] text-[#64748b]">
            Chưa có tài khoản?{' '}
            <Link to="/register" className="font-medium text-[#0052cc] hover:underline">
              Đăng ký ngay
            </Link>
          </p>

          {formError && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-[#dc2626]/20 bg-[#fef2f2] px-3.5 py-2.5 text-[13px] text-[#dc2626]"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              required
              leftIcon={<Mail className="h-4 w-4" strokeWidth={1.6} />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-[13px] font-medium text-[#0f172a]">
                Mật khẩu<span className="ml-0.5 text-[#dc2626]">*</span>
              </label>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute left-3 text-[#64748b]">
                  <Lock className="h-4 w-4" strokeWidth={1.6} />
                </span>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="ui-transition h-10 w-full rounded-lg border border-slate-900/14 bg-white pr-10 pl-9 text-[14px] text-[#0f172a] placeholder:text-[#94a3b8] hover:border-slate-900/25 focus:border-[#0052cc] focus:ring-2 focus:ring-[#0052cc]/15 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 rounded p-1 text-[#64748b] hover:bg-[#eef2f7] hover:text-[#0f172a]"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="text-[12px] text-[#64748b]">
                Hệ thống khóa tạm 15 phút nếu nhập sai mật khẩu 5 lần liên tiếp
              </p>
            </div>

            <Button type="submit" size="lg" loading={loading} className="mt-2 w-full">
              Đăng nhập
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
