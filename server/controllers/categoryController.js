const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { assertValidObjectId, escapeRegex, requireFields } = require('../utils/validators');
const Category = require('../models/Category');
const Product = require('../models/Product');

const addCategoryStats = async (categories) => {
  const ids = categories.map((category) => category._id);
  const stats = await Product.aggregate([
    { $match: { category: { $in: ids } } },
    {
      $group: {
        _id: '$category',
        productCount: { $sum: 1 },
        totalStock: { $sum: '$quantity' }
      }
    }
  ]);

  const statsById = new Map(stats.map((item) => [String(item._id), item]));
  return categories.map((category) => {
    const plain = category.toObject();
    const stat = statsById.get(String(category._id)) || {};
    plain.productCount = stat.productCount || 0;
    plain.totalStock = stat.totalStock || 0;
    return plain;
  });
};

const getCategories = asyncHandler(async (req, res) => {
  const query = {};
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    query.$or = [{ name: regex }, { description: regex }];
  }

  const categories = await Category.find(query).sort({ name: 1 });
  res.json({ data: await addCategoryStats(categories) });
});

const createCategory = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name']);
  const category = await Category.create({
    name: req.body.name,
    description: req.body.description || '',
    image: req.body.image || ''
  });

  res.status(201).json({ message: 'Category added successfully.', category });
});

const updateCategory = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'category ID');
  const category = await Category.findById(req.params.id);

  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  if (req.body.name !== undefined) category.name = req.body.name;
  if (req.body.description !== undefined) category.description = req.body.description;
  if (req.body.image !== undefined) category.image = req.body.image;

  await category.save();
  res.json({ message: 'Category updated successfully.', category });
});

const deleteCategory = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'category ID');
  const category = await Category.findById(req.params.id);

  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  const productCount = await Product.countDocuments({ category: category._id });
  const strategy = req.query.strategy || req.body.strategy;
  const targetCategory = req.query.targetCategory || req.body.targetCategory;
  const confirmed = req.query.confirm === 'true' || req.body.confirm === true;

  if (productCount > 0 && !confirmed) {
    throw new AppError(
      `This category has ${productCount} assigned product${productCount === 1 ? '' : 's'}. Choose how to handle them before deleting.`,
      400,
      { requiresHandling: true, productCount }
    );
  }

  if (productCount > 0) {
    if (strategy === 'reassign') {
      assertValidObjectId(targetCategory, 'target category ID');
      if (String(targetCategory) === String(category._id)) {
        throw new AppError('Choose a different category for reassignment.', 400);
      }
      const replacement = await Category.findById(targetCategory);
      if (!replacement) throw new AppError('Target category not found.', 404);
      await Product.updateMany({ category: category._id }, { category: replacement._id });
    } else if (strategy === 'delete-products') {
      await Product.deleteMany({ category: category._id });
    } else {
      throw new AppError('Select either reassign or delete-products before deleting this category.', 400);
    }
  }

  await category.deleteOne();
  res.json({ message: 'Category deleted successfully.' });
});

module.exports = {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory
};
