import { DEFAULT_PAGINATION } from './constants.js';

/**
 * Reusable utility to build Mongo queries from URL query parameters.
 * Parses sorting, pagination, filtering, and text searches.
 * 
 * @param {Object} queryString - The raw req.query object from Express
 * @param {string[]} searchFields - Database fields to perform text regex search on
 * @param {string} userId - ID of the authenticated user to scope queries (unless admin)
 * @param {boolean} isAdminBypass - True if user is admin, allowing access to other records
 * @returns {Object} { filter, sort, page, limit, skip } query options ready for mongoose
 */
export const buildQuery = (queryString, searchFields = [], userId = null, isAdminBypass = false) => {
  const filter = {};

  // 1. Role-based ownership filtering
  if (userId && !isAdminBypass) {
    filter.user = userId;
  } else if (queryString.user) {
    // If admin explicitly specifies a user query, filter by it
    filter.user = queryString.user;
  }

  // 2. Key-word Text Searching
  if (queryString.search && searchFields.length > 0) {
    filter.$or = searchFields.map((field) => ({
      [field]: { $regex: queryString.search, $options: 'i' },
    }));
  }

  // 3. Exact field filtering (e.g., status=pending)
  // Exclude system fields from exact matching filters
  const excludeFields = ['search', 'sort', 'page', 'limit', 'fields', 'user'];
  const customFilters = { ...queryString };
  excludeFields.forEach((param) => delete customFilters[param]);

  Object.keys(customFilters).forEach((key) => {
    const val = customFilters[key];
    if (val !== undefined && val !== null && val !== '') {
      // Cast boolean string parameters if necessary
      if (val === 'true') filter[key] = true;
      else if (val === 'false') filter[key] = false;
      else filter[key] = val;
    }
  });

  // 4. Sorting
  let sortOption = '-createdAt'; // Default sorting: newest first
  if (queryString.sort) {
    // Convert comma-separated string (e.g., "-createdAt,title") to space-separated
    sortOption = queryString.sort.split(',').join(' ');
  }

  // 5. Pagination
  const page = parseInt(queryString.page, 10) || DEFAULT_PAGINATION.PAGE;
  const limit = parseInt(queryString.limit, 10) || DEFAULT_PAGINATION.LIMIT;
  const skip = (page - 1) * limit;

  return {
    filter,
    sort: sortOption,
    page,
    limit,
    skip,
  };
};

export default buildQuery;
