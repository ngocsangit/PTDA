/**
 * Kiểm thử tích hợp cho các module của BE1: chạy API thật trên MySQL đã nạp 01_schema.sql + 02_seed.sql.
 * Chạy:  npm run test:integration
 * Yêu cầu: MySQL đang chạy, .env trỏ đúng DB. Test tạo dữ liệu có hậu tố ngẫu nhiên nên chạy lại được nhiều lần.
 * Test KHÔNG sửa dữ liệu seed (đã dọn sau khi chạy), trừ việc thêm bản ghi mới.
 */
import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import app from '../../src/app.js';
import { prisma, withTransaction } from '../../src/config/db.js';
import { inventoryService } from '../../src/modules/inventory/inventory.service.js';
import { promotionService } from '../../src/modules/promotion/promotion.service.js';

const run = Date.now().toString(36).toUpperCase();
const randomPhone = () => `09${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;
const PASSWORD = 'Matkhau@123';

let server;
let baseUrl;

async function api(method, path, { token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = typeof body === 'string' ? body : JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}/api/v1${path}`, { method, headers, body: payload });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* không phải JSON */
  }
  return { status: res.status, body: json, headers: res.headers };
}

const login = async (email, password) => api('POST', '/auth/login', { body: { email, password } });
const tokenOf = async (email, password) => (await login(email, password)).body.data.token;

async function registerCustomer(label) {
  const email = `${label}.${run}@test.vn`.toLowerCase();
  const res = await api('POST', '/auth/register', {
    body: { fullName: `Test ${label}`, email, phone: randomPhone(), password: PASSWORD },
  });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return { email, id: res.body.data.id, token: await tokenOf(email, PASSWORD) };
}

// Chờ nhật ký (ghi sau khi response kết thúc) xuất hiện.
async function waitForAudit(adminToken, query, predicate) {
  for (let i = 0; i < 20; i += 1) {
    const res = await api('GET', `/admin/audit-logs?${query}`, { token: adminToken });
    const found = res.body.data.items.find(predicate);
    if (found) return found;
    await new Promise((r) => setTimeout(r, 100));
  }
  return null;
}

let adminToken;
let customerToken; // an.nguyen (seed)
const createdOrderIds = [];

// Đơn hàng tối thiểu để có khóa ngoại cho bảng xuat_kho (module Order là của BE2 nên test tự dựng).
async function createTestOrder() {
  const order = await prisma.order.create({
    data: {
      orderCode: `TEST-${run}-${createdOrderIds.length}`,
      userId: 2,
      recipientName: 'Test',
      recipientPhone: '0900000000',
      shippingAddress: 'Test',
      subtotalAmount: 1000,
      totalAmount: 1000,
    },
  });
  createdOrderIds.push(order.id);
  return order;
}

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  adminToken = await tokenOf('admin@pharmacity.vn', 'Admin@123');
  customerToken = await tokenOf('an.nguyen@gmail.com', 'Customer@123');
});

after(async () => {
  await prisma.stockOut.deleteMany({ where: { orderId: { in: createdOrderIds } } });
  await prisma.order.deleteMany({ where: { id: { in: createdOrderIds } } });
  await new Promise((resolve) => server.close(resolve));
  await prisma.$disconnect();
});

