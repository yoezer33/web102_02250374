const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../../middleware/async');
const { followers, users } = require('../utils/mockData');

// @desc    Get followers of a user OR users a user is following
// @route   GET /api/followers?user_id=:id (followers of user)
// @route   GET /api/followers?following_id=:id (users followed by user)
// @access  Public
exports.getFollowers = asyncHandler(async (req, res, next) => {
  const { user_id, following_id } = req.query;

  if (!user_id && !following_id) {
    return next(new ErrorResponse('Please provide either user_id or following_id', 400));
  }

  let results = [];
  if (user_id) {
    // Get followers of user_id (people who follow this user)
    results = followers.filter(f => f.following_id === user_id);
  } else if (following_id) {
    // Get users that following_id is following
    results = followers.filter(f => f.follower_id === following_id);
  }

  // Enhance with user data
  const enhanced = results.map(f => {
    const followerUser = users.find(u => u.id === f.follower_id);
    const followingUser = users.find(u => u.id === f.following_id);
    return {
      ...f,
      follower: followerUser ? {
        id: followerUser.id,
        username: followerUser.username,
        profile_picture: followerUser.profile_picture
      } : null,
      following: followingUser ? {
        id: followingUser.id,
        username: followingUser.username,
        profile_picture: followingUser.profile_picture
      } : null
    };
  });

  res.status(200).json({
    success: true,
    count: enhanced.length,
    data: enhanced
  });
});

// @desc    Get a single follow relationship
// @route   GET /api/followers/:id
// @access  Public
exports.getFollower = asyncHandler(async (req, res, next) => {
  const follow = followers.find(f => f.id === req.params.id);
  if (!follow) {
    return next(new ErrorResponse(`Follow relationship not found with id of ${req.params.id}`, 404));
  }

  const followerUser = users.find(u => u.id === follow.follower_id);
  const followingUser = users.find(u => u.id === follow.following_id);

  const enhanced = {
    ...follow,
    follower: followerUser ? {
      id: followerUser.id,
      username: followerUser.username,
      profile_picture: followerUser.profile_picture
    } : null,
    following: followingUser ? {
      id: followingUser.id,
      username: followingUser.username,
      profile_picture: followingUser.profile_picture
    } : null
  };

  res.status(200).json({
    success: true,
    data: enhanced
  });
});

// @desc    Follow a user (create follow relationship)
// @route   POST /api/followers
// @access  Private
exports.createFollow = asyncHandler(async (req, res, next) => {
  const followerId = req.header('X-User-Id');
  if (!followerId) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }

  const { following_id } = req.body;
  if (!following_id) {
    return next(new ErrorResponse('Please provide following_id', 400));
  }

  if (followerId === following_id) {
    return next(new ErrorResponse('You cannot follow yourself', 400));
  }

  // Check if user to follow exists
  const userToFollow = users.find(u => u.id === following_id);
  if (!userToFollow) {
    return next(new ErrorResponse(`User with id ${following_id} not found`, 404));
  }

  // Check if already following
  const existingFollow = followers.find(
    f => f.follower_id === followerId && f.following_id === following_id
  );
  if (existingFollow) {
    return next(new ErrorResponse('You are already following this user', 409));
  }

  const newFollow = {
    id: (followers.length + 1).toString(),
    follower_id: followerId,
    following_id,
    created_at: new Date().toISOString().slice(0, 10)
  };

  followers.push(newFollow);

  res.status(201).json({
    success: true,
    data: newFollow
  });
});

// @desc    Unfollow a user (delete follow relationship)
// @route   DELETE /api/followers/:id
// @access  Private
exports.deleteFollow = asyncHandler(async (req, res, next) => {
  const followerId = req.header('X-User-Id');
  if (!followerId) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }

  const follow = followers.find(f => f.id === req.params.id);
  if (!follow) {
    return next(new ErrorResponse(`Follow relationship not found with id of ${req.params.id}`, 404));
  }

  if (follow.follower_id !== followerId) {
    return next(new ErrorResponse('Not authorized to delete this follow relationship', 401));
  }

  const index = followers.findIndex(f => f.id === req.params.id);
  followers.splice(index, 1);

  res.status(200).json({
    success: true,
    data: {}
  });
});