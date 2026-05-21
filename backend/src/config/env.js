import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env file
dotenv.config();

const requiredEnvVars = ['MONGO_URI', 'JWT_SECRET'];

// Validate environment variables on startup
const missingVars = requiredEnvVars.filter((key) => !process.env[key]);

if (missingVars.length > 0) {
  throw new Error(
    `CRITICAL CONFIGURATION ERROR: Missing required environment variables: [${missingVars.join(', ')}]. Please check your .env file.`
  );
}

export const env = {
  PORT: parseInt(process.env.PORT, 10) || 5050,
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1d',
  CORS_ORIGIN: process.env.CORS_ORIGIN || '*',
};

export default env;
