import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertPromotionApplicable,
  calculateDiscount,
  getPromotionStatus,
} from '../../src/modules/promotion/promotion.helper.js';

const percent = { discountType: 'PERCENT', discountValue: 10, maxDiscountAmt: 30000 };
const amount = { discountType: 'AMOUNT', discountValue: 50000, maxDiscountAmt: null };

test('PERCENT: giảm theo %, làm tròn xuống', () => {
  assert.equal(calculateDiscount(percent, 100000), 10000);
  assert.equal(calculateDiscount({ ...percent, discountValue: 15, maxDiscountAmt: null }, 99999), 14999);
});

test('PERCENT: bị chặn bởi mức giảm tối đa', () => {
  assert.equal(calculateDiscount(percent, 1000000), 30000);
});

test('AMOUNT: trừ số tiền cố định', () => {
  assert.equal(calculateDiscount(amount, 200000), 50000);
});

test('Tiền giảm không bao giờ vượt quá giá trị đơn', () => {
  assert.equal(calculateDiscount(amount, 30000), 30000);
  assert.equal(calculateDiscount(amount, 0), 0);
});

const base = {
  isActive: true,
  startDate: new Date('2026-01-01T00:00:00Z'),
  endDate: new Date('2026-12-31T00:00:00Z'),
  maxUses: 10,
  usedCount: 0,
  minOrderValue: 100000,
};
const now = new Date('2026-06-01T00:00:00Z');

test('getPromotionStatus phân loại đúng trạng thái', () => {
  assert.equal(getPromotionStatus(base, now), 'ACTIVE');
  assert.equal(getPromotionStatus({ ...base, isActive: false }, now), 'INACTIVE');
  assert.equal(getPromotionStatus({ ...base, startDate: new Date('2026-07-01T00:00:00Z') }, now), 'UPCOMING');
  assert.equal(getPromotionStatus({ ...base, endDate: new Date('2026-05-01T00:00:00Z') }, now), 'EXPIRED');
  assert.equal(getPromotionStatus({ ...base, usedCount: 10 }, now), 'USED_UP');
});

test('assertPromotionApplicable: mã hợp lệ thì không ném lỗi', () => {
  assert.doesNotThrow(() => assertPromotionApplicable(base, 100000, now));
});

test('assertPromotionApplicable: ném đúng errorCode cho từng lý do', () => {
  const codeOf = (promo, subtotal) => {
    try {
      assertPromotionApplicable(promo, subtotal, now);
    } catch (e) {
      return e.errorCode;
    }
    return null;
  };
  assert.equal(codeOf({ ...base, isActive: false }, 200000), 'PROMOTION_INACTIVE');
  assert.equal(codeOf({ ...base, endDate: new Date('2026-05-01T00:00:00Z') }, 200000), 'PROMOTION_EXPIRED');
  assert.equal(codeOf({ ...base, usedCount: 10 }, 200000), 'PROMOTION_USED_UP');
  assert.equal(codeOf(base, 99999), 'MIN_ORDER_NOT_MET');
});
