const express = require('express');
const {
  createProduct,
  deleteProduct,
  getProduct,
  getProducts,
  updateProduct
} = require('../controllers/productController');
const { stockIn, stockOut } = require('../controllers/stockController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getProducts)
  .post(createProduct);

router.route('/:id')
  .get(getProduct)
  .put(updateProduct)
  .delete(deleteProduct);

router.post('/:id/stock-in', stockIn);
router.post('/:id/stock-out', stockOut);

module.exports = router;
