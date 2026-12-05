function normalizeCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

/**
 * Tìm thuốc khác đang dùng cùng mã code (bỏ qua thuốc đang chỉnh sửa nếu có excludeId).
 */
export function findDuplicateMedicine(code, existingMedicines = [], excludeId = null) {
  const target = normalizeCode(code);
  if (!target) return null;
  return (
    existingMedicines.find(
      (med) => med && med.id !== excludeId && normalizeCode(med.code) === target,
    ) || null
  );
}

/**
 * Sinh gợi ý mã thuốc theo thứ tự tăng dần dựa trên toàn bộ danh sách mã thuốc hiện có.
 */
export function buildMedicineCodeSuggestions({
  existingMedicines = [],
  excludeId = null,
  currentInput = '',
} = {}) {
  const existingSet = new Set(
    existingMedicines
      .filter((med) => med && med.id !== excludeId)
      .map((med) => normalizeCode(med.code))
      .filter(Boolean),
  );

  // Tìm số lớn nhất theo prefix chuẩn TH (mặc định tối thiểu 3 chữ số: TH001 -> TH051)
  const prefixMax = new Map();
  const prefixPad = new Map();

  for (const code of existingSet) {
    const match = code.match(/^([A-Z_-]+?)(\d+)$/);
    if (!match) continue;
    const [, prefix, digits] = match;
    const num = Number(digits);
    if (!Number.isFinite(num)) continue;
    prefixMax.set(prefix, Math.max(prefixMax.get(prefix) ?? 0, num));
    prefixPad.set(prefix, Math.max(prefixPad.get(prefix) ?? 3, digits.length));
  }

  const suggestions = [];
  const seen = new Set();

  const pushNextForPrefix = (prefix, count, hintPrefix = 'Theo thứ tự') => {
    let n = (prefixMax.get(prefix) ?? 0) + 1;
    const width = prefixPad.get(prefix) ?? 3;
    let added = 0;
    let guard = 0;
    while (added < count && guard < 200) {
      guard += 1;
      const candidate = `${prefix}${String(n).padStart(width, '0')}`;
      if (!existingSet.has(candidate) && !seen.has(candidate)) {
        seen.add(candidate);
        suggestions.push({ value: candidate, hint: `${hintPrefix} #${n}` });
        added += 1;
      }
      n += 1;
    }
  };

  // Nếu người dùng đang gõ prefix riêng (khác TH, VD: VIT hoặc THUOC) thì ưu tiên gợi ý thêm theo prefix đó
  const typed = normalizeCode(currentInput);
  const typedMatch = typed.match(/^([A-Z_-]{2,15}?)(\d*)$/);
  if (typedMatch) {
    const typedPrefix = typedMatch[1];
    if (typedPrefix && typedPrefix !== 'TH') {
      pushNextForPrefix(typedPrefix, 2, `Mã ${typedPrefix}`);
    }
  }

  // Luôn gợi ý các mã kế tiếp chuẩn TH (VD: TH051, TH052, TH053)
  pushNextForPrefix('TH', 3, 'Theo thứ tự');

  return {
    suggestions: suggestions.slice(0, 4),
    highestThCode: prefixMax.has('TH')
      ? `TH${String(prefixMax.get('TH')).padStart(prefixPad.get('TH') ?? 3, '0')}`
      : null,
  };
}
