import { Router } from 'express';
import { register, login, getProfile } from '../controllers/authController.js';
import { registerValidation, loginValidation } from '../validations/authValidation.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: User registration, login, and session validation
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user or administrator
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 example: Jane Doe
 *               email:
 *                 type: string
 *                 example: jane@example.com
 *               password:
 *                 type: string
 *                 example: password123
 *               role:
 *                 type: string
 *                 enum: [user, admin]
 *                 default: user
 *                 example: user
 *     responses:
 *       201:
 *         description: User registered successfully.
 *       400:
 *         description: Invalid parameters, validation failures, or duplicate email.
 */
router.post('/register', registerValidation, validate, register);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Log in an existing user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 example: jane@example.com
 *               password:
 *                 type: string
 *                 example: password123
 *     responses:
 *       200:
 *         description: Successful authentication. Returns JWT access token.
 *       401:
 *         description: Invalid email or password.
 */
router.post('/login', loginValidation, validate, login);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get profile details of the logged-in user
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Returns authenticated user profile.
 *       401:
 *         description: Access denied due to missing or invalid token.
 */
router.get('/me', protect, getProfile);

export default router;
export { router as authRoutes };
