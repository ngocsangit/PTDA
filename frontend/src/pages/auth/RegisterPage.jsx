import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Lock, Mail, Phone, User } from 'lucide-react';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../hooks/useAuth';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (formError) setFormError('');
  };

  const validateClient = () => {
    const errors = {};
    if (form.fullName.trim().length < 2) {
      errors.fullName = 'Họ tên tối thiểu 2 ký tự';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = 'Email không hợp lệ';
    }
    if (form.phone.trim() && !/^0\d{9}$/.test(form.phone.trim())) {
      errors.phone = 'Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0';
    }
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      errors.password = 'Mật khẩu tối thiểu 8 ký tự, gồm ít nhất 1 chữ cái và 1 chữ số';
    }
    if (form.confirmPassword !== form.password) {
      errors.confirmPassword = 'Mật khẩu xác nhận không khớp';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!validateClient()) return;

    setLoading(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
      };
      if (form.phone.trim()) {
        payload.phone = form.phone.trim();
      }
      await register(payload);
      toast.success('Đăng ký tài khoản thành công. Mời bạn đăng nhập');
      navigate('/login');
    } catch (err) {
      if (Array.isArray(err.details) && err.details.length > 0) {
        const nextErrors = {};
        for (const item of err.details) {
          if (item.field) nextErrors[item.field] = item.message;
        }
        setFieldErrors(nextErrors);
      }
      setFormError(err.message || 'Đăng ký không thành công');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-10 sm:px-6 sm:py-14">
      <div className="grid overflow-hidden rounded-2xl border border-slate-900/8 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.06)] md:grid-cols-12">
        <div className="flex flex-col justify-between bg-[#003a8c] p-7 text-white md:col-span-5 md:p-9">
          <div>
            <h1 className="text-[26px] leading-[1.2] font-semibold tracking-[-0.02em]">
              Tạo tài khoản khách hàng
            </h1>
            <p className="mt-3 text-[14px] leading-6 text-white/80">
              Lưu sổ địa chỉ giao hàng, đặt mua lại đơn cũ nhanh chóng và quản lý đơn thuốc cá nhân bảo mật.
            </p>

            <ul className="mt-7 space-y-3 text-[13px] text-white/90">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6ee7b7]" strokeWidth={1.6} />
                <span>Lưu trữ giỏ hàng đồng bộ theo tài khoản</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6ee7b7]" strokeWidth={1.6} />
                <span>Theo dõi trạng thái đơn hàng theo dòng thời gian</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6ee7b7]" strokeWidth={1.6} />
                <span>Gửi câu hỏi trực tiếp tới dược sĩ Pharmacity</span>
              </li>
            </ul>
          </div>

          <p className="mt-8 text-[12px] text-white/70">
            Mọi tài khoản đăng ký mới được cấp quyền Khách hàng (CUSTOMER) theo chính sách bảo mật hệ thống.
          </p>
        </div>

        <div className="p-7 md:col-span-7 md:p-9">
          <h2 className="text-[22px] font-semibold text-[#0f172a]">Đăng ký tài khoản</h2>
          <p className="mt-1 text-[13px] text-[#64748b]">
            Đã có tài khoản?{' '}
            <Link to="/login" className="font-medium text-[#0052cc] hover:underline">
              Đăng nhập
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
              label="Họ và tên"
              name="fullName"
              required
              maxLength={150}
              leftIcon={<User className="h-4 w-4" strokeWidth={1.6} />}
              value={form.fullName}
              onChange={updateField('fullName')}
              error={fieldErrors.fullName}
              placeholder="Nguyễn Văn An"
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Email"
                name="email"
                type="email"
                required
                maxLength={150}
                leftIcon={<Mail className="h-4 w-4" strokeWidth={1.6} />}
                value={form.email}
                onChange={updateField('email')}
                error={fieldErrors.email}
                placeholder="name@example.com"
              />

              <Input
                label="Số điện thoại"
                name="phone"
                type="tel"
                maxLength={10}
                leftIcon={<Phone className="h-4 w-4" strokeWidth={1.6} />}
                value={form.phone}
                onChange={updateField('phone')}
                error={fieldErrors.phone}
                placeholder="0912345678"
                hint="Tùy chọn, gồm 10 số bắt đầu bằng 0"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Mật khẩu"
                name="password"
                type="password"
                required
                maxLength={72}
                leftIcon={<Lock className="h-4 w-4" strokeWidth={1.6} />}
                value={form.password}
                onChange={updateField('password')}
                error={fieldErrors.password}
                placeholder="Tối thiểu 8 ký tự"
                hint="Gồm ít nhất 1 chữ cái và 1 chữ số"
              />

              <Input
                label="Xác nhận mật khẩu"
                name="confirmPassword"
                type="password"
                required
                leftIcon={<Lock className="h-4 w-4" strokeWidth={1.6} />}
                value={form.confirmPassword}
                onChange={updateField('confirmPassword')}
                error={fieldErrors.confirmPassword}
                placeholder="Nhập lại mật khẩu"
              />
            </div>

            <Button type="submit" size="lg" loading={loading} className="mt-2 w-full">
              Tạo tài khoản
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

