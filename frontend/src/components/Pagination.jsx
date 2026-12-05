import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;

  const { page, totalPages, total, limit } = pagination;
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  const pages = [];
  const startPage = Math.max(1, page - 2);
  const endPage = Math.min(totalPages, page + 2);
  for (let p = startPage; p <= endPage; p += 1) pages.push(p);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-900/8 pt-4 sm:flex-row">
      <p className="tabular-nums text-[13px] text-[#64748b]">
        Hiển thị {start}–{end} trên {total} kết quả
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="ui-transition inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-900/12 bg-white text-[#475569] hover:bg-[#eef2f7] disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Trang trước"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
        </button>

        {startPage > 1 && (
          <>
            <button
              type="button"
              onClick={() => onPageChange(1)}
              className="tabular-nums ui-transition inline-flex h-8 min-w-8 items-center justify-center rounded-lg border border-slate-900/12 bg-white px-2.5 text-[13px] text-[#475569] hover:bg-[#eef2f7]"
            >
              1
            </button>
            {startPage > 2 && <span className="px-1 text-[#94a3b8]">…</span>}
          </>
        )}

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={`tabular-nums ui-transition inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2.5 text-[13px] font-medium ${
              p === page
                ? 'bg-[#0052cc] text-white'
                : 'border border-slate-900/12 bg-white text-[#475569] hover:bg-[#eef2f7]'
            }`}
          >
            {p}
          </button>
        ))}

        {endPage < totalPages && (
          <>
            {endPage < totalPages - 1 && <span className="px-1 text-[#94a3b8]">…</span>}
            <button
              type="button"
              onClick={() => onPageChange(totalPages)}
              className="tabular-nums ui-transition inline-flex h-8 min-w-8 items-center justify-center rounded-lg border border-slate-900/12 bg-white px-2.5 text-[13px] text-[#475569] hover:bg-[#eef2f7]"
            >
              {totalPages}
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="ui-transition inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-900/12 bg-white text-[#475569] hover:bg-[#eef2f7] disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Trang sau"
        >
          <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}

export default Pagination;
