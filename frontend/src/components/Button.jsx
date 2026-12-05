import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-[#0052cc] text-white hover:bg-[#0042a6] border border-transparent shadow-[0_1px_2px_rgba(15,23,42,0.08)]',
  secondary: 'bg-white text-[#0f172a] border border-slate-900/12 hover:bg-[#eef2f7] shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
  subtle: 'bg-[#e8f1ff] text-[#0047b3] border border-[#0052cc]/15 hover:bg-[#dbe9ff]',
  ghost: 'bg-transparent text-[#475569] border border-transparent hover:bg-[#eef2f7] hover:text-[#0f172a]',
  danger: 'bg-[#dc2626] text-white hover:bg-[#b91c1c] border border-transparent',
  dangerOutline: 'bg-white text-[#dc2626] border border-[#dc2626]/25 hover:bg-[#fef2f2]',
  success: 'bg-[#0e8a4d] text-white hover:bg-[#0b703e] border border-transparent',
};

const SIZES = {
  sm: 'h-8 px-3 text-[13px] gap-1.5',
  md: 'h-9 px-4 text-[14px] gap-2',
  lg: 'h-11 px-5 text-[14px] gap-2',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`ui-transition ui-press inline-flex items-center justify-center rounded-lg font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-55 ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />}
      {children}
    </button>
  );
}

export default Button;
