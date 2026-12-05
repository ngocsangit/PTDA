import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Thư mục gốc của backend (chứa package.json), dùng để đổi đường dẫn tương đối thành tuyệt đối.
const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const required = ['DATABASE_URL', 'JWT_SECRET'];
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Thiếu biến môi trường bắt buộc: ${key}. Hãy copy .env.example thành .env rồi điền giá trị.`);
  }
}

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const PLACEHOLDER_SECRET = 'YOUR_RANDOM_SECRET';

// Chặn khóa JWT mặc định/yếu khi chạy thật; ở môi trường dev chỉ cảnh báo.
const secretIsWeak = process.env.JWT_SECRET === PLACEHOLDER_SECRET || process.env.JWT_SECRET.length < 32;
if (secretIsWeak) {
  const message = 'JWT_SECRET đang yếu hoặc là giá trị mẫu (cần ít nhất 32 ký tự ngẫu nhiên).';
  if (isProduction) throw new Error(message);
  console.warn(`[env] Cảnh báo: ${message}`);
}

const resolveDir = (value) => path.resolve(backendRoot, value);

export const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT || 5001),
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  // Có thể khai báo nhiều origin, ngăn cách bằng dấu phẩy.
  clientOrigins: (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 10),
  // Thư mục ảnh thuốc (công khai, được phục vụ qua /uploads).
  uploadDir: resolveDir(process.env.UPLOAD_DIR || 'uploads'),
  // Thư mục ảnh đơn thuốc (riêng tư, KHÔNG phục vụ công khai; chỉ truy cập qua API kiểm tra quyền).
  prescriptionDir: resolveDir(process.env.PRESCRIPTION_DIR || 'storage/prescriptions'),
  paymentMode: process.env.PAYMENT_MODE || 'sandbox',
  googleMapsApiKey: (process.env.GOOGLE_MAPS_API_KEY || '').trim(),
};

if (!Number.isInteger(env.port) || env.port < 1 || env.port > 65535) {
  throw new Error('PORT phải là số nguyên từ 1 đến 65535.');
}
if (!Number.isInteger(env.bcryptRounds) || env.bcryptRounds < 4 || env.bcryptRounds > 15) {
  throw new Error('BCRYPT_ROUNDS phải là số nguyên từ 4 đến 15.');
}
