const express = require('express');
const {
  getMe,
  login,
  register,
  updateProfile
} = require('../controllers/authController');
const { optionalAuth, protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', optionalAuth, register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

module.exports = router;
