const express = require('express');
const {
  getFollowers,
  getFollower,
  createFollow,
  deleteFollow
} = require('../../controllers/followerController');

const router = express.Router();

router.route('/')
  .get(getFollowers)
  .post(createFollow);

router.route('/:id')
  .get(getFollower)
  .delete(deleteFollow);

module.exports = router;