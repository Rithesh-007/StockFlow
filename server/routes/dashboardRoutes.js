const express = require('express');
const {
  getCharts,
  getLowStock,
  getRecentActivity,
  getStats
} = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/stats', getStats);
router.get('/charts', getCharts);
router.get('/recent-activity', getRecentActivity);
router.get('/low-stock', getLowStock);

module.exports = router;
