const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const {
  assertValidObjectId,
  escapeRegex,
  getPagination,
  requireFields,
  toNumber
} = require('../utils/validators');
const Category = require('../models/Category');
const Product = require('../models/Product');
const StockHistory = require('../models/StockHistory');
const Supplier = require('../models/Supplier');

const populateProduct = [
  { path: 'category', select: 'name image description' },
  { path: 'supplier', select: 'name company email phone' }
];

const sortOptions = {
  'name-az': { name: 1 },
  'name-za': { name: -1 },
  'price-low-high': { sellingPrice: 1 },
  'price-high-low': { sellingPrice: -1 },
  'stock-low-high': { quantity: 1 },
  'stock-high-low': { quantity: -1 },
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 }
};

const addStockStatusFilter = (query, status) => {
  if (status === 'in-stock') {
    query.$expr = { $gt: ['$quantity', '$minStock'] };
  }

  if (status === 'low-stock') {
    query.$expr = {
      $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$minStock'] }]
    };
  }

  if (status === 'out-of-stock') {
    query.quantity = 0;
  }
};

const buildProductPayload = (body, { includeQuantity = false } = {}) => {
  const payload = {
    name: body.name,
    sku: body.sku,
    description: body.description || '',
    category: body.category,
    supplier: body.supplier,
    image: body.image || ''
  };

  if (body.purchasePrice !== undefined) {
    payload.purchasePrice = toNumber(body.purchasePrice, 'Purchase price', { min: 0 });
  }
  if (body.sellingPrice !== undefined) {
    payload.sellingPrice = toNumber(body.sellingPrice, 'Selling price', { min: 0 });
  }
  if (body.minStock !== undefined) {
    payload.minStock = toNumber(body.minStock, 'Minimum stock', { min: 0, integer: true });
  }
  if (body.maxStock !== undefined && body.maxStock !== '') {
    payload.maxStock = toNumber(body.maxStock, 'Maximum stock', { min: 0, integer: true });
  }
  if (includeQuantity && body.quantity !== undefined) {
    payload.quantity = toNumber(body.quantity, 'Quantity', { min: 0, integer: true });
  }

  Object.keys(payload).forEach((key) => {
    if (payload[key] === undefined) delete payload[key];
  });

  return payload;
};

const assertRefsExist = async (categoryId, supplierId) => {
  assertValidObjectId(categoryId, 'category ID');
  assertValidObjectId(supplierId, 'supplier ID');

  const [category, supplier] = await Promise.all([
    Category.findById(categoryId),
    Supplier.findById(supplierId)
  ]);

  if (!category) throw new AppError('Category not found.', 404);
  if (!supplier) throw new AppError('Supplier not found.', 404);
};

const getProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const query = {};

  if (req.query.category) {
    assertValidObjectId(req.query.category, 'category ID');
    query.category = req.query.category;
  }

  if (req.query.supplier) {
    assertValidObjectId(req.query.supplier, 'supplier ID');
    query.supplier = req.query.supplier;
  }

  if (req.query.minPrice || req.query.maxPrice) {
    query.sellingPrice = {};
    if (req.query.minPrice) query.sellingPrice.$gte = toNumber(req.query.minPrice, 'Minimum price', { min: 0 });
    if (req.query.maxPrice) query.sellingPrice.$lte = toNumber(req.query.maxPrice, 'Maximum price', { min: 0 });
  }

  addStockStatusFilter(query, req.query.status);

  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    const [categories, suppliers] = await Promise.all([
      Category.find({ name: regex }).select('_id'),
      Supplier.find({ $or: [{ name: regex }, { company: regex }] }).select('_id')
    ]);

    query.$or = [
      { name: regex },
      { sku: regex },
      { description: regex },
      { category: { $in: categories.map((category) => category._id) } },
      { supplier: { $in: suppliers.map((supplier) => supplier._id) } }
    ];
  }

  const sort = sortOptions[req.query.sort] || sortOptions.newest;
  const [products, total] = await Promise.all([
    Product.find(query).populate(populateProduct).sort(sort).skip(skip).limit(limit),
    Product.countDocuments(query)
  ]);

  res.json({
    data: products,
    pagination: {
      page,
      limit,
      total,
      pages: Math.max(Math.ceil(total / limit), 1)
    }
  });
});

const getProduct = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'product ID');
  const product = await Product.findById(req.params.id).populate(populateProduct);

  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  res.json({ product });
});

const createProduct = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name', 'sku', 'category', 'supplier', 'purchasePrice', 'sellingPrice']);
  const payload = buildProductPayload(req.body, { includeQuantity: true });

  await assertRefsExist(payload.category, payload.supplier);

  const product = await Product.create(payload);
  const populatedProduct = await Product.findById(product._id).populate(populateProduct);

  if (product.quantity > 0) {
    await StockHistory.create({
      productId: product._id,
      productName: product.name,
      productSku: product.sku,
      action: 'stock-in',
      quantity: product.quantity,
      previousStock: 0,
      newStock: product.quantity,
      reason: 'Initial Stock',
      notes: 'Opening quantity entered when product was created.',
      userId: req.user._id
    });
  }

  res.status(201).json({ message: 'Product added successfully.', product: populatedProduct });
});

const updateProduct = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'product ID');

  const existingProduct = await Product.findById(req.params.id);
  if (!existingProduct) {
    throw new AppError('Product not found.', 404);
  }

  const payload = buildProductPayload(req.body, { includeQuantity: false });
  if (payload.category || payload.supplier) {
    await assertRefsExist(payload.category || existingProduct.category, payload.supplier || existingProduct.supplier);
  }

  delete payload.quantity;

  Object.assign(existingProduct, payload);
  await existingProduct.save();

  const product = await Product.findById(existingProduct._id).populate(populateProduct);
  res.json({ message: 'Product updated successfully.', product });
});

const deleteProduct = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'product ID');
  const product = await Product.findByIdAndDelete(req.params.id);

  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  res.json({ message: 'Product deleted successfully.' });
});

module.exports = {
  createProduct,
  deleteProduct,
  getProduct,
  getProducts,
  updateProduct
};
