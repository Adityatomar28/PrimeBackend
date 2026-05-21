import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { generateToken } from '../utils/generateToken.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Service to handle registration of a new user
 * 
 * @param {Object} userData - Registration fields
 * @param {string} userData.name - User's name
 * @param {string} userData.email - User's email address
 * @param {string} userData.password - Plain password
 * @param {string} [userData.role] - User's role
 * @returns {Promise<Object>} Created user and access token
 */
export const registerUser = async (userData) => {
  const { name, email, password, role } = userData;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'User with this email already exists');
  }

  const user = await User.create({
    name,
    email,
    password,
    role: role || 'user',
  });

  // Convert mongoose doc to plain object and remove password
  const userResponse = user.toObject();
  delete userResponse.password;

  const token = generateToken(user);

  return { user: userResponse, token };
};

/**
 * Service to authenticate user login
 * 
 * @param {string} email - Email address
 * @param {string} password - Plain password
 * @returns {Promise<Object>} Authenticated user and access token
 */
export const loginUser = async (email, password) => {
  // Explicitly select the password field since it is set to select: false
  const user = await User.findOne({ email }).select('+password');
  
  if (!user) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password');
  }

  const isPasswordValid = await user.isPasswordCorrect(password);
  if (!isPasswordValid) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password');
  }

  const userResponse = user.toObject();
  delete userResponse.password;

  const token = generateToken(user);

  return { user: userResponse, token };
};

/**
 * Service to fetch user profile details
 * 
 * @param {string} userId - User ID
 * @returns {Promise<Object>} User profile data
 */
export const getUserProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'User profile not found');
  }
  return user;
};

export default {
  registerUser,
  loginUser,
  getUserProfile,
};
