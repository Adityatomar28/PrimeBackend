import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Authentication middleware.
 * Verifies JWT token and attaches user object to the request object.
 */
export const protect = asyncHandler(async (req, res, next) => {
  let token;

  // Retrieve token from Authorization header (format: Bearer <token>)
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Access denied. No token provided.');
  }

  try {
    // Verify JWT token signature
    const decoded = jwt.verify(token, env.JWT_SECRET);

    // Fetch user from DB and attach to req (excluding password)
    const user = await User.findById(decoded._id);
    if (!user) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Session expired or user no longer exists.');
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication token expired. Please login again.');
    }
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid authentication token.');
  }
});

export default protect;
