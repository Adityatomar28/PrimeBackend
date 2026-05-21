import authService from '../services/authService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Controller for registering a user
 */
export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  
  res
    .status(HTTP_STATUS.CREATED)
    .json(
      new ApiResponse(HTTP_STATUS.CREATED, result, 'User registered successfully')
    );
});

/**
 * Controller for user login
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.loginUser(email, password);

  res
    .status(HTTP_STATUS.OK)
    .json(
      new ApiResponse(HTTP_STATUS.OK, result, 'Login successful')
    );
});

/**
 * Controller for retrieving logged-in user profile
 */
export const getProfile = asyncHandler(async (req, res) => {
  const user = await authService.getUserProfile(req.user._id);

  res
    .status(HTTP_STATUS.OK)
    .json(
      new ApiResponse(HTTP_STATUS.OK, { user }, 'User profile retrieved successfully')
    );
});

export default {
  register,
  login,
  getProfile,
};
