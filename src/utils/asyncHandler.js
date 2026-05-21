/**
 * Wraps asynchronous Express route handlers to capture errors
 * and automatically forward them to the error-handling middleware.
 * 
 * @param {Function} requestHandler - The async route handler
 * @returns {Function} Express middleware callback
 */
const asyncHandler = (requestHandler) => {
  return (req, res, next) => {
    Promise.resolve(requestHandler(req, res, next)).catch((err) => next(err));
  };
};

export default asyncHandler;
export { asyncHandler };
