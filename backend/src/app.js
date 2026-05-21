import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import swaggerUi from 'swagger-ui-express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import { env } from './config/env.js';
import { swaggerSpec } from './config/swagger.js';
import { rootRouter } from './routes/index.js';
import { errorHandler } from './middlewares/errorMiddleware.js';
import { ApiError } from './utils/ApiError.js';
import { HTTP_STATUS } from './utils/constants.js';

const app = express();

// Obtain absolute directory path of current file (for ES module compatibility)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 1. Security HTTP Headers
app.use(helmet());

// 2. Enable Cross-Origin Resource Sharing
app.use(
  cors({
    origin: env.CORS_ORIGIN === '*' ? '*' : env.CORS_ORIGIN.split(','),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// 3. Request Logging (Morgan middleware)
if (env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  // Combined Apache format in production
  app.use(morgan('combined'));
}

// 4. Body Parser with size limitations
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// 5. Data Sanitization against NoSQL injection
app.use(mongoSanitize());

// 6. API Rate Limiting (Prevents DDoS and brute-force attacks)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again after 15 minutes.',
    error: {
      statusCode: 429,
    },
  },
});
app.use('/api/', limiter);

// 7. Swagger Documentation UI
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// 8. Health Check Endpoint
app.get('/health', (req, res) => {
  const healthData = {
    status: 'UP',
    timestamp: new Date(),
    uptime: process.uptime(),
    memoryUsage: process.memoryUsage(),
    env: env.NODE_ENV,
  };
  res.status(HTTP_STATUS.OK).json({
    success: true,
    message: 'System is healthy',
    data: healthData,
  });
});

// 9. API Routes
app.use('/api/v1', rootRouter);

// 10. Static Frontend files (served on / in production or if folder exists)
const distPath = path.join(__dirname, '../../frontend/dist');
const legacyPath = path.join(__dirname, '../../frontend');
const frontendPath = fs.existsSync(distPath) ? distPath : legacyPath;

app.use(express.static(frontendPath));

// Fallback to index.html for SPA routing if requested URL isn't an API route
app.get('*', (req, res, next) => {
  if (req.originalUrl.startsWith('/api')) {
    return next(new ApiError(HTTP_STATUS.NOT_FOUND, `Route not found: ${req.method} ${req.originalUrl}`));
  }
  res.sendFile(path.join(frontendPath, 'index.html'), (err) => {
    if (err) {
      next(new ApiError(HTTP_STATUS.NOT_FOUND, `Static index or route not found`));
    }
  });
});

// 11. Global Error Handling Middleware (must be registered last)
app.use(errorHandler);

export default app;
export { app };
