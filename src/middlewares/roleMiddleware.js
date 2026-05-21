import { ApiError } from '../utils/ApiError.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Middleware factory to authorize specific user roles.
 * 
 * @param {...string} roles - Permitted user roles (e.g., 'admin', 'user')
 * @returns {Function} Express middleware callback
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(HTTP_STATUS.UNAUTHORIZED, 'User is not authenticated.'));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new ApiError(
          HTTP_STATUS.FORBIDDEN,
          `Access Forbidden. Role '${req.user.role}' does not have permission to access this resource.`
        )
      );
    }

    next();
  };
};

export default authorize;
