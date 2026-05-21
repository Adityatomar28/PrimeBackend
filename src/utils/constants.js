/**
 * System-wide constant definitions
 */

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500,
};

export const ROLES = {
  ADMIN: 'admin',
  USER: 'user',
};

export const TASK_STATUS = {
  PENDING: 'pending',
  COMPLETED: 'completed',
};

export const DEFAULT_PAGINATION = {
  LIMIT: 10,
  PAGE: 1,
};
