const express = require('express');
const {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser
} = require('../practical1/controllers/userController');

const router = express.Router();

router.route('/')
  .get(getUsers)
