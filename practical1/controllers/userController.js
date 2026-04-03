const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');
const { users } = require('../utils/mockData');

// @desc    Get all users
// @route   GET /api/users
// @access  Public
exports.getUsers = asyncHandler(async (req, res, next) => {
  // Pagination
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;
  const total = users.length;

  // Get paginated results
  const results = users.slice(startIndex, endIndex);

  // Pagination metadata
  const pagination = {};
  if (endIndex < total) {
    pagination.next = { page: page + 1, limit };
  }
  if (startIndex > 0) {
    pagination.prev = { page: page - 1, limit };
  }

  res.status(200).json({
    success: true,
    count: results.length,
    page,
    total_pages: Math.ceil(total / limit),
    pagination,
    data: results
  });
});

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Public
exports.getUser = asyncHandler(async (req, res, next) => {
  const user = users.find(u => u.id === req.params.id);

  if (!user) {
    return next(new ErrorResponse(`User not found with id of ${req.params.id}`, 404));
  }

  res.status(200).json({
    success: true,
    data: user
  });
});

// @desc    Create new user
// @route   POST /api/users
// @access  Public
exports.createUser = asyncHandler(async (req, res, next) => {
  const { username, email, full_name, bio, profile_picture } = req.body;

  // Check if username or email already exists
  const existingUser = users.find(u => u.username === username || u.email === email);
  if (existingUser) {
    return next(new ErrorResponse('Username or email already exists', 400));
  }

  const newUser = {
    id: (users.length + 1).toString(),
    username,
    email,
    full_name: full_name || '',
    profile_picture: profile_picture || 'default-profile.jpg',
    bio: bio || '',
    created_at: new Date().toISOString().slice(0, 10)
  };

  users.push(newUser);

  res.status(201).json({
    success: true,
    data: newUser
  });
});

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private
exports.updateUser = asyncHandler(async (req, res, next) => {
  // Simulate authentication
  const userId = req.header('X-User-Id');
  if (!userId) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }

  let user = users.find(u => u.id === req.params.id);
  if (!user) {
    return next(new ErrorResponse(`User not found with id of ${req.params.id}`, 404));
  }

  // Check if user is updating their own profile
  if (user.id !== userId) {
    return next(new ErrorResponse('Not authorized to update this user', 401));
  }

  const index = users.findIndex(u => u.id === req.params.id);
  users[index] = {
    ...user,
    ...req.body,
    id: user.id // Ensure ID doesn't change
  };

  res.status(200).json({
    success: true,
    data: users[index]
  });
});

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private
exports.deleteUser = asyncHandler(async (req, res, next) => {
  // Simulate authentication
  const userId = req.header('X-User-Id');
  if (!userId) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }

  const user = users.find(u => u.id === req.params.id);
  if (!user) {
    return next(new ErrorResponse(`User not found with id of ${req.params.id}`, 404));
  }

  // Check if user is deleting their own profile
  if (user.id !== userId) {
    return next(new ErrorResponse('Not authorized to delete this user', 401));
  }

  const index = users.findIndex(u => u.id === req.params.id);
  users.splice(index, 1);

  res.status(200).json({
    success: true,
    data: {}
  });
});