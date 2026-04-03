const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');
const { posts, users } = require('../utils/mockData');

// @desc    Get all posts
// @route   GET /api/posts
// @access  Public
exports.getPosts = asyncHandler(async (req, res, next) => {
  // Pagination
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;
  const total = posts.length;

  // Filter by user_id if provided
  let filteredPosts = posts;
  if (req.query.user_id) {
    filteredPosts = posts.filter(p => p.user_id === req.query.user_id);
  }

  const results = filteredPosts.slice(startIndex, endIndex);

  // Enhance posts with user data
  const enhancedResults = results.map(post => {
    const user = users.find(u => u.id === post.user_id);
    return {
      ...post,
      user: {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        profile_picture: user.profile_picture
      }
    };
  });

  const pagination = {};
  if (endIndex < filteredPosts.length) {
    pagination.next = { page: page + 1, limit };
  }
  if (startIndex > 0) {
    pagination.prev = { page: page - 1, limit };
  }

  res.status(200).json({
    success: true,
    count: enhancedResults.length,
    page,
    total_pages: Math.ceil(filteredPosts.length / limit),
    pagination,
    data: enhancedResults
  });
});

// @desc    Get single post
// @route   GET /api/posts/:id
// @access  Public
exports.getPost = asyncHandler(async (req, res, next) => {
  const post = posts.find(p => p.id === req.params.id);

  if (!post) {
    return next(new ErrorResponse(`Post not found with id of ${req.params.id}`, 404));
  }

  const user = users.find(u => u.id === post.user_id);
  const enhancedPost = {
    ...post,
    user: {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      profile_picture: user.profile_picture
    }
  };

  res.status(200).json({
    success: true,
    data: enhancedPost
  });
});

// @desc    Create new post
// @route   POST /api/posts
// @access  Private
exports.createPost = asyncHandler(async (req, res, next) => {
  const userId = req.header('X-User-Id');
  if (!userId) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }

  const user = users.find(u => u.id === userId);
  if (!user) {
    return next(new ErrorResponse('User not found', 404));
  }

  const { caption, image } = req.body;
  const newPost = {
    id: (posts.length + 1).toString(),
    caption: caption || '',
    image: image || '',
    user_id: userId,
    created_at: new Date().toISOString().slice(0, 10)
  };

  posts.push(newPost);

  res.status(201).json({
    success: true,
    data: newPost
  });
});

// @desc    Update post
// @route   PUT /api/posts/:id
// @access  Private
exports.updatePost = asyncHandler(async (req, res, next) => {
  const userId = req.header('X-User-Id');
  if (!userId) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }

  let post = posts.find(p => p.id === req.params.id);
  if (!post) {
    return next(new ErrorResponse(`Post not found with id of ${req.params.id}`, 404));
  }

  if (post.user_id !== userId) {
    return next(new ErrorResponse('Not authorized to update this post', 401));
  }

  const index = posts.findIndex(p => p.id === req.params.id);
  posts[index] = {
    ...post,
    ...req.body,
    id: post.id,
    user_id: post.user_id
  };

  res.status(200).json({
    success: true,
    data: posts[index]
  });
});

// @desc    Delete post
// @route   DELETE /api/posts/:id
// @access  Private
exports.deletePost = asyncHandler(async (req, res, next) => {
  const userId = req.header('X-User-Id');
  if (!userId) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }

  const post = posts.find(p => p.id === req.params.id);
  if (!post) {
    return next(new ErrorResponse(`Post not found with id of ${req.params.id}`, 404));
  }

  if (post.user_id !== userId) {
    return next(new ErrorResponse('Not authorized to delete this post', 401));
  }

  const index = posts.findIndex(p => p.id === req.params.id);
  posts.splice(index, 1);

  res.status(200).json({
    success: true,
    data: {}
  });
});