import { Task } from '../models/Task.js';
import { ApiError } from '../utils/ApiError.js';
import { buildQuery } from '../utils/queryBuilder.js';
import { HTTP_STATUS, ROLES } from '../utils/constants.js';

/**
 * Service to create a new task
 * 
 * @param {Object} taskData - Fields for the task
 * @param {string} userId - ID of user creating the task
 * @returns {Promise<Object>} Created task document
 */
export const createTask = async (taskData, userId) => {
  const { title, description, status } = taskData;

  const task = await Task.create({
    title,
    description,
    status,
    user: userId,
  });

  return task;
};

/**
 * Service to retrieve tasks with pagination, searching, sorting, and filtering.
 * Applies role checks: normal users only get their tasks; admin gets all.
 * 
 * @param {Object} queryParams - Raw req.query object
 * @param {string} userId - Authenticated user's ID
 * @param {string} userRole - Authenticated user's role (admin/user)
 * @returns {Promise<Object>} Tasks array and pagination metadata
 */
export const getTasks = async (queryParams, userId, userRole) => {
  const isAdmin = userRole === ROLES.ADMIN;
  
  // Build query constraints, search fields, sorting options, and pagination offsets
  const { filter, sort, page, limit, skip } = buildQuery(
    queryParams,
    ['title', 'description'],
    userId,
    isAdmin
  );

  const totalResults = await Task.countDocuments(filter);
  const tasks = await Task.find(filter)
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .populate('user', 'name email role'); // Populate owner details

  const totalPages = Math.ceil(totalResults / limit);

  return {
    tasks,
    pagination: {
      totalResults,
      totalPages,
      currentPage: page,
      limit,
    },
  };
};

/**
 * Service to retrieve a single task by ID
 * 
 * @param {string} taskId - Target task ID
 * @param {string} userId - User requesting the task
 * @param {string} userRole - User's system role
 * @returns {Promise<Object>} The task document
 */
export const getTaskById = async (taskId, userId, userRole) => {
  const task = await Task.findById(taskId).populate('user', 'name email');
  
  if (!task) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Task not found');
  }

  // Ownership Check: Normal users cannot access other users' tasks
  const isOwner = task.user._id.toString() === userId.toString();
  const isAdmin = userRole === ROLES.ADMIN;

  if (!isOwner && !isAdmin) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have permission to access this task');
  }

  return task;
};

/**
 * Service to update an existing task
 * 
 * @param {string} taskId - Target task ID
 * @param {Object} updateData - Updates to apply
 * @param {string} userId - User updating the task
 * @param {string} userRole - User's system role
 * @returns {Promise<Object>} The updated task document
 */
export const updateTask = async (taskId, updateData, userId, userRole) => {
  const task = await Task.findById(taskId);

  if (!task) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Task not found');
  }

  // Ownership Check: Normal users can only modify their own tasks
  const isOwner = task.user.toString() === userId.toString();
  const isAdmin = userRole === ROLES.ADMIN;

  if (!isOwner && !isAdmin) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have permission to modify this task');
  }

  const { title, description, status } = updateData;

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (status !== undefined) task.status = status;

  const updatedTask = await task.save();
  return updatedTask;
};

/**
 * Service to delete a task
 * 
 * @param {string} taskId - Target task ID
 * @param {string} userId - User deleting the task
 * @param {string} userRole - User's system role
 * @returns {Promise<Object>} The deleted task document
 */
export const deleteTask = async (taskId, userId, userRole) => {
  const task = await Task.findById(taskId);

  if (!task) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Task not found');
  }

  // Ownership Check: Normal users can only delete their own tasks
  const isOwner = task.user.toString() === userId.toString();
  const isAdmin = userRole === ROLES.ADMIN;

  if (!isOwner && !isAdmin) {
    throw new ApiError(HTTP_STATUS.FORBIDDEN, 'You do not have permission to delete this task');
  }

  await Task.findByIdAndDelete(taskId);
  return task;
};

export default {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
};
