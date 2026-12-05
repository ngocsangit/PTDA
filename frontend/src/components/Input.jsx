const baseFieldClass =
  'ui-transition w-full rounded-lg border bg-white text-[14px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#0052cc] focus:outline-none focus:ring-2 focus:ring-[#0052cc]/15 disabled:cursor-not-allowed disabled:bg-[#f1f5f9] disabled:text-[#64748b]';

export function FormField({ label, htmlFor, required, hint, error, children, className = '' }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={htmlFor} className="text-[13px] font-medium text-[#0f172a]">
          {label}
          {required && <span className="ml-0.5 text-[#dc2626]">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-[12px] text-[#dc2626]">{error}</p>
      ) : hint ? (
        <p className="text-[12px] text-[#64748b]">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({
  label,
  id,
  name,
  required,
  hint,
  error,
  leftIcon,
  className = '',
  inputClassName = '',
  ...props
}) {
  const fieldId = id || name;
  return (
    <FormField label={label} htmlFor={fieldId} required={required} hint={hint} error={error} className={className}>
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3 text-[#64748b]">{leftIcon}</span>
        )}
        <input
          id={fieldId}
          name={name}
          className={`${baseFieldClass} h-10 ${leftIcon ? 'pl-9 pr-3' : 'px-3'} ${
            error ? 'border-[#dc2626]' : 'border-slate-900/14 hover:border-slate-900/25'
          } ${inputClassName}`}
          {...props}
        />
      </div>
    </FormField>
  );
}

export function Select({
  label,
  id,
  name,
  required,
  hint,
  error,
  children,
  className = '',
  selectClassName = '',
  ...props
}) {
  const fieldId = id || name;
  return (
    <FormField label={label} htmlFor={fieldId} required={required} hint={hint} error={error} className={className}>
      <select
        id={fieldId}
        name={name}
        className={`${baseFieldClass} h-10 px-3 ${
          error ? 'border-[#dc2626]' : 'border-slate-900/14 hover:border-slate-900/25'
        } ${selectClassName}`}
        {...props}
      >
        {children}
      </select>
    </FormField>
  );
}

export function Textarea({
  label,
  id,
  name,
  required,
  hint,
  error,
  rows = 3,
  className = '',
  textareaClassName = '',
  ...props
}) {
  const fieldId = id || name;
  return (
    <FormField label={label} htmlFor={fieldId} required={required} hint={hint} error={error} className={className}>
      <textarea
        id={fieldId}
        name={name}
        rows={rows}
        className={`${baseFieldClass} py-2.5 px-3 ${
          error ? 'border-[#dc2626]' : 'border-slate-900/14 hover:border-slate-900/25'
        } ${textareaClassName}`}
        {...props}
      />
    </FormField>
  );
}

export default Input;