describe('Hạ tầng chung', () => {
  test('health check và header bảo mật', async () => {
    const res = await api('GET', '/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.headers.get('x-powered-by'), null);
  });

  test('API không tồn tại -> 404 đúng định dạng lỗi', async () => {
    const res = await api('GET', '/khong-ton-tai');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.equal(res.body.errorCode, 'NOT_FOUND');
  });

  test('JSON sai cú pháp -> 400 (không phải 500)', async () => {
    const res = await api('POST', '/auth/login', { body: '{"email": ' });
    assert.equal(res.status, 400);
    assert.equal(res.body.errorCode, 'VALIDATION_ERROR');
  });

  test('Swagger UI truy cập được', async () => {
    const res = await fetch(`${baseUrl}/api-docs/`);
    assert.equal(res.status, 200);
  });
});

describe('Xác thực & tài khoản (US01)', () => {
  test('đăng ký thành công: role CUSTOMER, không lộ mật khẩu', async () => {
    const email = `reg.${run}@test.vn`.toLowerCase();
    const res = await api('POST', '/auth/register', {
      body: { fullName: 'Người Dùng Mới', email, phone: randomPhone(), password: PASSWORD },
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.role, 'CUSTOMER');
    assert.equal(res.body.data.email, email);
    assert.ok(!JSON.stringify(res.body).includes('passwordHash'));
    assert.ok(!JSON.stringify(res.body).includes(PASSWORD));
  });

  test('đăng ký trùng email (không phân biệt hoa thường) -> 409', async () => {
    const res = await api('POST', '/auth/register', {
      body: { fullName: 'Trùng', email: 'AN.NGUYEN@gmail.com', password: PASSWORD },
    });
    assert.equal(res.status, 409);
    assert.equal(res.body.errorCode, 'EMAIL_ALREADY_EXISTS');
  });

  test('đăng ký trùng số điện thoại -> 409', async () => {
    const res = await api('POST', '/auth/register', {
      body: { fullName: 'Trùng SĐT', email: `p.${run}@test.vn`, phone: '0912345601', password: PASSWORD },
    });
    assert.equal(res.status, 409);
    assert.equal(res.body.errorCode, 'PHONE_ALREADY_EXISTS');
  });

  test('đăng ký chỉ định role -> 400 (SC04)', async () => {
    const res = await api('POST', '/auth/register', {
      body: { fullName: 'Hacker', email: `h.${run}@test.vn`, password: PASSWORD, role: 'ADMIN' },
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.errorCode, 'VALIDATION_ERROR');
  });

  test('đăng ký dữ liệu sai -> 400 kèm chi tiết từng trường', async () => {
    const res = await api('POST', '/auth/register', {
      body: { fullName: 'A', email: 'khong-phai-email', password: '123' },
    });
    assert.equal(res.status, 400);
    const fields = res.body.details.map((d) => d.field);
    assert.ok(fields.includes('fullName') && fields.includes('email') && fields.includes('password'));
  });

  test('đăng nhập đúng trả token; sai mật khẩu và email lạ cùng trả 401 (không lộ email nào tồn tại)', async () => {
    const ok = await login('an.nguyen@gmail.com', 'Customer@123');
    assert.equal(ok.status, 200);
    assert.ok(ok.body.data.token);
    assert.equal(ok.body.data.user.role, 'CUSTOMER');

    const wrongPass = await login('an.nguyen@gmail.com', 'SaiMatKhau1');
    const unknown = await login('khong.co@gmail.com', 'SaiMatKhau1');
    assert.equal(wrongPass.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrongPass.body.errorCode, unknown.body.errorCode);
    assert.equal(wrongPass.body.message, unknown.body.message);
  });

  test('tài khoản bị admin khóa không đăng nhập được -> 403', async () => {
    const res = await login('vy.vo@gmail.com', 'Customer@123');
    assert.equal(res.status, 403);
    assert.equal(res.body.errorCode, 'ACCOUNT_LOCKED');
  });

  test('thiếu / sai / hết hạn token -> 401', async () => {
    assert.equal((await api('GET', '/customers/me')).status, 401);
    assert.equal((await api('GET', '/customers/me', { token: 'abc.def.ghi' })).body.errorCode, 'INVALID_TOKEN');
  });

  test('đăng xuất thu hồi token: gọi lại bằng token cũ -> 401 (TC01)', async () => {
    const user = await registerCustomer('logout');
    assert.equal((await api('GET', '/customers/me', { token: user.token })).status, 200);
    assert.equal((await api('POST', '/auth/logout', { token: user.token })).status, 200);
    const after = await api('GET', '/customers/me', { token: user.token });
    assert.equal(after.status, 401);
    assert.equal(after.body.errorCode, 'TOKEN_REVOKED');
    assert.equal((await login(user.email, PASSWORD)).status, 200); // vẫn đăng nhập lại được
  });

  test('sai mật khẩu 5 lần -> khóa tạm; đúng mật khẩu cũng bị từ chối; admin mở khóa thì vào được', async () => {
    const user = await registerCustomer('brute');
    for (let i = 0; i < 4; i += 1) assert.equal((await login(user.email, 'SaiMatKhau1')).status, 401);
    assert.equal((await login(user.email, 'SaiMatKhau1')).status, 401); // lần thứ 5 kích hoạt khóa

    const locked = await login(user.email, PASSWORD);
    assert.equal(locked.status, 403);
    assert.equal(locked.body.errorCode, 'ACCOUNT_TEMP_LOCKED');

    const unlock = await api('PATCH', `/admin/customers/${user.id}/unlock`, { token: adminToken });
    assert.equal(unlock.status, 200);
    assert.equal((await login(user.email, PASSWORD)).status, 200);
  });

  test('đăng nhập đúng giữa chừng đặt lại bộ đếm sai', async () => {
    const user = await registerCustomer('reset');
    for (let i = 0; i < 3; i += 1) await login(user.email, 'SaiMatKhau1');
    assert.equal((await login(user.email, PASSWORD)).status, 200);
    for (let i = 0; i < 4; i += 1) assert.equal((await login(user.email, 'SaiMatKhau1')).status, 401);
    assert.equal((await login(user.email, PASSWORD)).status, 200); // mới sai 4 lần liên tiếp nên chưa khóa
  });
});

describe('Hồ sơ cá nhân (US14)', () => {
  test('xem và sửa hồ sơ; không sửa được email (TC20)', async () => {
    const user = await registerCustomer('profile');
    assert.equal((await api('GET', '/customers/me', { token: user.token })).body.data.email, user.email);

    const updated = await api('PUT', '/customers/me', {
      token: user.token,
      body: { fullName: 'Tên Mới Cập Nhật', phone: randomPhone() },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.fullName, 'Tên Mới Cập Nhật');

    const emailChange = await api('PUT', '/customers/me', {
      token: user.token,
      body: { fullName: 'Tên Mới', email: 'khac@test.vn' },
    });
    assert.equal(emailChange.status, 400);
  });

  test('đổi sang số điện thoại của người khác -> 409', async () => {
    const user = await registerCustomer('phonedup');
    const res = await api('PUT', '/customers/me', {
      token: user.token,
      body: { fullName: 'Tên Mới', phone: '0912345601' },
    });
    assert.equal(res.status, 409);
  });

  test('đổi mật khẩu: sai mật khẩu cũ bị từ chối; đúng thì đăng nhập được bằng mật khẩu mới', async () => {
    const user = await registerCustomer('pwd');
    const wrong = await api('PATCH', '/accounts/me/password', {
      token: user.token,
      body: { currentPassword: 'SaiMatKhau1', newPassword: 'MatKhauMoi@456' },
    });
    assert.equal(wrong.status, 400);
    assert.equal(wrong.body.errorCode, 'WRONG_CURRENT_PASSWORD');

    const same = await api('PATCH', '/accounts/me/password', {
      token: user.token,
      body: { currentPassword: PASSWORD, newPassword: PASSWORD },
    });
    assert.equal(same.status, 400);

    const ok = await api('PATCH', '/accounts/me/password', {
      token: user.token,
      body: { currentPassword: PASSWORD, newPassword: 'MatKhauMoi@456' },
    });
    assert.equal(ok.status, 200);
    assert.equal((await login(user.email, PASSWORD)).status, 401);
    assert.equal((await login(user.email, 'MatKhauMoi@456')).status, 200);
  });
});

describe('Địa chỉ giao hàng', () => {
  const body = (extra = {}) => ({
    recipientName: 'Nguyễn Văn Nhận',
    phone: '0987654321',
    streetAddress: '12 Trần Duy Hưng',
    district: 'Cầu Giấy',
    city: 'Hà Nội',
    area: 'NOI_THANH',
    ...extra,
  });

  test('địa chỉ đầu tiên tự là mặc định; đặt địa chỉ mới làm mặc định thì bỏ cờ cũ', async () => {
    const user = await registerCustomer('addr');
    const first = await api('POST', '/addresses', { token: user.token, body: body() });
    assert.equal(first.status, 201);
    assert.equal(first.body.data.isDefault, true);

    const second = await api('POST', '/addresses', {
      token: user.token,
      body: body({ streetAddress: '99 Láng Hạ', isDefault: true }),
    });
    assert.equal(second.body.data.isDefault, true);

    const list = (await api('GET', '/addresses', { token: user.token })).body.data;
    assert.equal(list.length, 2);
    assert.equal(list.filter((a) => a.isDefault).length, 1);
    assert.equal(list[0].id, second.body.data.id);
  });

  test('xóa địa chỉ mặc định thì địa chỉ còn lại thành mặc định', async () => {
    const user = await registerCustomer('addrdel');
    const a = (await api('POST', '/addresses', { token: user.token, body: body() })).body.data;
    const b = (await api('POST', '/addresses', { token: user.token, body: body({ streetAddress: '5 Nguyễn Trãi' }) }))
      .body.data;
    assert.equal((await api('DELETE', `/addresses/${a.id}`, { token: user.token })).status, 204);
    const list = (await api('GET', '/addresses', { token: user.token })).body.data;
    assert.equal(list.length, 1);
    assert.equal(list[0].id, b.id);
    assert.equal(list[0].isDefault, true);
  });

  test('không xem/sửa/xóa địa chỉ của người khác -> 404 (SC06)', async () => {
    const owner = await registerCustomer('owner');
    const other = await registerCustomer('other');
    const addr = (await api('POST', '/addresses', { token: owner.token, body: body() })).body.data;
    assert.equal((await api('PUT', `/addresses/${addr.id}`, { token: other.token, body: body() })).status, 404);
    assert.equal((await api('DELETE', `/addresses/${addr.id}`, { token: other.token })).status, 404);
    assert.equal((await api('PATCH', `/addresses/${addr.id}/default`, { token: other.token })).status, 404);
    assert.equal((await api('GET', '/addresses', { token: other.token })).body.data.length, 0);
  });

  test('địa chỉ sai dữ liệu -> 400; admin không dùng được API địa chỉ khách -> 403', async () => {
    const user = await registerCustomer('addrbad');
    assert.equal((await api('POST', '/addresses', { token: user.token, body: body({ phone: '123' }) })).status, 400);
    assert.equal((await api('POST', '/addresses', { token: user.token, body: body({ area: 'MARS' }) })).status, 400);
    assert.equal((await api('GET', '/addresses', { token: adminToken })).status, 403);
  });
});

describe('Phân quyền (SC01, SC03)', () => {
  const adminEndpoints = [
    ['GET', '/admin/customers'],
    ['PATCH', '/admin/customers/2/lock'],
    ['GET', '/admin/categories'],
    ['POST', '/admin/categories'],
    ['PUT', '/admin/categories/1'],
    ['PATCH', '/admin/categories/1/visibility'],
    ['GET', '/admin/medicines'],
    ['POST', '/admin/medicines'],
    ['PUT', '/admin/medicines/1'],
    ['PATCH', '/admin/medicines/1/visibility'],
    ['POST', '/admin/medicines/1/image'],
    ['GET', '/admin/inventory/batches'],
    ['POST', '/admin/inventory/batches'],
    ['GET', '/admin/inventory/alerts'],
    ['GET', '/admin/promotions'],
    ['POST', '/admin/promotions'],
    ['PATCH', '/admin/promotions/1/status'],
    ['GET', '/admin/questions'],
    ['POST', '/admin/questions/1/answers'],
    ['GET', '/admin/audit-logs'],
  ];

  test('mọi API /admin: không token -> 401, token khách hàng -> 403', async () => {
    for (const [method, path] of adminEndpoints) {
      const body = method === 'GET' ? undefined : {};
      const anonymous = await api(method, path, { body });
      assert.equal(anonymous.status, 401, `${method} ${path} (không token)`);
      const asCustomer = await api(method, path, { token: customerToken, body });
      assert.equal(asCustomer.status, 403, `${method} ${path} (khách hàng)`);
    }
  });

  test('API khách hàng: admin bị chặn 403', async () => {
    assert.equal(
      (await api('POST', '/questions', { token: adminToken, body: { content: 'Câu hỏi của admin' } })).status,
      403,
    );
    assert.equal(
      (await api('POST', '/promotions/validate', { token: adminToken, body: { code: 'PHARMA10', subtotal: 200000 } }))
        .status,
      403,
    );
  });
});

describe('Quản lý khách hàng (admin)', () => {
  test('tìm kiếm, lọc theo trạng thái, phân trang', async () => {
    const byKeyword = await api('GET', '/admin/customers?keyword=an.nguyen', { token: adminToken });
    assert.equal(byKeyword.status, 200);
    assert.equal(byKeyword.body.data.items[0].email, 'an.nguyen@gmail.com');
    assert.ok(!JSON.stringify(byKeyword.body).includes('passwordHash'));

    const locked = await api('GET', '/admin/customers?status=LOCKED', { token: adminToken });
    assert.ok(locked.body.data.items.every((c) => c.status === 'LOCKED'));
    assert.ok(locked.body.data.items.some((c) => c.email === 'vy.vo@gmail.com'));
    assert.ok(byKeyword.body.data.pagination.totalPages >= 1);
  });

  test('khóa tài khoản: token đang dùng bị từ chối ngay, mở khóa thì dùng lại được', async () => {
    const user = await registerCustomer('tolock');
    assert.equal((await api('GET', '/customers/me', { token: user.token })).status, 200);

    const lock = await api('PATCH', `/admin/customers/${user.id}/lock`, {
      token: adminToken,
      body: { reason: 'Vi phạm điều khoản' },
    });
    assert.equal(lock.status, 200);
    assert.equal(lock.body.data.status, 'LOCKED');
    assert.equal((await api('PATCH', `/admin/customers/${user.id}/lock`, { token: adminToken })).status, 409);

    const blocked = await api('GET', '/customers/me', { token: user.token });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.body.errorCode, 'ACCOUNT_LOCKED');
    assert.equal((await login(user.email, PASSWORD)).status, 403);

    assert.equal((await api('PATCH', `/admin/customers/${user.id}/unlock`, { token: adminToken })).status, 200);
    assert.equal((await api('GET', '/customers/me', { token: user.token })).status, 200);
    assert.equal((await api('PATCH', `/admin/customers/${user.id}/unlock`, { token: adminToken })).status, 409);
  });

  test('không khóa được tài khoản admin / id không tồn tại', async () => {
    assert.equal((await api('PATCH', '/admin/customers/1/lock', { token: adminToken })).status, 404);
    assert.equal((await api('PATCH', '/admin/customers/999999/lock', { token: adminToken })).status, 404);
    assert.equal((await api('PATCH', '/admin/customers/abc/lock', { token: adminToken })).status, 400);
  });
});

describe('Danh mục thuốc (US02, US04)', () => {
  test('khách xem danh mục công khai; admin thêm/sửa/ẩn/hiện, khách thấy thay đổi tương ứng (TC06)', async () => {
    const code = `TCAT${run}`;
    const create = await api('POST', '/admin/categories', {
      token: adminToken,
      body: { code: code.toLowerCase(), name: `Nhóm kiểm thử ${run}`, description: 'Mô tả' },
    });
    assert.equal(create.status, 201);
    assert.equal(create.body.data.code, code); // mã được chuẩn hóa chữ hoa
    const id = create.body.data.id;

    assert.equal(
      (await api('POST', '/admin/categories', { token: adminToken, body: { code, name: 'Trùng mã' } })).status,
      409,
    );

    const pub = await api('GET', '/categories');
    assert.equal(pub.status, 200);
    assert.ok(pub.body.data.some((c) => c.id === id));
    assert.ok(!('isVisible' in pub.body.data[0]));

    const upd = await api('PUT', `/admin/categories/${id}`, {
      token: adminToken,
      body: { code, name: `Nhóm đã đổi tên ${run}`, description: null },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.body.data.name, `Nhóm đã đổi tên ${run}`);

    assert.equal(
      (await api('PATCH', `/admin/categories/${id}/visibility`, { token: adminToken, body: { isVisible: false } }))
        .status,
      200,
    );
    assert.ok(!(await api('GET', '/categories')).body.data.some((c) => c.id === id));
    assert.ok(
      (await api('GET', '/admin/categories?isVisible=false', { token: adminToken })).body.data.some((c) => c.id === id),
    );

    assert.equal(
      (await api('PATCH', `/admin/categories/${id}/visibility`, { token: adminToken, body: { isVisible: true } }))
        .status,
      200,
    );
    assert.ok((await api('GET', '/categories')).body.data.some((c) => c.id === id));
  });

  test('dữ liệu sai / không tồn tại', async () => {
    assert.equal(
      (await api('POST', '/admin/categories', { token: adminToken, body: { code: 'X', name: '' } })).status,
      400,
    );
    assert.equal(
      (await api('PUT', '/admin/categories/999999', { token: adminToken, body: { code: 'ABC', name: 'Tên hợp lệ' } }))
        .status,
      404,
    );
  });
});

describe('Thuốc (US02, US03, US04)', () => {
  test('danh sách công khai: phân trang, định dạng, không lộ trường nội bộ', async () => {
    const res = await api('GET', '/medicines?limit=5&page=1');
    assert.equal(res.status, 200);
    const { items, pagination } = res.body.data;
    assert.equal(items.length, 5);
    assert.equal(pagination.limit, 5);
    assert.ok(pagination.total >= 40);
    const m = items[0];
    assert.equal(typeof m.price, 'number'); // Decimal đã đổi sang số
    assert.equal(typeof m.stockQuantity, 'number');
    assert.ok(m.category.name && m.brand.name);
    assert.ok(!('isHidden' in m) && !('nameUnsigned' in m));
  });

  test('tìm kiếm không dấu và có dấu cho cùng kết quả (US03)', async () => {
    const unsigned = await api('GET', `/medicines?keyword=${encodeURIComponent('tuyp 16 vien sui')}`);
    const signed = await api('GET', `/medicines?keyword=${encodeURIComponent('Tuýp 16 viên sủi')}`);
    assert.ok(unsigned.body.data.items.length >= 1);
    assert.deepEqual(
      unsigned.body.data.items.map((m) => m.id),
      signed.body.data.items.map((m) => m.id),
    );
    assert.ok(unsigned.body.data.items[0].name.includes('Efferalgan'));
  });

  test('tìm theo hoạt chất, lọc giá, lọc thuốc kê đơn, sắp xếp', async () => {
    const byIngredient = await api('GET', '/medicines?keyword=paracetamol&limit=50');
    assert.ok(byIngredient.body.data.items.length >= 3);

    const range = await api('GET', '/medicines?minPrice=20000&maxPrice=50000&limit=50');
    assert.ok(range.body.data.items.every((m) => m.price >= 20000 && m.price <= 50000));

    const rx = await api('GET', '/medicines?isPrescription=true&limit=50');
    assert.ok(rx.body.data.items.length > 0 && rx.body.data.items.every((m) => m.isPrescription));

    const asc = (await api('GET', '/medicines?sort=price_asc&limit=20')).body.data.items.map((m) => m.price);
    assert.deepEqual(
      asc,
      [...asc].sort((a, b) => a - b),
    );
    const desc = (await api('GET', '/medicines?sort=price_desc&limit=20')).body.data.items.map((m) => m.price);
    assert.deepEqual(
      desc,
      [...desc].sort((a, b) => b - a),
    );
  });

  test('tham số sai -> 400 (sort lạ, limit quá lớn, khoảng giá ngược)', async () => {
    assert.equal((await api('GET', '/medicines?sort=random')).status, 400);
    assert.equal((await api('GET', '/medicines?limit=100000')).status, 400);
    assert.equal((await api('GET', '/medicines?minPrice=500&maxPrice=100')).status, 400);
    assert.equal((await api('GET', '/medicines?keyword=')).status, 200); // rỗng = không lọc
  });

  test('từ khóa chứa ký tự đặc biệt/SQL không gây lỗi (SC05)', async () => {
    const res = await api('GET', `/medicines?keyword=${encodeURIComponent("'; DROP TABLE thuoc; --")}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.items.length, 0);
    assert.ok((await api('GET', '/medicines')).body.data.pagination.total >= 40); // bảng thuốc vẫn còn nguyên
  });

  test('chi tiết thuốc: có tồn kho; id không tồn tại -> 404; id sai kiểu -> 400', async () => {
    const res = await api('GET', '/medicines/1');
    assert.equal(res.status, 200);
    assert.ok(res.body.data.dosage && res.body.data.usage);
    assert.ok(res.body.data.stockQuantity > 0);
    assert.equal(res.body.data.inStock, true);
    assert.equal((await api('GET', '/medicines/999999')).status, 404);
    assert.equal((await api('GET', '/medicines/abc')).status, 400);
  });

  test('thuốc của nhóm đã ẩn / thuốc đã ẩn không hiển thị với khách (TC04), admin vẫn thấy', async () => {
    const catRes = await api('POST', '/admin/categories', {
      token: adminToken,
      body: { code: `HID${run}`, name: `Nhóm ẩn ${run}` },
    });
    const categoryId = catRes.body.data.id;
    const create = await api('POST', '/admin/medicines', {
      token: adminToken,
      body: {
        code: `TMED-HID-${run}`,
        name: `Thuốc Ẩn Thử ${run}`,
        activeIngredient: 'Hoạt chất X',
        categoryId,
        brandId: 1,
        price: 10000,
        unit: 'Hộp',
        ingredients: 'X',
        usage: 'Y',
        dosage: 'Z',
      },
    });
    assert.equal(create.status, 201, JSON.stringify(create.body));
    const id = create.body.data.id;

    assert.equal((await api('GET', `/medicines/${id}`)).status, 200);
    await api('PATCH', `/admin/categories/${categoryId}/visibility`, { token: adminToken, body: { isVisible: false } });
    assert.equal((await api('GET', `/medicines/${id}`)).status, 404);
    assert.ok(!(await api('GET', `/medicines?keyword=Ẩn Thử ${run}`)).body.data.items.some((m) => m.id === id));
    await api('PATCH', `/admin/categories/${categoryId}/visibility`, { token: adminToken, body: { isVisible: true } });

    assert.equal(
      (await api('PATCH', `/admin/medicines/${id}/visibility`, { token: adminToken, body: { isHidden: true } })).status,
      200,
    );
    assert.equal((await api('GET', `/medicines/${id}`)).status, 404);
    const adminView = await api('GET', `/admin/medicines/${id}`, { token: adminToken });
    assert.equal(adminView.status, 200);
    assert.equal(adminView.body.data.isHidden, true);
    assert.ok(
      (await api('GET', '/admin/medicines?isHidden=true&limit=100', { token: adminToken })).body.data.items.some(
        (m) => m.id === id,
      ),
    );
  });

  test('admin thêm thuốc: trùng mã 409, nhóm/thương hiệu sai 400, thiếu trường 400, tìm được bằng tên không dấu', async () => {
    const payload = {
      code: `TMED-${run}`,
      name: `Siro Ho Thảo Dược ${run}`,
      activeIngredient: 'Cao lá thường xuân',
      categoryId: 5,
      brandId: 1,
      price: 85000,
      unit: 'Chai',
      ingredients: 'Cao lá thường xuân',
      usage: 'Giảm ho',
      dosage: '5ml x 3 lần/ngày',
      isPrescription: false,
      minStockLevel: 5,
    };
    const create = await api('POST', '/admin/medicines', { token: adminToken, body: payload });
    assert.equal(create.status, 201);
    assert.equal(create.body.data.price, 85000);

    assert.equal((await api('POST', '/admin/medicines', { token: adminToken, body: payload })).status, 409);
    assert.equal(
      (
        await api('POST', '/admin/medicines', {
          token: adminToken,
          body: { ...payload, code: `TMED2-${run}`, categoryId: 99999 },
        })
      ).body.errorCode,
      'CATEGORY_NOT_FOUND',
    );
    assert.equal(
      (
        await api('POST', '/admin/medicines', {
          token: adminToken,
          body: { ...payload, code: `TMED3-${run}`, brandId: 99999 },
        })
      ).body.errorCode,
      'BRAND_NOT_FOUND',
    );
    assert.equal(
      (
        await api('POST', '/admin/medicines', {
          token: adminToken,
          body: { ...payload, code: `TMED4-${run}`, price: -5 },
        })
      ).status,
      400,
    );
    assert.equal(
      (await api('POST', '/admin/medicines', { token: adminToken, body: { code: 'ONLYCODE' } })).status,
      400,
    );

    const found = await api('GET', `/medicines?keyword=${encodeURIComponent(`siro ho thao duoc ${run}`)}`);
    assert.equal(found.body.data.items.length, 1);
    assert.equal(found.body.data.items[0].stockQuantity, 0); // chưa nhập kho
    assert.equal(found.body.data.items[0].inStock, false);
  });

  test('sửa thuốc: đổi giá có hiệu lực và được ghi nhật ký giá cũ/giá mới (US17)', async () => {
    const created = await api('POST', '/admin/medicines', {
      token: adminToken,
      body: {
        code: `TMED-PRICE-${run}`,
        name: `Thuốc đổi giá ${run}`,
        activeIngredient: 'A',
        categoryId: 1,
        brandId: 1,
        price: 20000,
        unit: 'Hộp',
        ingredients: 'A',
        usage: 'B',
        dosage: 'C',
      },
    });
    const id = created.body.data.id;
    const full = {
      code: `TMED-PRICE-${run}`,
      name: `Thuốc đổi giá ${run}`,
      activeIngredient: 'A',
      categoryId: 1,
      brandId: 1,
      price: 25000,
      unit: 'Hộp',
      ingredients: 'A',
      usage: 'B',
      dosage: 'C',
    };
    const upd = await api('PUT', `/admin/medicines/${id}`, { token: adminToken, body: full });
    assert.equal(upd.status, 200);
    assert.equal((await api('GET', `/medicines/${id}`)).body.data.price, 25000);

    const log = await waitForAudit(
      adminToken,
      'action=UPDATE_MEDICINE_PRICE&targetType=thuoc',
      (l) => l.targetId === id,
    );
    assert.ok(log, 'phải có nhật ký đổi giá');
    assert.deepEqual(log.oldValue, { price: 20000 });
    assert.deepEqual(log.newValue, { price: 25000 });
    assert.equal(log.user.email, 'admin@pharmacity.vn');

    assert.equal((await api('PUT', '/admin/medicines/999999', { token: adminToken, body: full })).status, 404);
  });

  test('tải ảnh thuốc: đúng định dạng lưu và phục vụ được; sai định dạng bị từ chối', async () => {
    const created = await api('POST', '/admin/medicines', {
      token: adminToken,
      body: {
        code: `TMED-IMG-${run}`,
        name: `Thuốc ảnh ${run}`,
        activeIngredient: 'A',
        categoryId: 1,
        brandId: 1,
        price: 1000,
        unit: 'Hộp',
        ingredients: 'A',
        usage: 'B',
        dosage: 'C',
      },
    });
    const id = created.body.data.id;
    // PNG 1x1 hợp lệ
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
      'base64',
    );

    const form = new FormData();
    form.append('image', new Blob([png], { type: 'image/png' }), 'thuoc.png');
    const ok = await api('POST', `/admin/medicines/${id}/image`, { token: adminToken, form });
    assert.equal(ok.status, 200, JSON.stringify(ok.body));
    assert.match(ok.body.data.imageUrl, /^\/uploads\/medicines\/.+\.png$/);
    const file = await fetch(`${baseUrl}${ok.body.data.imageUrl}`);
    assert.equal(file.status, 200);
    assert.equal(file.headers.get('content-type'), 'image/png');

    const bad = new FormData();
    bad.append('image', new Blob(['<script>alert(1)</script>'], { type: 'text/html' }), 'x.html');
    const rejected = await api('POST', `/admin/medicines/${id}/image`, { token: adminToken, form: bad });
    assert.equal(rejected.status, 400);
    assert.equal(rejected.body.errorCode, 'INVALID_FILE_TYPE');

    const big = new FormData();
    big.append('image', new Blob([Buffer.alloc(3 * 1024 * 1024)], { type: 'image/png' }), 'big.png');
    assert.equal((await api('POST', `/admin/medicines/${id}/image`, { token: adminToken, form: big })).status, 400);

    const missing = await api('POST', `/admin/medicines/${id}/image`, { token: adminToken, form: new FormData() });
    assert.equal(missing.body.errorCode, 'IMAGE_REQUIRED');
  });

  test('danh sách thương hiệu', async () => {
    const res = await api('GET', '/brands');
    assert.equal(res.status, 200);
    assert.ok(res.body.data.length >= 5);
  });
});

describe('Kho thuốc (US11)', () => {
  let medicineId;

  before(async () => {
    const created = await api('POST', '/admin/medicines', {
      token: adminToken,
      body: {
        code: `TMED-INV-${run}`,
        name: `Thuốc kho ${run}`,
        activeIngredient: 'A',
        categoryId: 1,
        brandId: 1,
        price: 10000,
        unit: 'Hộp',
        ingredients: 'A',
        usage: 'B',
        dosage: 'C',
        minStockLevel: 50,
      },
    });
    medicineId = created.body.data.id;
  });

  const batch = (extra = {}) => ({
    medicineId,
    batchNumber: `LOT-${run}-1`,
    expiryDate: '2030-01-31',
    quantity: 10,
    importPrice: 7000,
    ...extra,
  });

  test('nhập lô thành công; trùng số lô, hạn đã qua, thuốc không tồn tại, số lượng không hợp lệ bị từ chối', async () => {
    const ok = await api('POST', '/admin/inventory/batches', { token: adminToken, body: batch() });
    assert.equal(ok.status, 201, JSON.stringify(ok.body));
    assert.equal(ok.body.data.remainingQty, 10);
    assert.equal(ok.body.data.expiryStatus, 'OK');

    assert.equal(
      (await api('POST', '/admin/inventory/batches', { token: adminToken, body: batch() })).body.errorCode,
      'BATCH_ALREADY_EXISTS',
    );
    assert.equal(
      (
        await api('POST', '/admin/inventory/batches', {
          token: adminToken,
          body: batch({ batchNumber: 'OLD', expiryDate: '2020-01-01' }),
        })
      ).body.errorCode,
      'EXPIRY_DATE_INVALID',
    );
    assert.equal(
      (
        await api('POST', '/admin/inventory/batches', {
          token: adminToken,
          body: batch({ batchNumber: 'X', medicineId: 999999 }),
        })
      ).status,
      404,
    );
    assert.equal(
      (
        await api('POST', '/admin/inventory/batches', {
          token: adminToken,
          body: batch({ batchNumber: 'Y', quantity: 0 }),
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await api('POST', '/admin/inventory/batches', {
          token: adminToken,
          body: batch({ batchNumber: 'Z', expiryDate: '31/01/2030' }),
        })
      ).status,
      400,
    );

    const log = await waitForAudit(
      adminToken,
      'action=IMPORT_BATCH',
      (l) => l.newValue?.batchNumber === `LOT-${run}-1`,
    );
    assert.ok(log, 'nhập kho phải được ghi nhật ký');
  });

  test('tồn kho của thuốc cập nhật sau khi nhập lô', async () => {
    const res = await api('GET', `/admin/medicines/${medicineId}`, { token: adminToken });
    assert.equal(res.body.data.stockQuantity, 10);
  });

  test('danh sách lô: sắp theo hạn dùng, lọc theo thuốc/trạng thái', async () => {
    const all = await api('GET', '/admin/inventory/batches?limit=100', { token: adminToken });
    const dates = all.body.data.items.map((b) => b.expiryDate);
    assert.deepEqual(dates, [...dates].sort());

    const expired = await api('GET', '/admin/inventory/batches?status=EXPIRED&limit=100', { token: adminToken });
    assert.ok(
      expired.body.data.items.length >= 1 && expired.body.data.items.every((b) => b.expiryStatus === 'EXPIRED'),
    );

    const one = await api('GET', `/admin/inventory/batches?medicineId=${medicineId}`, { token: adminToken });
    assert.equal(one.body.data.items.length, 1);
    assert.equal((await api('GET', '/admin/inventory/batches?status=SAI', { token: adminToken })).status, 400);
  });

  test('cảnh báo: lô đã hết hạn, lô sắp hết hạn, thuốc tồn thấp (TC22, TC23)', async () => {
    const soon = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    await api('POST', '/admin/inventory/batches', {
      token: adminToken,
      body: batch({ batchNumber: `SOON-${run}`, expiryDate: soon, quantity: 5 }),
    });

    const res = await api('GET', '/admin/inventory/alerts', { token: adminToken });
    assert.equal(res.status, 200);
    const { expired, expiringSoon, lowStock } = res.body.data;
    assert.ok(
      expired.some((b) => b.batchNumber === 'LOT-TH001-25A'),
      'lô seed quá hạn phải nằm trong expired',
    );
    assert.ok(expiringSoon.some((b) => b.batchNumber === `SOON-${run}`));
    assert.ok(expiringSoon.every((b) => b.daysToExpiry > 0 && b.daysToExpiry < 90));
    assert.ok(lowStock.some((m) => m.medicineId === medicineId && m.availableQty === 15 && m.minStockLevel === 50));
  });

  test('trừ kho theo FEFO, hoàn kho đúng lô, và rollback khi không đủ hàng', async () => {
    const order = await createTestOrder();
    const med = (
      await api('POST', '/admin/medicines', {
        token: adminToken,
        body: {
          code: `TMED-FEFO-${run}`,
          name: `Thuốc FEFO ${run}`,
          activeIngredient: 'A',
          categoryId: 1,
          brandId: 1,
          price: 1000,
          unit: 'Hộp',
          ingredients: 'A',
          usage: 'B',
          dosage: 'C',
        },
      })
    ).body.data;
    const mk = (n, date, q) =>
      api('POST', '/admin/inventory/batches', {
        token: adminToken,
        body: { medicineId: med.id, batchNumber: n, expiryDate: date, quantity: q },
      });
    await mk('L-LATE', '2031-01-01', 10);
    await mk('L-EARLY', '2029-01-01', 4);

    const stockOf = async () => (await inventoryService.getAvailableStockMap([med.id])).get(med.id);
    assert.equal(await stockOf(), 14);

    const exported = await inventoryService.deductStock(order.id, [{ medicineId: med.id, quantity: 6 }]);
    const batches = Object.fromEntries(
      (await prisma.batch.findMany({ where: { medicineId: med.id } })).map((b) => [b.batchNumber, b]),
    );
    assert.equal(exported.length, 2);
    assert.equal(batches['L-EARLY'].remainingQty, 0); // lô hết hạn sớm bị lấy hết trước
    assert.equal(batches['L-LATE'].remainingQty, 8); // phần còn lại lấy từ lô sau
    assert.equal(await stockOf(), 8);

    // Không đủ hàng: lỗi 409 và KHÔNG trừ dở dang.
    await assert.rejects(
      () => inventoryService.deductStock(order.id, [{ medicineId: med.id, quantity: 100 }]),
      (e) => e.status === 409 && e.errorCode === 'MEDICINE_OUT_OF_STOCK',
    );
    assert.equal(await stockOf(), 8);

    // Giao dịch nhiều thuốc: một thuốc thiếu hàng thì thuốc kia cũng không bị trừ.
    await assert.rejects(() =>
      inventoryService.deductStock(order.id, [
        { medicineId: med.id, quantity: 1 },
        { medicineId: medicineId, quantity: 9999 },
      ]),
    );
    assert.equal(await stockOf(), 8);

    assert.equal(await inventoryService.restoreStock(order.id), 2);
    assert.equal(await stockOf(), 14);
    assert.equal(await inventoryService.restoreStock(order.id), 0); // gọi lại không hoàn trùng
    assert.equal(await stockOf(), 14);
  });

  test('hai đơn đặt cùng lúc không thể bán quá tồn (chống oversell)', async () => {
    const orders = [await createTestOrder(), await createTestOrder()];
    const med = (
      await api('POST', '/admin/medicines', {
        token: adminToken,
        body: {
          code: `TMED-RACE-${run}`,
          name: `Thuốc race ${run}`,
          activeIngredient: 'A',
          categoryId: 1,
          brandId: 1,
          price: 1000,
          unit: 'Hộp',
          ingredients: 'A',
          usage: 'B',
          dosage: 'C',
        },
      })
    ).body.data;
    await api('POST', '/admin/inventory/batches', {
      token: adminToken,
      body: { medicineId: med.id, batchNumber: 'RACE-1', expiryDate: '2030-01-01', quantity: 10 },
    });

    const results = await Promise.allSettled(
      orders.map((o) => inventoryService.deductStock(o.id, [{ medicineId: med.id, quantity: 8 }])),
    );
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1, 'chỉ 1 trong 2 đơn được thành công');
    assert.equal(results.find((r) => r.status === 'rejected').reason.status, 409);
    const remaining = (await inventoryService.getAvailableStockMap([med.id])).get(med.id);
    assert.equal(remaining, 2); // không bị âm
  });

  test('deductStock trong transaction của người gọi: lỗi sau đó làm hủy cả việc trừ kho', async () => {
    const order = await createTestOrder();
    const med = (
      await api('POST', '/admin/medicines', {
        token: adminToken,
        body: {
          code: `TMED-TX-${run}`,
          name: `Thuốc tx ${run}`,
          activeIngredient: 'A',
          categoryId: 1,
          brandId: 1,
          price: 1000,
          unit: 'Hộp',
          ingredients: 'A',
          usage: 'B',
          dosage: 'C',
        },
      })
    ).body.data;
    await api('POST', '/admin/inventory/batches', {
      token: adminToken,
      body: { medicineId: med.id, batchNumber: 'TX-1', expiryDate: '2030-01-01', quantity: 10 },
    });

    await assert.rejects(() =>
      withTransaction(async (tx) => {
        await inventoryService.deductStock(order.id, [{ medicineId: med.id, quantity: 5 }], tx);
        throw new Error('Lỗi giả lập khi tạo đơn');
      }),
    );
    assert.equal((await inventoryService.getAvailableStockMap([med.id])).get(med.id), 10);
  });
});

describe('Khuyến mãi (US12)', () => {
  const futureWindow = { startDate: '2026-01-01T00:00:00Z', endDate: '2030-12-31T23:59:59Z' };
  const promo = (extra = {}) => ({
    code: `TP${run}`,
    campaignName: 'Khuyến mãi kiểm thử',
    discountType: 'PERCENT',
    discountValue: 20,
    maxDiscountAmt: 40000,
    minOrderValue: 100000,
    maxUses: 5,
    ...futureWindow,
    ...extra,
  });
  const check = (token, code, subtotal) => api('POST', '/promotions/validate', { token, body: { code, subtotal } });

  test('admin tạo mã: hợp lệ 201, trùng mã 409, % > 100 / ngày ngược / thiếu trường 400', async () => {
    const created = await api('POST', '/admin/promotions', { token: adminToken, body: promo() });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    assert.equal(created.body.data.status, 'ACTIVE');
    assert.equal(created.body.data.usedCount, 0);

    assert.equal((await api('POST', '/admin/promotions', { token: adminToken, body: promo() })).status, 409);
    assert.equal(
      (
        await api('POST', '/admin/promotions', {
          token: adminToken,
          body: promo({ code: `P101${run}`, discountValue: 101 }),
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await api('POST', '/admin/promotions', {
          token: adminToken,
          body: promo({ code: `PDATE${run}`, startDate: '2030-01-01T00:00:00Z', endDate: '2029-01-01T00:00:00Z' }),
        })
      ).status,
      400,
    );
    assert.equal((await api('POST', '/admin/promotions', { token: adminToken, body: { code: 'ONLY' } })).status, 400);
  });

  test('mã giảm tiền cố định bỏ qua "giảm tối đa"', async () => {
    const res = await api('POST', '/admin/promotions', {
      token: adminToken,
      body: promo({ code: `AMT${run}`, discountType: 'AMOUNT', discountValue: 30000, maxDiscountAmt: 999 }),
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.maxDiscountAmt, null);
  });

  test('khách kiểm tra mã: giảm theo %, bị chặn bởi mức tối đa, không phân biệt hoa thường (TC10)', async () => {
    const small = await check(customerToken, 'pharma10', 250000);
    assert.equal(small.status, 200);
    assert.equal(small.body.data.discountAmount, 25000);
    assert.equal(small.body.data.totalAfterDiscount, 225000);

    const capped = await check(customerToken, 'PHARMA10', 800000);
    assert.equal(capped.body.data.discountAmount, 50000); // chặn bởi giảm tối đa 50.000
  });

  test('mã không hợp lệ trả đúng mã lỗi (TC10, TC11)', async () => {
    const expect = async (code, subtotal, status, errorCode) => {
      const res = await check(customerToken, code, subtotal);
      assert.equal(res.status, status, `${code}: ${JSON.stringify(res.body)}`);
      assert.equal(res.body.errorCode, errorCode, code);
    };
    await expect('HETHAN50', 200000, 400, 'PROMOTION_EXPIRED');
    await expect('HETLUOT', 200000, 400, 'PROMOTION_USED_UP');
    await expect('PHARMA10', 50000, 400, 'MIN_ORDER_NOT_MET');
    await expect('KHONGCO', 200000, 404, 'PROMOTION_NOT_FOUND');
    assert.equal((await check(customerToken, '', 100)).status, 400);
    assert.equal((await check(customerToken, 'PHARMA10', -1)).status, 400);
    assert.equal((await check(undefined, 'PHARMA10', 200000)).status, 401);
  });

  test('tắt mã -> không dùng được; bật lại -> dùng được; sửa mã; sửa số lượt thấp hơn đã dùng bị chặn', async () => {
    const created = (await api('POST', '/admin/promotions', { token: adminToken, body: promo({ code: `TOG${run}` }) }))
      .body.data;
    assert.equal((await check(customerToken, `TOG${run}`, 300000)).status, 200);

    assert.equal(
      (await api('PATCH', `/admin/promotions/${created.id}/status`, { token: adminToken, body: { isActive: false } }))
        .body.data.status,
      'INACTIVE',
    );
    assert.equal((await check(customerToken, `TOG${run}`, 300000)).body.errorCode, 'PROMOTION_INACTIVE');
    await api('PATCH', `/admin/promotions/${created.id}/status`, { token: adminToken, body: { isActive: true } });
    assert.equal((await check(customerToken, `TOG${run}`, 300000)).status, 200);

    const fields = { ...promo({ discountValue: 25, maxUses: 9 }), code: undefined }; // PUT không nhận mã
    const upd = await api('PUT', `/admin/promotions/${created.id}`, { token: adminToken, body: fields });
    assert.equal(upd.status, 200);
    assert.equal(upd.body.data.discountValue, 25);
    assert.equal(upd.body.data.code, `TOG${run}`); // mã không đổi

    await promotionService.redeem(created.id);
    await promotionService.redeem(created.id);
    const tooLow = await api('PUT', `/admin/promotions/${created.id}`, {
      token: adminToken,
      body: { ...fields, maxUses: 1 },
    });
    assert.equal(tooLow.body.errorCode, 'MAX_USES_TOO_LOW');
    await promotionService.release(created.id);
    await promotionService.release(created.id);
  });

  test('danh sách + lọc trạng thái + chi tiết', async () => {
    const all = await api('GET', '/admin/promotions?limit=50', { token: adminToken });
    assert.ok(all.body.data.items.length >= 5);
    const expired = await api('GET', '/admin/promotions?status=EXPIRED', { token: adminToken });
    assert.ok(expired.body.data.items.some((p) => p.code === 'HETHAN50'));
    assert.ok(expired.body.data.items.every((p) => p.status === 'EXPIRED'));
    assert.equal((await api('GET', '/admin/promotions/999999', { token: adminToken })).status, 404);
    assert.equal((await api('GET', '/admin/promotions?status=BAD', { token: adminToken })).status, 400);
  });

  test('redeem nguyên tử: mã còn 1 lượt, hai đơn cùng dùng thì chỉ một đơn thành công', async () => {
    const created = (
      await api('POST', '/admin/promotions', { token: adminToken, body: promo({ code: `RACE${run}`, maxUses: 1 }) })
    ).body.data;
    const results = await Promise.allSettled([
      withTransaction((tx) => promotionService.redeem(created.id, tx)),
      withTransaction((tx) => promotionService.redeem(created.id, tx)),
    ]);
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
    assert.equal(results.find((r) => r.status === 'rejected').reason.errorCode, 'PROMOTION_USED_UP');
    const after = (await api('GET', `/admin/promotions/${created.id}`, { token: adminToken })).body.data;
    assert.equal(after.usedCount, 1);
    assert.equal(after.status, 'USED_UP');
    assert.equal((await check(customerToken, `RACE${run}`, 300000)).body.errorCode, 'PROMOTION_USED_UP');
  });

  test('applyCode (BE2 gọi) không làm thay đổi lượt dùng', async () => {
    const before = (await prisma.promotion.findUnique({ where: { code: 'PHARMA10' } })).usedCount;
    const result = await promotionService.applyCode('PHARMA10', 500000);
    assert.equal(result.discountAmount, 50000);
    assert.equal((await prisma.promotion.findUnique({ where: { code: 'PHARMA10' } })).usedCount, before);
  });
});

describe('Tư vấn thuốc (US13)', () => {
  test('luồng đầy đủ: khách hỏi -> admin trả lời -> khách thấy câu trả lời', async () => {
    const asker = await registerCustomer('asker');
    const stranger = await registerCustomer('stranger');

    const created = await api('POST', '/questions', {
      token: asker.token,
      body: { content: 'Tôi có thể uống Paracetamol cùng thuốc ho không?', medicineId: 1 },
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.status, 'WAITING');
    assert.equal(created.body.data.medicine.id, 1);
    const id = created.body.data.id;

    assert.equal((await api('GET', `/questions/${id}`, { token: stranger.token })).status, 404); // người khác không xem được
    assert.equal(
      (await api('POST', `/admin/questions/${id}/answers`, { token: asker.token, body: { content: 'Tự trả lời' } }))
        .status,
      403,
    );

    const waiting = await api('GET', '/admin/questions?status=WAITING&limit=100', { token: adminToken });
    assert.ok(waiting.body.data.items.some((q) => q.id === id));

    const answered = await api('POST', `/admin/questions/${id}/answers`, {
      token: adminToken,
      body: { content: 'Có thể dùng, cách nhau 2 giờ.' },
    });
    assert.equal(answered.status, 201);
    assert.equal(answered.body.data.status, 'ANSWERED');
    assert.equal(answered.body.data.answers.length, 1);

    const mine = await api('GET', '/questions/my', { token: asker.token });
    assert.equal(mine.body.data.items[0].id, id);
    assert.equal(mine.body.data.items[0].answers[0].content, 'Có thể dùng, cách nhau 2 giờ.');
    assert.equal((await api('GET', '/questions/my', { token: stranger.token })).body.data.items.length, 0);

    assert.equal((await api('GET', `/questions/${id}`, { token: asker.token })).status, 200);
    assert.equal((await api('GET', `/questions/${id}`, { token: adminToken })).status, 200);
    const stillWaiting = await api('GET', '/admin/questions?status=WAITING&limit=100', { token: adminToken });
    assert.ok(!stillWaiting.body.data.items.some((q) => q.id === id));
  });

  test('dữ liệu sai: câu hỏi quá ngắn, thuốc không tồn tại, trả lời câu hỏi không tồn tại', async () => {
    assert.equal((await api('POST', '/questions', { token: customerToken, body: { content: 'ngắn' } })).status, 400);
    const res = await api('POST', '/questions', {
      token: customerToken,
      body: { content: 'Câu hỏi về thuốc không tồn tại', medicineId: 999999 },
    });
    assert.equal(res.body.errorCode, 'MEDICINE_NOT_FOUND');
    assert.equal(
      (await api('POST', '/admin/questions/999999/answers', { token: adminToken, body: { content: 'Trả lời' } }))
        .status,
      404,
    );
    assert.equal(
      (await api('POST', '/admin/questions/1/answers', { token: adminToken, body: { content: '' } })).status,
      400,
    );
  });
});

describe('Nhật ký thao tác (US17, SC02)', () => {
  test('ghi nhận đăng nhập, thao tác admin; lọc theo hành động và khoảng ngày', async () => {
    const login1 = await waitForAudit(
      adminToken,
      'action=LOGIN&limit=50',
      (l) => l.user?.email === 'admin@pharmacity.vn',
    );
    assert.ok(login1, 'phải có nhật ký LOGIN của admin');

    const create = await waitForAudit(
      adminToken,
      'action=CREATE_CATEGORY',
      (l) => l.newValue?.code?.includes?.(run.toLowerCase()) || l.newValue?.code === `TCAT${run}`,
    );
    assert.ok(create, 'phải có nhật ký CREATE_CATEGORY');
    assert.equal(create.targetType, 'nhom_thuoc');
    assert.ok(create.targetId > 0);
    assert.ok(create.ipAddress);

    const today = new Date().toISOString().slice(0, 10);
    const ranged = await api('GET', `/admin/audit-logs?action=LOGIN&from=${today}&to=${today}`, { token: adminToken });
    assert.ok(ranged.body.data.items.length > 0);
    const past = await api('GET', '/admin/audit-logs?from=2000-01-01&to=2000-01-02', { token: adminToken });
    assert.equal(past.body.data.items.length, 0);
    assert.equal(
      (await api('GET', '/admin/audit-logs?from=2030-01-02&to=2030-01-01', { token: adminToken })).status,
      400,
    );
  });

  test('mới nhất đứng đầu; đăng nhập sai và khóa tạm được ghi nhận', async () => {
    const res = await api('GET', '/admin/audit-logs?limit=30', { token: adminToken });
    const times = res.body.data.items.map((l) => new Date(l.createdAt).getTime());
    assert.deepEqual(
      times,
      [...times].sort((a, b) => b - a),
    );
    assert.ok(await waitForAudit(adminToken, 'action=LOGIN_FAILED&limit=50', () => true));
    assert.ok(await waitForAudit(adminToken, 'action=ACCOUNT_TEMP_LOCKED&limit=50', () => true));
  });

  test('nhật ký KHÔNG chứa mật khẩu hay hash dưới bất kỳ hình thức nào', async () => {
    const res = await api('GET', '/admin/audit-logs?limit=100', { token: adminToken });
    const dump = JSON.stringify(res.body);
    for (const secret of [PASSWORD, 'MatKhauMoi@456', 'Customer@123', 'Admin@123', '$2b$', 'passwordHash']) {
      assert.ok(!dump.includes(secret), `nhật ký không được chứa "${secret}"`);
    }
  });

  test('nhật ký chỉ đọc: không có API sửa/xóa (SC02)', async () => {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      const res = await api(method, '/admin/audit-logs/1', { token: adminToken, body: {} });
      assert.equal(res.status, 404, `${method} /admin/audit-logs/1`);
      const collection = await api(method, '/admin/audit-logs', { token: adminToken, body: {} });
      assert.equal(collection.status, 404, `${method} /admin/audit-logs`);
    }
  });
});

test('khẳng định cuối: dữ liệu seed không bị thay đổi bởi bộ test', async () => {
  const promos = await prisma.promotion.findMany({
    where: { code: { in: ['PHARMA10', 'GIAM30K', 'VIP20', 'HETLUOT'] } },
    orderBy: { id: 'asc' },
  });
  assert.deepEqual(
    promos.map((p) => p.usedCount),
    [1, 1, 1, 10],
  );
  const vy = await prisma.user.findUnique({ where: { email: 'vy.vo@gmail.com' } });
  assert.equal(vy.status, 'LOCKED');
});
