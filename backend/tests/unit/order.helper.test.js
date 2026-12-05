import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOrderTotals,
  calculateShippingFee,
  canTransitionOrderStatus,
  DELIVERY_METHOD,
  formatFullAddress,
  generateOrderCode,
} from '../../src/modules/order/order.helper.js';
import { ADDRESS_AREA } from '../../src/common/constants/addressArea.js';
import { ORDER_STATUS } from '../../src/common/constants/orderStatus.js';

test('calculateShippingFee: PICKUP luôn miễn phí, DELIVERY tính theo khu vực', () => {
  assert.equal(calculateShippingFee(DELIVERY_METHOD.PICKUP, ADDRESS_AREA.OTHER_PROVINCE), 0);
  assert.equal(calculateShippingFee(DELIVERY_METHOD.DELIVERY, ADDRESS_AREA.INNER_CITY), 15000);
  assert.equal(calculateShippingFee(DELIVERY_METHOD.DELIVERY, ADDRESS_AREA.OUTER_CITY), 25000);
  assert.equal(calculateShippingFee(DELIVERY_METHOD.DELIVERY, ADDRESS_AREA.OTHER_PROVINCE), 35000);
});

test('calculateOrderTotals: tính đúng tiền hàng, phí giao, giảm giá và không âm', () => {
  const result = calculateOrderTotals({
    items: [
      { unitPrice: 48000, quantity: 2 },
      { unitPrice: 44000, quantity: 1 },
    ],
    deliveryMethod: DELIVERY_METHOD.DELIVERY,
    area: ADDRESS_AREA.INNER_CITY,
    discountAmount: 14000,
  });

  assert.deepEqual(result, {
    subtotalAmount: 140000,
    shippingFee: 15000,
    discountAmount: 14000,
    totalAmount: 141000,
  });

  // Giảm giá vượt quá tiền hàng sẽ bị giới hạn bằng tiền hàng.
  const capped = calculateOrderTotals({
    items: [{ unitPrice: 50000, quantity: 1 }],
    deliveryMethod: DELIVERY_METHOD.PICKUP,
    discountAmount: 80000,
  });
  assert.equal(capped.discountAmount, 50000);
  assert.equal(capped.totalAmount, 0);
});

test('canTransitionOrderStatus: cho phép chuyển đúng thứ tự và từ chối nhảy cóc hoặc đi ngược', () => {
  // Luồng DELIVERY chuẩn
  assert.equal(canTransitionOrderStatus(ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED), true);
  assert.equal(canTransitionOrderStatus(ORDER_STATUS.CONFIRMED, ORDER_STATUS.PROCESSING), true);
  assert.equal(canTransitionOrderStatus(ORDER_STATUS.PROCESSING, ORDER_STATUS.SHIPPING), true);
  assert.equal(canTransitionOrderStatus(ORDER_STATUS.SHIPPING, ORDER_STATUS.COMPLETED), true);

  // Luồng PICKUP bỏ qua SHIPPING
  assert.equal(canTransitionOrderStatus(ORDER_STATUS.PROCESSING, ORDER_STATUS.COMPLETED, DELIVERY_METHOD.PICKUP), true);
  assert.equal(canTransitionOrderStatus(ORDER_STATUS.PROCESSING, ORDER_STATUS.SHIPPING, DELIVERY_METHOD.PICKUP), false);

  // Từ chối nhảy cóc, đi ngược và đổi trạng thái cuối
  assert.equal(canTransitionOrderStatus(ORDER_STATUS.PENDING, ORDER_STATUS.SHIPPING), false);
  assert.equal(canTransitionOrderStatus(ORDER_STATUS.SHIPPING, ORDER_STATUS.CONFIRMED), false);
  assert.equal(canTransitionOrderStatus(ORDER_STATUS.COMPLETED, ORDER_STATUS.CANCELLED), false);
  assert.equal(canTransitionOrderStatus(ORDER_STATUS.CANCELLED, ORDER_STATUS.CONFIRMED), false);
});

test('formatFullAddress và generateOrderCode: tạo chuỗi sạch và mã đơn đúng định dạng', () => {
  assert.equal(
    formatFullAddress({ streetAddress: 'Số 12', ward: '', district: 'Cầu Giấy', city: 'Hà Nội' }),
    'Số 12, Cầu Giấy, Hà Nội',
  );
  const code = generateOrderCode(new Date('2026-12-05T00:00:00Z'));
  assert.match(code, /^DH20261205-[A-F0-9]{6}$/);
});