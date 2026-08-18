const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { assertValidObjectId, escapeRegex, requireFields } = require('../utils/validators');
const Product = require('../models/Product');
const Supplier = require('../models/Supplier');

const addSupplierStats = async (suppliers) => {
  const ids = suppliers.map((supplier) => supplier._id);
  const stats = await Product.aggregate([
    { $match: { supplier: { $in: ids } } },
    {
      $group: {
        _id: '$supplier',
        productCount: { $sum: 1 },
        totalStock: { $sum: '$quantity' }
      }
    }
  ]);

  const statsById = new Map(stats.map((item) => [String(item._id), item]));
  return suppliers.map((supplier) => {
    const plain = supplier.toObject();
    const stat = statsById.get(String(supplier._id)) || {};
    plain.productCount = stat.productCount || 0;
    plain.totalStock = stat.totalStock || 0;
    return plain;
  });
};

const getSuppliers = asyncHandler(async (req, res) => {
  const query = {};
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    query.$or = [
      { name: regex },
      { company: regex },
      { email: regex },
      { phone: regex }
    ];
  }

  const suppliers = await Supplier.find(query).sort({ name: 1 });
  res.json({ data: await addSupplierStats(suppliers) });
});

const createSupplier = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name']);
  const supplier = await Supplier.create({
    name: req.body.name,
    company: req.body.company || '',
    email: req.body.email || '',
    phone: req.body.phone || '',
    address: req.body.address || '',
    website: req.body.website || '',
    notes: req.body.notes || ''
  });

  res.status(201).json({ message: 'Supplier added successfully.', supplier });
});

const updateSupplier = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'supplier ID');
  const supplier = await Supplier.findById(req.params.id);

  if (!supplier) {
    throw new AppError('Supplier not found.', 404);
  }

  ['name', 'company', 'email', 'phone', 'address', 'website', 'notes'].forEach((field) => {
    if (req.body[field] !== undefined) supplier[field] = req.body[field];
  });

  await supplier.save();
  res.json({ message: 'Supplier updated successfully.', supplier });
});

const deleteSupplier = asyncHandler(async (req, res) => {
  assertValidObjectId(req.params.id, 'supplier ID');
  const supplier = await Supplier.findById(req.params.id);

  if (!supplier) {
    throw new AppError('Supplier not found.', 404);
  }

  const productCount = await Product.countDocuments({ supplier: supplier._id });
  const strategy = req.query.strategy || req.body.strategy;
  const targetSupplier = req.query.targetSupplier || req.body.targetSupplier;
  const confirmed = req.query.confirm === 'true' || req.body.confirm === true;

  if (productCount > 0 && !confirmed) {
    throw new AppError(
      `This supplier has ${productCount} assigned product${productCount === 1 ? '' : 's'}. Choose how to handle them before deleting.`,
      400,
      { requiresHandling: true, productCount }
    );
  }

  if (productCount > 0) {
    if (strategy === 'reassign') {
      assertValidObjectId(targetSupplier, 'target supplier ID');
      if (String(targetSupplier) === String(supplier._id)) {
        throw new AppError('Choose a different supplier for reassignment.', 400);
      }
      const replacement = await Supplier.findById(targetSupplier);
      if (!replacement) throw new AppError('Target supplier not found.', 404);
      await Product.updateMany({ supplier: supplier._id }, { supplier: replacement._id });
    } else if (strategy === 'delete-products') {
      await Product.deleteMany({ supplier: supplier._id });
    } else {
      throw new AppError('Select either reassign or delete-products before deleting this supplier.', 400);
    }
  }

  await supplier.deleteOne();
  res.json({ message: 'Supplier deleted successfully.' });
});

module.exports = {
  createSupplier,
  deleteSupplier,
  getSuppliers,
  updateSupplier
};
