import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * Generates a JSON Web Token for the authenticated user
 * 
 * @param {Object} user - User document
 * @param {string} user._id - User database ID
 * @param {string} user.role - User role (admin/user)
 * @returns {string} Signed JWT token
 */
export const generateToken = (user) => {
  return jwt.sign(
    {
      _id: user._id,
      role: user.role,
    },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES_IN,
    }
  );
};

export default generateToken;
