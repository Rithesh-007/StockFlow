const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { toNumber } = require('../utils/validators');
const User = require('../models/User');

const getSettings = asyncHandler(async (req, res) => {
  res.json({
    profile: {
      name: req.user.name,
      email: req.user.email,
      role: req.user.role
    },
    preferences: req.user.preferences
  });
});

const updateSettings = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (req.body.profile) {
    if (req.body.profile.name !== undefined) user.name = req.body.profile.name;
    if (req.body.profile.email !== undefined) user.email = req.body.profile.email;
  }

  if (req.body.preferences) {
    const preferences = req.body.preferences;

    if (preferences.theme !== undefined) {
      if (!['light', 'dark'].includes(preferences.theme)) {
        throw new AppError('Theme must be light or dark.', 400);
      }
      user.preferences.theme = preferences.theme;
    }

    if (preferences.defaultMinStock !== undefined) {
      user.preferences.defaultMinStock = toNumber(preferences.defaultMinStock, 'Default minimum stock', {
        min: 0,
        integer: true
      });
    }

    if (preferences.notifications) {
      if (preferences.notifications.lowStock !== undefined) {
        user.preferences.notifications.lowStock = Boolean(preferences.notifications.lowStock);
      }
      if (preferences.notifications.outOfStock !== undefined) {
        user.preferences.notifications.outOfStock = Boolean(preferences.notifications.outOfStock);
      }
    }
  }

  await user.save();
  res.json({
    message: 'Settings saved successfully.',
    profile: {
      name: user.name,
      email: user.email,
      role: user.role
    },
    preferences: user.preferences
  });
});

module.exports = {
  getSettings,
  updateSettings
};
