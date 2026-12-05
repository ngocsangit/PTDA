import { useEffect } from 'react';
import { X } from 'lucide-react';

const MAX_WIDTHS = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({ open, onClose, title, subtitle, size = 'md', children, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`fade-rise flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-slate-900/10 bg-white shadow-[0_16px_40px_rgba(15,23,42,0.14)] ${
          MAX_WIDTHS[size] || MAX_WIDTHS.md
        }`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-900/8 px-5 py-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#0f172a]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-[#64748b]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ui-transition rounded-lg p-1.5 text-[#64748b] hover:bg-[#eef2f7] hover:text-[#0f172a]"
            aria-label="Đóng hộp thoại"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-900/8 bg-[#f8fafc] px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export default Modal;
