import { useEffect, useState } from 'react';
import { Button } from './Button';
import { Textarea } from './Input';
import { Modal } from './Modal';

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Xác nhận',
  cancelText = 'Hủy',
  variant = 'danger',
  loading = false,
  reasonLabel,
  reasonPlaceholder,
  reasonRequired = false,
  reasonMinLength = 0,
  reasonMaxLength,
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setReason('');
      setError('');
    }
  }, [open]);

  const handleConfirm = () => {
    const trimmed = reason.trim();
    if (reasonLabel && reasonRequired && trimmed.length < Math.max(1, reasonMinLength)) {
      setError(
        reasonMinLength > 0
          ? `Vui lòng nhập ít nhất ${reasonMinLength} ký tự`
          : 'Vui lòng nhập nội dung',
      );
      return;
    }
    if (reasonLabel && trimmed && reasonMinLength > 0 && trimmed.length < reasonMinLength) {
      setError(`Vui lòng nhập ít nhất ${reasonMinLength} ký tự`);
      return;
    }
    onConfirm?.(trimmed || undefined);
  };

  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {cancelText}
          </Button>
          <Button variant={variant} onClick={handleConfirm} loading={loading}>
            {confirmText}
          </Button>
        </>
      }
    >
      <p className="text-[14px] leading-6 text-[#475569]">{message}</p>
      {reasonLabel && (
        <div className="mt-4">
          <Textarea
            label={reasonLabel}
            required={reasonRequired}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError('');
            }}
            placeholder={reasonPlaceholder}
            maxLength={reasonMaxLength}
            error={error}
            rows={3}
          />
        </div>
      )}
    </Modal>
  );
}

export default ConfirmDialog;
