import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

let nextId = 1;

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

const STYLES = {
  success: 'border-[#0e8a4d]/20 bg-white text-[#0f172a]',
  error: 'border-[#dc2626]/20 bg-white text-[#0f172a]',
  info: 'border-[#0052cc]/20 bg-white text-[#0f172a]',
};

const ICON_COLORS = {
  success: 'text-[#0e8a4d]',
  error: 'text-[#dc2626]',
  info: 'text-[#0052cc]',
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (message, { type = 'info', duration = 3800 } = {}) => {
      const id = nextId++;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      if (duration > 0) {
        window.setTimeout(() => dismiss(id), duration);
      }
      return id;
    },
    [dismiss],
  );

  const api = useMemo(
    () => ({
      show,
      success: (msg, opts) => show(msg, { ...opts, type: 'success' }),
      error: (msg, opts) => show(msg, { ...opts, type: 'error', duration: 4800 }),
      info: (msg, opts) => show(msg, { ...opts, type: 'info' }),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2 sm:right-6 sm:bottom-6"
      >
        {toasts.map((toast) => {
          const Icon = ICONS[toast.type] || Info;
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto fade-rise flex items-start gap-2.5 rounded-xl border p-3.5 shadow-[0_8px_24px_rgba(15,23,42,0.08)] ${STYLES[toast.type] || STYLES.info}`}
              role="status"
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${ICON_COLORS[toast.type]}`} strokeWidth={1.75} />
              <p className="flex-1 text-[13px] leading-5 text-[#0f172a]">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="ui-transition rounded-md p-1 text-[#64748b] hover:bg-[#eef2f7] hover:text-[#0f172a]"
                aria-label="Đóng thông báo"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast phải dùng bên trong ToastProvider');
  return ctx;
}
