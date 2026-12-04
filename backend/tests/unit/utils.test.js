import test from 'node:test';
import assert from 'node:assert/strict';
import { removeVietnameseAccents, normalizeKeyword } from '../../src/common/utils/text.js';
import { buildPagination, toSkipTake } from '../../src/common/utils/pagination.js';
import { diffObjects, maskSensitive, toPlain } from '../../src/modules/audit/audit.helper.js';

test('removeVietnameseAccents bỏ dấu và xử lý đ/Đ', () => {
  assert.equal(removeVietnameseAccents('Thuốc ho Prospan'), 'Thuoc ho Prospan');
  assert.equal(removeVietnameseAccents('Đau đầu - Hạ sốt'), 'Dau dau - Ha sot');
});

test('normalizeKeyword gộp khoảng trắng thừa', () => {
  assert.equal(normalizeKeyword('  thuốc   ho  '), 'thuốc ho');
});

test('toSkipTake giới hạn page/limit hợp lý', () => {
  assert.deepEqual(toSkipTake({ page: 3, limit: 10 }), { page: 3, limit: 10, skip: 20, take: 10 });
  assert.equal(toSkipTake({ page: -5, limit: 99999 }).limit, 100);
  assert.equal(toSkipTake({ page: 'abc' }).page, 1);
});

test('buildPagination tính tổng số trang', () => {
  assert.deepEqual(buildPagination({ page: 1, limit: 10 }, 25), { page: 1, limit: 10, total: 25, totalPages: 3 });
  assert.equal(buildPagination({ page: 1, limit: 10 }, 0).totalPages, 1);
});

test('maskSensitive che mật khẩu/token ở mọi cấp, giữ nguyên trường thường', () => {
  const masked = maskSensitive({
    email: 'a@b.c',
    password: 'x',
    nested: { accessToken: 'y', ok: 1 },
    list: [{ passwordHash: 'z' }],
  });
  assert.deepEqual(masked, {
    email: 'a@b.c',
    password: '***',
    nested: { accessToken: '***', ok: 1 },
    list: [{ passwordHash: '***' }],
  });
});

test('toPlain đổi Decimal và Date về giá trị JSON', () => {
  const fakeDecimal = { toNumber: () => 48000 };
  assert.deepEqual(toPlain({ price: fakeDecimal, at: new Date('2026-01-01T00:00:00Z') }), {
    price: 48000,
    at: '2026-01-01T00:00:00.000Z',
  });
});

test('diffObjects chỉ trả các trường thay đổi; không đổi thì null', () => {
  assert.deepEqual(diffObjects({ price: 1000, name: 'A' }, { price: 1200, name: 'A' }), {
    oldValue: { price: 1000 },
    newValue: { price: 1200 },
  });
  assert.equal(diffObjects({ a: 1 }, { a: 1 }), null);
});
