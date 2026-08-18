const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { requireFields } = require('../utils/validators');
const User = require('../models/User');

const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

const sendAuthResponse = (res, statusCode, user) => {
  res.status(statusCode).json({
    token: signToken(user._id),
    user
  });
};

const register = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name', 'email', 'password']);

  const usersCount = await User.countDocuments();
  const isFirstUser = usersCount === 0;

  if (!isFirstUser && (!req.user || req.user.role !== 'admin')) {
    throw new AppError('Only an administrator can create additional users.', 403);
  }

  const role = ['admin', 'manager'].includes(req.body.role) ? req.body.role : 'manager';
  const user = await User.create({
    name: req.body.name,
    email: req.body.email,
    password: req.body.password,
    role: isFirstUser ? 'admin' : role
  });

  sendAuthResponse(res, 201, user);
});

const login = asyncHandler(async (req, res) => {
  requireFields(req.body, ['email', 'password']);

  const user = await User.findOne({ email: String(req.body.email).toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(req.body.password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  sendAuthResponse(res, 200, user);
});

const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');

  if (req.body.name !== undefined) user.name = req.body.name;
  if (req.body.email !== undefined) user.email = req.body.email;

  if (req.body.password) {
    if (!req.body.currentPassword) {
      throw new AppError('Current password is required to change password.', 400);
    }

    if (!(await user.matchPassword(req.body.currentPassword))) {
      throw new AppError('Current password is incorrect.', 400);
    }

    user.password = req.body.password;
  }

  await user.save();
  res.json({ message: 'Profile updated successfully.', user });
});

module.exports = {
  getMe,
  login,
  register,
  updateProfile
};
