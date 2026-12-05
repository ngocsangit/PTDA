import path from 'node:path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import routes from './routes.js';
import pharmacyRoutes from './modules/pharmacy/pharmacy.routes.js';
import { env } from './config/env.js';
import { swaggerSpec } from './config/swagger.js';
import { errorHandler, notFoundHandler } from './common/middlewares/errorHandler.js';

const app = express();

// crossOriginResourcePolicy: cho phép frontend (origin khác) hiển thị ảnh thuốc từ /uploads.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
// Chỉ cho phép frontend đã khai báo trong CLIENT_URL gọi API.
app.use(cors({ origin: env.clientOrigins, credentials: true }));
app.use(express.json({ limit: '1mb' }));
if (env.nodeEnv !== 'test') app.use(morgan('dev'));

// Chỉ thư mục ảnh thuốc được công khai. Ảnh đơn thuốc (storage/prescriptions) KHÔNG nằm ở đây.
app.use('/uploads/medicines', express.static(path.join(env.uploadDir, 'medicines')));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { customSiteTitle: 'Pharmacity API Docs' }));
app.use('/api', pharmacyRoutes);
app.use('/api/v1', routes);

// Hai middleware này phải đặt cuối cùng.
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
