const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');
const { likes, users, posts } = require('../utils/mockData');

// @desc    Get all likes for a post
// @route   GET /api/likes?post_id=:post_id
// @access  Public
exports.getLikes = asyncHandler(async (req, res, next) => {
  const { post_id } = req.query;
  if (!post_id) {
    return next(new ErrorResponse('Please provide a post_id query parameter', 400));
  }

  const post = posts.find(p => p.id === post_id);
  if (!post) {
    return next(new ErrorResponse(`Post not found with id ${post_id}`, 404));
  }

  const postLikes = likes.filter(l => l.post_id === post_id);
  // Optionally paginate (simple here)
  const enhancedLikes = postLikes.map(like => {
    const user = users.find(u => u.id === like.user_id);
    return {
      ...like,
      user: {
        id: user.id,
        username: user.username,
        profile_picture: user.profile_picture
      }
    };
  });

  res.status(200).json({
    success: true,
    count: enhancedLikes.length,
    data: enhancedLikes
  });
});

// @desc    Get single like
// @route   GET /api/likes/:id
// @access  Public
exports.getLike = asyncHandler(async (req, res, next) => {
  const like = likes.find(l => l.id === req.params.id);
  if (!like) {
    return next(new ErrorResponse(`Like not found with id of ${req.params.id}`, 404));
  }

  const user = users.find(u => u.id === like.user_id);
  const enhancedLike = {
    ...like,
    user: {
      id: user.id,
      username: user.username,
      profile_picture: user.profile_picture
    }
  };

  res.status(200).json({
    success: true,
    data: enhancedLike
  });
});

// @desc    Like a post (create like)
// @route   POST /api/likes
// @access  Private
exports.createLike = asyncHandler(async (req, res, next) => {
  const userId = req.header('X-User-Id');
  if (!userId) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }

  const { post_id } = req.body;
  if (!post_id) {
    return next(new ErrorResponse('Please provide post_id', 400));
  }

  const post = posts.find(p => p.id === post_id);
  if (!post) {
    return next(new ErrorResponse(`Post not found with id ${post_id}`, 404));
  }

  // Check if like already exists
  const existingLike = likes.find(l => l.post_id === post_id && l.user_id === userId);
  if (existingLike) {
    return next(new ErrorResponse('You have already liked this post', 409));
  }

  const newLike = {
    id: (likes.length + 1).toString(),
    post_id,
    user_id: userId,
    created_at: new Date().toISOString().slice(0, 10)
  };

  likes.push(newLike);

  res.status(201).json({
    success: true,
    data: newLike
  });
});

// @desc    Unlike a post (delete like)
// @route   DELETE /api/likes/:id
// @access  Private
exports.deleteLike = asyncHandler(async (req, res, next) => {
  const userId = req.header('X-User-Id');
  if (!userId) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }

  const like = likes.find(l => l.id === req.params.id);
  if (!like) {
    return next(new ErrorResponse(`Like not found with id of ${req.params.id}`, 404));
  }

  if (like.user_id !== userId) {
    return next(new ErrorResponse('Not authorized to delete this like', 401));
  }

  const index = likes.findIndex(l => l.id === req.params.id);
  likes.splice(index, 1);

  res.status(200).json({
    success: true,
    data: {}
  });
});