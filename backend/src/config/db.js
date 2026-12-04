import { PrismaClient } from '@prisma/client';

// Một PrismaClient duy nhất cho toàn ứng dụng. Chỉ các file *.repository.js được import biến này.
export const prisma = new PrismaClient();

export async function connectDatabase() {
  await prisma.$connect();
  console.log('Database connected.');
}

export async function disconnectDatabase() {
  await prisma.$disconnect();
}

/**
 * Chạy `work` trong một transaction. Service dùng hàm này thay vì gọi prisma.$transaction
 * trực tiếp, để service không phải import Prisma (chỉ repository được gọi Prisma).
 * `work` nhận tham số `tx` và truyền tiếp xuống repository.
 */
export function withTransaction(work) {
  return prisma.$transaction(work, { timeout: 15000 });
}
