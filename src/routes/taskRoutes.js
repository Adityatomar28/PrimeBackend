import { Router } from 'express';
import {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
} from '../controllers/taskController.js';
import { createTaskValidation, updateTaskValidation } from '../validations/taskValidation.js';
import { validate } from '../middlewares/validateMiddleware.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Tasks
 *   description: Task management module for CRUD operations
 */

/**
 * @swagger
 * /tasks:
 *   post:
 *     summary: Create a new task
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               title:
 *                 type: string
 *                 example: Complete Project Backend
 *               description:
 *                 type: string
 *                 example: Implement JWT auth, MongoDB schemas, and Swagger API docs.
 *               status:
 *                 type: string
 *                 enum: [pending, completed]
 *                 default: pending
 *                 example: pending
 *     responses:
 *       201:
 *         description: Task created successfully.
 *       400:
 *         description: Validation failures or invalid fields.
 *       401:
 *         description: Unauthorized (missing/invalid token).
 */
router.post('/', protect, createTaskValidation, validate, createTask);

/**
 * @swagger
 * /tasks:
 *   get:
 *     summary: Get all tasks (User gets own, Admin gets all)
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Maximum records per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Keyword search on title/description
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, completed]
 *         description: Filter tasks by completion status
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *         description: Sorting properties (e.g. "-createdAt" or "title")
 *       - in: query
 *         name: user
 *         schema:
 *           type: string
 *         description: Admin-only filter to get tasks of a specific user ID
 *     responses:
 *       200:
 *         description: Array of tasks and pagination metadata.
 *       401:
 *         description: Unauthorized.
 */
router.get('/', protect, getTasks);

/**
 * @swagger
 * /tasks/{id}:
 *   get:
 *     summary: Get a single task by ID
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB task Object ID
 *     responses:
 *       200:
 *         description: Returns task document details.
 *       401:
 *         description: Unauthorized.
 *       403:
 *         description: Forbidden (trying to read another user's task).
 *       404:
 *         description: Task not found.
 */
router.get('/:id', protect, getTaskById);

/**
 * @swagger
 * /tasks/{id}:
 *   put:
 *     summary: Update an existing task
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB task Object ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 example: Complete Project Backend (Updated)
 *               description:
 *                 type: string
 *                 example: Refactored database models and routes.
 *               status:
 *                 type: string
 *                 enum: [pending, completed]
 *                 example: completed
 *     responses:
 *       200:
 *         description: Task updated successfully.
 *       400:
 *         description: Invalid parameters or failed validation.
 *       401:
 *         description: Unauthorized.
 *       403:
 *         description: Forbidden (trying to update another user's task).
 *       404:
 *         description: Task not found.
 */
router.put('/:id', protect, updateTaskValidation, validate, updateTask);

/**
 * @swagger
 * /tasks/{id}:
 *   delete:
 *     summary: Delete a task
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: MongoDB task Object ID
 *     responses:
 *       200:
 *         description: Task deleted successfully.
 *       401:
 *         description: Unauthorized.
 *       403:
 *         description: Forbidden (trying to delete another user's task).
 *       404:
 *         description: Task not found.
 */
router.delete('/:id', protect, deleteTask);

export default router;
export { router as taskRoutes };
