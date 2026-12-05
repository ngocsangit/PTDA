function normalizeBatchCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

function normalizeMedicineCode(code) {
  const cleaned = String(code || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
  return cleaned || 'THUOC';
}

function findNextSequentialBatch(prefix, existingSet) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let i = 0; i < letters.length; i += 1) {
    const candidate = `${prefix}${letters[i]}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }
  for (let n = 1; n <= 99; n += 1) {
    const candidate = `${prefix}${String(n).padStart(2, '0')}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }
  return `${prefix}${String(Date.now()).slice(-4)}`;
}

/**
 * Tạo danh sách gợi ý tên lô hợp lệ, không trùng với các lô đã có của thuốc.
 */
export function buildBatchNumberSuggestions({
  medicineCode,
  expiryDate,
  existingBatches = [],
} = {}) {
  const code = normalizeMedicineCode(medicineCode);
  const existingSet = new Set(
    existingBatches
      .map((item) => normalizeBatchCode(typeof item === 'string' ? item : item?.batchNumber))
      .filter(Boolean),
  );

  const now = new Date();
  const nowYy = String(now.getFullYear()).slice(-2);
  const yymmdd = `${nowYy}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate(),
  ).padStart(2, '0')}`;

  const candidates = [];
  const seenValues = new Set();

  const pushCandidate = (value, hint) => {
    const norm = normalizeBatchCode(value);
    if (!norm || existingSet.has(norm) || seenValues.has(norm)) return;
    seenValues.add(norm);
    candidates.push({ value: norm, hint });
  };

  // 1. Theo năm hạn sử dụng nếu có (VD: LOT-TH001-27A)
  const expYearMatch = String(expiryDate || '').match(/^(\d{4})-\d{2}-\d{2}$/);
  if (expYearMatch) {
    const expYy = expYearMatch[1].slice(-2);
    pushCandidate(
      findNextSequentialBatch(`LOT-${code}-${expYy}`, existingSet),
      `Theo năm HSD 20${expYy}`,
    );
  }

  // 2. Theo năm nhập hiện tại (VD: LOT-TH001-26A, 26B...)
  pushCandidate(
    findNextSequentialBatch(`LOT-${code}-${nowYy}`, existingSet),
    `Theo năm nhập 20${nowYy}`,
  );

  // 3. Theo ngày nhập hôm nay (VD: LOT-TH001-261205)
  let dateCandidate = `LOT-${code}-${yymmdd}`;
  if (existingSet.has(dateCandidate)) {
    for (let idx = 2; idx <= 99; idx += 1) {
      const next = `${dateCandidate}-${idx}`;
      if (!existingSet.has(next)) {
        dateCandidate = next;
        break;
      }
    }
  }
  pushCandidate(dateCandidate, 'Theo ngày hôm nay');

  // 4. Theo số thứ tự ngắn (VD: LOT-TH001-001)
  for (let idx = existingSet.size + 1; idx <= existingSet.size + 50; idx += 1) {
    const seqCandidate = `LOT-${code}-${String(idx).padStart(3, '0')}`;
    if (!existingSet.has(seqCandidate)) {
      pushCandidate(seqCandidate, 'Theo số thứ tự');
      break;
    }
  }

  return candidates;
}

export function isDuplicateBatchNumber(value, existingBatches = []) {
  const target = normalizeBatchCode(value);
  if (!target) return false;
  return existingBatches.some(
    (item) => normalizeBatchCode(typeof item === 'string' ? item : item?.batchNumber) === target,
  );
}
