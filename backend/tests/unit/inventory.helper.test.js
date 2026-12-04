import test from 'node:test';
import assert from 'node:assert/strict';
import { allocateFefo, getExpiryStatus, mergeItems } from '../../src/modules/inventory/inventory.helper.js';

const d = (s) => new Date(`${s}T00:00:00Z`);
const batches = [
  { id: 3, expiryDate: d('2028-01-01'), remainingQty: 50 },
  { id: 1, expiryDate: d('2027-01-01'), remainingQty: 10 },
  { id: 2, expiryDate: d('2027-06-01'), remainingQty: 20 },
];

test('FEFO: lấy từ lô hết hạn sớm nhất trước, kể cả khi danh sách chưa sắp xếp', () => {
  assert.deepEqual(allocateFefo(batches, 5), [{ batchId: 1, quantity: 5 }]);
});

test('FEFO: một đơn có thể lấy từ nhiều lô', () => {
  assert.deepEqual(allocateFefo(batches, 25), [
    { batchId: 1, quantity: 10 },
    { batchId: 2, quantity: 15 },
  ]);
});

test('FEFO: lấy đúng bằng tổng tồn thì đủ, vượt 1 đơn vị thì trả null', () => {
  assert.equal(allocateFefo(batches, 80).length, 3);
  assert.equal(allocateFefo(batches, 81), null);
});

test('FEFO: bỏ qua lô hết hàng; không có lô thì null', () => {
  assert.deepEqual(allocateFefo([{ id: 1, expiryDate: d('2027-01-01'), remainingQty: 0 }, ...batches.slice(0, 1)], 5), [
    { batchId: 3, quantity: 5 },
  ]);
  assert.equal(allocateFefo([], 1), null);
});

test('FEFO: cùng hạn dùng thì lô id nhỏ hơn đi trước', () => {
  const same = [
    { id: 9, expiryDate: d('2027-01-01'), remainingQty: 5 },
    { id: 4, expiryDate: d('2027-01-01'), remainingQty: 5 },
  ];
  assert.equal(allocateFefo(same, 1)[0].batchId, 4);
});

test('getExpiryStatus: hết hạn / sắp hết hạn / còn hạn', () => {
  const today = d('2026-12-04');
  assert.equal(getExpiryStatus(d('2026-12-04'), today), 'EXPIRED'); // hết hạn đúng hôm nay: không bán nữa
  assert.equal(getExpiryStatus(d('2026-11-01'), today), 'EXPIRED');
  assert.equal(getExpiryStatus(d('2027-01-15'), today), 'EXPIRING_SOON');
  assert.equal(getExpiryStatus(d('2027-12-01'), today), 'OK');
});

test('mergeItems: gộp các dòng cùng thuốc', () => {
  assert.deepEqual(
    mergeItems([
      { medicineId: 1, quantity: 2 },
      { medicineId: 2, quantity: 1 },
      { medicineId: 1, quantity: 3 },
    ]),
    [
      { medicineId: 1, quantity: 5 },
      { medicineId: 2, quantity: 1 },
    ],
  );
});
