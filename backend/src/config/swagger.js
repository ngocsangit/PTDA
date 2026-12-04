import path from 'node:path';
import { fileURLToPath } from 'node:url';
import swaggerJSDoc from 'swagger-jsdoc';

const srcDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Tài liệu được sinh từ các chú thích @openapi viết ngay trong từng file *.routes.js.
export const swaggerSpec = swaggerJSDoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Pharmacity API',
      version: '1.0.0',
      description:
        'API website bán thuốc trực tuyến Pharmacity.\n\nCách thử: gọi POST /auth/login, copy `data.token`, bấm nút **Authorize** và dán token.\n\nĐịnh dạng thành công: `{ success, message, data }`. Lỗi: `{ success:false, message, errorCode, details? }`.',
    },
    servers: [{ url: '/api/v1' }],
    components: {
      securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
      parameters: {
        Id: { in: 'path', name: 'id', required: true, schema: { type: 'integer', minimum: 1 } },
        Page: { in: 'query', name: 'page', schema: { type: 'integer', minimum: 1, default: 1 } },
        Limit: { in: 'query', name: 'limit', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
            errorCode: { type: 'string', example: 'VALIDATION_ERROR' },
            details: { type: 'array', items: { type: 'object' } },
          },
        },
      },
      responses: {
        Unauthorized: {
          description: 'Chưa đăng nhập hoặc token sai/hết hạn',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
        },
        Forbidden: {
          description: 'Không đủ quyền',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
        },
        ValidationError: {
          description: 'Dữ liệu gửi lên không hợp lệ',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
        },
      },
    },
  },
  apis: [path.join(srcDir, 'modules', '**', '*.routes.js')],
});
