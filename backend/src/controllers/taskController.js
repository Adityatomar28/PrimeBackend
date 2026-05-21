import taskService from '../services/taskService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Controller to create a task
 */
export const createTask = asyncHandler(async (req, res) => {
  const task = await taskService.createTask(req.body, req.user._id);

  res
    .status(HTTP_STATUS.CREATED)
    .json(
      new ApiResponse(HTTP_STATUS.CREATED, task, 'Task created successfully')
    );
});

/**
 * Controller to retrieve all tasks (paginated, sorted, filtered, searchable)
 */
export const getTasks = asyncHandler(async (req, res) => {
  const result = await taskService.getTasks(req.query, req.user._id, req.user.role);

  res
    .status(HTTP_STATUS.OK)
    .json(
      new ApiResponse(HTTP_STATUS.OK, result, 'Tasks retrieved successfully')
    );
});

/**
 * Controller to retrieve a single task by ID
 */
export const getTaskById = asyncHandler(async (req, res) => {
  const task = await taskService.getTaskById(req.params.id, req.user._id, req.user.role);

  res
    .status(HTTP_STATUS.OK)
    .json(
      new ApiResponse(HTTP_STATUS.OK, task, 'Task retrieved successfully')
    );
});

/**
 * Controller to update a task by ID
 */
export const updateTask = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(
    req.params.id,
    req.body,
    req.user._id,
    req.user.role
  );

  res
    .status(HTTP_STATUS.OK)
    .json(
      new ApiResponse(HTTP_STATUS.OK, task, 'Task updated successfully')
    );
});

/**
 * Controller to delete a task by ID
 */
export const deleteTask = asyncHandler(async (req, res) => {
  await taskService.deleteTask(req.params.id, req.user._id, req.user.role);

  res
    .status(HTTP_STATUS.OK)
    .json(
      new ApiResponse(HTTP_STATUS.OK, null, 'Task deleted successfully')
    );
});

export default {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
};
