const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');
const { comments, users, posts } = require('../utils/mockData');

// @desc    Get all comments for a post
// @route   GET /api/comments?post_id=:post_id
// @access  Public
exports.getComments = asyncHandler(async (req, res, next) => {
  const { post_id } = req.query;
  if (!post_id) {
    return next(new ErrorResponse('Please provide a post_id query parameter', 400));
  }

  // Check if post exists
  const post = posts.find(p => p.id === post_id);
  if (!post) {
    return next(new ErrorResponse(`Post not found with id ${post_id}`, 404));
  }

  // Pagination
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;

  const postComments = comments.filter(c => c.post_id === post_id);
  const results = postComments.slice(startIndex, endIndex);

  // Enhance with user data
  const enhancedResults = results.map(comment => {
    const user = users.find(u => u.id === comment.user_id);
    return {
      ...comment,
      user: {
        id: user.id,
        username: user.username,
        profile_picture: user.profile_picture
      }
    };
  });

  const pagination = {};
  if (endIndex < postComments.length) {
    pagination.next = { page: page + 1, limit };
  }
  if (startIndex > 0) {
    pagination.prev = { page: page - 1, limit };
  }

  res.status(200).json({
    success: true,
    count: enhancedResults.length,
    page,
    total_pages: Math.ceil(postComments.length / limit),
    pagination,
    data: enhancedResults
  });
});

// @desc    Get single comment
// @route   GET /api/comments/:id
// @access  Public
exports.getComment = asyncHandler(async (req, res, next) => {
  const comment = comments.find(c => c.id === req.params.id);
  if (!comment) {
    return next(new ErrorResponse(`Comment not found with id of ${req.params.id}`, 404));
  }

  const user = users.find(u => u.id === comment.user_id);
  const enhancedComment = {
    ...comment,
    user: {
      id: user.id,
      username: user.username,
      profile_picture: user.profile_picture
    }
  };

  res.status(200).json({
    success: true,
    data: enhancedComment
  });
});

// @desc    Create a comment
// @route   POST /api/comments
// @access  Private
exports.createComment = asyncHandler(async (req, res, next) => {
  const userId = req.header('X-User-Id');
  if (!userId) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }

  const { post_id, text } = req.body;
  if (!post_id || !text) {
    return next(new ErrorResponse('Please provide post_id and text', 400));
  }

  // Check if post exists
  const post = posts.find(p => p.id === post_id);
  if (!post) {
    return next(new ErrorResponse(`Post not found with id ${post_id}`, 404));
  }

  const newComment = {
    id: (comments.length + 1).toString(),
    text,
    post_id,
    user_id: userId,
    created_at: new Date().toISOString().slice(0, 10)
  };

  comments.push(newComment);

  res.status(201).json({
    success: true,
    data: newComment
  });
});

// @desc    Update comment
// @route   PUT /api/comments/:id
// @access  Private
exports.updateComment = asyncHandler(async (req, res, next) => {
  const userId = req.header('X-User-Id');
  if (!userId) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }

  let comment = comments.find(c => c.id === req.params.id);
  if (!comment) {
    return next(new ErrorResponse(`Comment not found with id of ${req.params.id}`, 404));
  }

  if (comment.user_id !== userId) {
    return next(new ErrorResponse('Not authorized to update this comment', 401));
  }

  const index = comments.findIndex(c => c.id === req.params.id);
  comments[index] = {
    ...comment,
    ...req.body,
    id: comment.id,
    post_id: comment.post_id,
    user_id: comment.user_id
  };

  res.status(200).json({
    success: true,
    data: comments[index]
  });
});

// @desc    Delete comment
// @route   DELETE /api/comments/:id
// @access  Private
exports.deleteComment = asyncHandler(async (req, res, next) => {
  const userId = req.header('X-User-Id');
  if (!userId) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }

  const comment = comments.find(c => c.id === req.params.id);
  if (!comment) {
    return next(new ErrorResponse(`Comment not found with id of ${req.params.id}`, 404));
  }

  if (comment.user_id !== userId) {
    return next(new ErrorResponse('Not authorized to delete this comment', 401));
  }

  const index = comments.findIndex(c => c.id === req.params.id);
  comments.splice(index, 1);

  res.status(200).json({
    success: true,
    data: {}
  });
});