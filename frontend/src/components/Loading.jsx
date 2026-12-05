import { Loader2 } from 'lucide-react';
import { TONE_CLASSES } from '../utils/format';

export function Loading({ label = 'Đang tải dữ liệu', fullPage = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-2.5 text-[#64748b] ${
        fullPage ? 'min-h-[45vh]' : 'py-10'
      }`}
    >
      <Loader2 className="h-5 w-5 animate-spin text-[#0052cc]" strokeWidth={1.75} />
      <span className="text-[13px]">{label}</span>
    </div>
  );
}

export function StatusBadge({ label, tone = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[12px] font-medium whitespace-nowrap ${
        TONE_CLASSES[tone] || TONE_CLASSES.neutral
      } ${className}`}
    >
      {label}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-900/8 bg-white px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#eef2f7] text-[#64748b]">
          <Icon className="h-5 w-5" strokeWidth={1.5} />
        </div>
      )}
      <h3 className="text-[15px] font-medium text-[#0f172a]">{title}</h3>
      {description && <p className="mt-1 max-w-md text-[13px] text-[#64748b]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export default Loading;
