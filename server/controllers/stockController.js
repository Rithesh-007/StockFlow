const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const {
  assertValidObjectId,
  escapeRegex,
  getPagination,
  requireFields,
  toNumber
} = require('../utils/validators');
const Product = require('../models/Product');
const StockHistory = require('../models/StockHistory');
const User = require('../models/User');

const populatedProductPaths = [
  { path: 'category', select: 'name image' },
  { path: 'supplier', select: 'name company email phone' }
];

const recordHistory = async ({ previousProduct, action, quantity, reason, notes, userId }) => {
  const previousStock = previousProduct.quantity;
  const newStock = action === 'stock-in' ? previousStock + quantity : previousStock - quantity;

  return StockHistory.create({
    productId: previousProduct._id,
    productName: previousProduct.name,
    productSku: previousProduct.sku,
    action,
    quantity,
    previousStock,
    newStock,
    reason,
    notes: notes || '',
    userId
  });
};

const stockIn = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'product ID');
  requireFields(req.body, ['quantity', 'reason']);

  const quantity = toNumber(req.body.quantity, 'Quantity', { min: 1, integer: true });
  const previousProduct = await Product.findOneAndUpdate(
    { _id: req.params.id },
    { $inc: { quantity } },
    { new: false, runValidators: true }
  );

  if (!previousProduct) {
    throw new AppError('Product not found.', 404);
  }

  const history = await recordHistory({
    previousProduct,
    action: 'stock-in',
    quantity,
    reason: req.body.reason,
    notes: req.body.notes,
    userId: req.user._id
  });

  const product = await Product.findById(req.params.id).populate(populatedProductPaths);
  res.json({ message: 'Stock updated successfully.', product, history });
});

const stockOut = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'product ID');
  requireFields(req.body, ['quantity', 'reason']);

  const quantity = toNumber(req.body.quantity, 'Quantity', { min: 1, integer: true });
  const previousProduct = await Product.findOneAndUpdate(
    { _id: req.params.id, quantity: { $gte: quantity } },
    { $inc: { quantity: -quantity } },
    { new: false, runValidators: true }
  );

  if (!previousProduct) {
    const productExists = await Product.exists({ _id: req.params.id });
    if (!productExists) {
      throw new AppError('Product not found.', 404);
    }
    throw new AppError('Stock cannot become negative. Reduce the removal quantity and try again.', 400);
  }

  const history = await recordHistory({
    previousProduct,
    action: 'stock-out',
    quantity,
    reason: req.body.reason,
    notes: req.body.notes,
    userId: req.user._id
  });

  const product = await Product.findById(req.params.id).populate(populatedProductPaths);
  res.json({ message: 'Stock updated successfully.', product, history });
});

const getStockHistory = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const query = {};

  if (req.query.product || req.query.productId) {
    const productId = req.query.product || req.query.productId;
    assertValidObjectId(productId, 'product ID');
    query.productId = productId;
  }

  if (['stock-in', 'stock-out'].includes(req.query.action)) {
    query.action = req.query.action;
  }

  if (req.query.user) {
    const regex = new RegExp(escapeRegex(req.query.user), 'i');
    if (/^[a-f\d]{24}$/i.test(req.query.user)) {
      query.userId = req.query.user;
    } else {
      const users = await User.find({ $or: [{ name: regex }, { email: regex }] }).select('_id');
      query.userId = { $in: users.map((user) => user._id) };
    }
  }

  const dateFilter = {};
  if (req.query.date) {
    const start = new Date(req.query.date);
    if (Number.isNaN(start.getTime())) {
      throw new AppError('Invalid date filter.', 400);
    }
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    dateFilter.$gte = start;
    dateFilter.$lt = end;
  }
  if (req.query.from) dateFilter.$gte = new Date(req.query.from);
  if (req.query.to) {
    const end = new Date(req.query.to);
    end.setDate(end.getDate() + 1);
    dateFilter.$lt = end;
  }
  if (Object.keys(dateFilter).length) {
    query.createdAt = dateFilter;
  }

  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    query.$or = [
      { productName: regex },
      { productSku: regex },
      { reason: regex },
      { notes: regex }
    ];
  }

  const [history, total] = await Promise.all([
    StockHistory.find(query)
      .populate({ path: 'productId', select: 'name sku image category supplier', populate: populatedProductPaths })
      .populate({ path: 'userId', select: 'name email role' })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    StockHistory.countDocuments(query)
  ]);

  res.json({
    data: history,
    pagination: {
      page,
      limit,
      total,
      pages: Math.max(Math.ceil(total / limit), 1)
    }
  });
});

module.exports = {
  getStockHistory,
  stockIn,
  stockOut
};
