import { useMemo, useState } from 'react';
import { AlertCircle, Lightbulb } from 'lucide-react';

export function CodeSuggestInput({
  id,
  label,
  required = false,
  value,
  onChange,
  placeholder,
  maxLength = 50,
  suggestions = [],
  duplicateMessage = '',
  helperText = '',
  filterByInput = true,
}) {
  const [focused, setFocused] = useState(false);

  const visibleDropdownSuggestions = useMemo(() => {
    if (!filterByInput) return suggestions;
    const q = String(value || '').trim().toUpperCase();
    if (!q) return suggestions;
    const matched = suggestions.filter(
      (s) => s.value.includes(q) || s.hint.toUpperCase().includes(q),
    );
    return matched.length > 0 ? matched : suggestions;
  }, [suggestions, value, filterByInput]);

  const selectSuggestion = (nextVal) => {
    onChange(nextVal);
    setFocused(false);
  };

  const hasDuplicate = Boolean(duplicateMessage);

  return (
    <div className="relative flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-medium text-[#0f172a]">
          {label}
          {required && <span className="ml-0.5 text-[#dc2626]">*</span>}
        </label>
        {suggestions[0] && (
          <button
            type="button"
            onClick={() => selectSuggestion(suggestions[0].value)}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0052cc] hover:underline"
            title={`Điền nhanh ${suggestions[0].value}`}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            Gợi ý nhanh
          </button>
        )}
      </div>

      <input
        id={id}
        type="text"
        required={required}
        maxLength={maxLength}
        autoComplete="off"
        value={value}
        placeholder={placeholder || suggestions[0]?.value || ''}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          window.setTimeout(() => setFocused(false), 160);
        }}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        className={`font-mono-code ui-transition h-10 w-full rounded-lg border px-3 text-[14px] placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 ${
          hasDuplicate
            ? 'border-[#dc2626] bg-[#fef2f2]/50 text-[#b91c1c] focus:border-[#dc2626] focus:ring-[#dc2626]/20'
            : 'border-slate-900/14 bg-white text-[#0f172a] focus:border-[#0052cc] focus:ring-[#0052cc]/15'
        }`}
      />

      {focused && visibleDropdownSuggestions.length > 0 && (
        <ul className="absolute top-[66px] right-0 left-0 z-40 max-h-48 overflow-y-auto rounded-xl border border-slate-900/12 bg-white py-1 shadow-lg">
          {visibleDropdownSuggestions.map((s) => (
            <li key={s.value}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectSuggestion(s.value);
                }}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[12px] hover:bg-[#eef4ff]"
              >
                <span className="font-mono-code font-semibold text-[#0047b3]">{s.value}</span>
                <span className="text-[#64748b]">{s.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[11px] text-[#64748b]">Gợi ý:</span>
          {suggestions.slice(0, 3).map((s) => {
            const active = String(value || '').trim().toUpperCase() === s.value;
            return (
              <button
                key={s.value}
                type="button"
                onClick={() => selectSuggestion(s.value)}
                className={`font-mono-code ui-transition rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                  active
                    ? 'border-[#0052cc] bg-[#0052cc] text-white'
                    : 'border-[#0052cc]/20 bg-[#f2f7ff] text-[#0047b3] hover:border-[#0052cc] hover:bg-[#e8f1ff]'
                }`}
                title={s.hint}
              >
                {s.value}
              </button>
            );
          })}
        </div>
      )}

      {hasDuplicate ? (
        <p role="alert" className="flex items-start gap-1.5 text-[12px] font-medium text-[#dc2626]">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{duplicateMessage}</span>
        </p>
      ) : helperText ? (
        <div className="text-[11px] text-[#64748b]">{helperText}</div>
      ) : null}
    </div>
  );
}
