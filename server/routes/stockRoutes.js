const express = require('express');
const { getStockHistory } = require('../controllers/stockController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/stock-history', getStockHistory);

module.exports = router;
