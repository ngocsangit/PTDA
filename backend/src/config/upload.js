import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import { env } from './env.js';
import { AppError } from '../common/utils/AppError.js';

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

/**
 * Tạo middleware multer nhận đúng MỘT ảnh.
 * - Tên file do server sinh (không dùng tên client gửi) để tránh ghi đè và path traversal.
 * - Phần mở rộng lấy từ mimetype đã được whitelist.
 */
export function createImageUpload({ dir, maxSizeBytes, allowedMimeTypes }) {
  fs.mkdirSync(dir, { recursive: true });

  return multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, dir),
      filename: (_req, file, cb) => cb(null, `${Date.now()}-${randomUUID()}${MIME_TO_EXT[file.mimetype]}`),
    }),
    limits: { fileSize: maxSizeBytes, files: 1 },
    fileFilter: (_req, file, cb) => {
      if (allowedMimeTypes.includes(file.mimetype)) return cb(null, true);
      return cb(new AppError(400, 'INVALID_FILE_TYPE', 'Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP.'));
    },
  });
}

// Ảnh thuốc (admin tải lên, công khai qua /uploads/medicines). Tối đa 2MB.
export const MEDICINE_IMAGE_URL_PREFIX = '/uploads/medicines';
export const medicineImageDir = path.join(env.uploadDir, 'medicines');
export const uploadMedicineImage = createImageUpload({
  dir: medicineImageDir,
  maxSizeBytes: 2 * 1024 * 1024,
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
}).single('image');

// Ảnh đơn thuốc (BE2 dùng, lưu ngoài thư mục công khai). Tối đa 5MB, chỉ jpg/png khớp CHECK trong DB.
export const uploadPrescriptionImage = createImageUpload({
  dir: env.prescriptionDir,
  maxSizeBytes: 5 * 1024 * 1024,
  allowedMimeTypes: ['image/jpeg', 'image/png'],
}).single('image');
