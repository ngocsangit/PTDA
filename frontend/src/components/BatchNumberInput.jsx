import { useMemo } from 'react';
import {
  buildBatchNumberSuggestions,
  isDuplicateBatchNumber,
} from '../utils/batchSuggestions';
import { CodeSuggestInput } from './CodeSuggestInput';

export function BatchNumberInput({
  id = 'batch-number-input',
  label = 'Số lô',
  required = false,
  value,
  onChange,
  medicineCode,
  expiryDate,
  existingBatches = [],
  placeholder,
}) {
  const existingList = useMemo(
    () =>
      existingBatches
        .map((item) => (typeof item === 'string' ? item : item?.batchNumber))
        .filter(Boolean),
    [existingBatches],
  );

  const suggestions = useMemo(
    () =>
      buildBatchNumberSuggestions({
        medicineCode,
        expiryDate,
        existingBatches: existingList,
      }),
    [medicineCode, expiryDate, existingList],
  );

  const isDuplicate = useMemo(
    () => isDuplicateBatchNumber(value, existingList),
    [value, existingList],
  );

  const helperText =
    existingList.length > 0 ? (
      <span>
        Lô đã có:{' '}
        <span className="font-mono-code">
          {existingList.slice(0, 3).join(', ')}
          {existingList.length > 3 ? ` (+${existingList.length - 3})` : ''}
        </span>
      </span>
    ) : (
      ''
    );

  return (
    <CodeSuggestInput
      id={id}
      label={label}
      required={required}
      value={value}
      onChange={onChange}
      maxLength={80}
      placeholder={placeholder || suggestions[0]?.value || 'VD: LOT-TH001-26A'}
      suggestions={suggestions}
      duplicateMessage={
        isDuplicate
          ? 'Số lô này đã tồn tại cho thuốc đang chọn. Hãy chọn gợi ý khác bên trên.'
          : ''
      }
      helperText={helperText}
    />
  );
}
