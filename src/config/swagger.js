import swaggerJsdoc from 'swagger-jsdoc';
import { env } from './env.js';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Prime Task Manager REST API',
      version: '1.0.0',
      description: 'Production-ready Node.js, Express, and MongoDB backend. Supports RBAC, tasks CRUD with filters, and JWT validation.',
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}/api/v1`,
        description: 'Development Server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Input your JWT token without the Bearer prefix.',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  // Paths to files containing OpenAPI Swagger documentation comments
  apis: ['./src/routes/*.js', './src/routes/index.js'],
};

export const swaggerSpec = swaggerJsdoc(options);
export default swaggerSpec;
