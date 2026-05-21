import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Global centralized error-handling middleware.
 * Intercepts, formats, logs, and returns appropriate API error structures.
 */
export const errorHandler = (err, req, res, next) => {
  let error = err;

  // Check if error is a Mongoose CastError (invalid ObjectId format)
  if (err.name === 'CastError') {
    const message = `Invalid format for field: ${err.path}. Provided value: '${err.value}' is not a valid ID.`;
    error = new ApiError(HTTP_STATUS.BAD_REQUEST, message);
  }

  // Check for Mongoose unique key constraint violation (e.g., duplicate email)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const message = `A record with this ${field} already exists. Please choose a different value.`;
    error = new ApiError(HTTP_STATUS.BAD_REQUEST, message);
  }

  // Check if error is a Mongoose ValidationError
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((val) => ({
      field: val.path,
      message: val.message,
    }));
    error = new ApiError(HTTP_STATUS.BAD_REQUEST, 'Validation error occurred', messages);
  }

  // Fallback: If it's not already an ApiError, convert it
  if (!(error instanceof ApiError)) {
    const statusCode = error.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
    const message = error.message || 'Internal Server Error';
    error = new ApiError(statusCode, message, [], err.stack);
  }

  // Construct standard error payload
  const errorResponse = {
    success: false,
    message: error.message,
    error: {
      statusCode: error.statusCode,
      ...(error.errors && error.errors.length > 0 ? { errors: error.errors } : {}),
      ...(env.NODE_ENV === 'development' ? { stack: error.stack } : {}),
    },
  };

  // Log the stack trace in development mode
  if (env.NODE_ENV === 'development') {
    console.error(`[ERROR MIDDLEWARE] Caught error on ${req.method} ${req.originalUrl}:`);
    console.error(err);
  }

  res.status(error.statusCode).json(errorResponse);
};

export default errorHandler;
