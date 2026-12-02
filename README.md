# Pharmacity - Website bán thuốc trực tuyến

Nhóm 11, lớp 20261IT6071004. Hệ thống có đúng 2 tác nhân: Khách hàng (CUSTOMER) và Quản trị viên (ADMIN).

## Cấu trúc
- backend/ : Node.js, Express, Prisma (chia theo module)
- frontend/ : React + Vite (pages/customer, pages/admin)
- database/ : 01_schema.sql, 02_seed.sql, erd/
- docs/ : tài liệu API, use case, báo cáo
- postman/ : collection kiểm thử API

## Cài đặt backend
```
cd backend
npm install express @prisma/client jsonwebtoken bcryptjs zod dotenv cors helmet morgan multer swagger-jsdoc swagger-ui-express
npm install -D prisma nodemon eslint prettier
copy .env.example .env   (Windows)  hoặc  cp .env.example .env
```

## Cài đặt frontend
```
cd frontend
npm install react react-dom react-router-dom axios
npm install -D vite @vitejs/plugin-react
```

## Quy ước Git
- Nhánh: main (ổn định), develop (tích hợp), feature/<module>-<chức-năng>
- Không push trực tiếp lên main và develop; mở Pull Request và cần 1 người duyệt
- Không commit .env, mật khẩu, khóa JWT, ảnh đơn thuốc
