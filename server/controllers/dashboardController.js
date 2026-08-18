const asyncHandler = require('../utils/asyncHandler');
const Product = require('../models/Product');
const StockHistory = require('../models/StockHistory');

const dayKey = (date) => date.toISOString().slice(0, 10);

const getStats = asyncHandler(async (req, res) => {
  const [summary = {}] = await Product.aggregate([
    {
      $group: {
        _id: null,
        totalProducts: { $sum: 1 },
        totalStock: { $sum: '$quantity' },
        inventoryValue: { $sum: { $multiply: ['$purchasePrice', '$quantity'] } },
        lowStock: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $gt: ['$quantity', 0] },
                  { $lte: ['$quantity', '$minStock'] }
                ]
              },
              1,
              0
            ]
          }
        },
        outOfStock: {
          $sum: {
            $cond: [{ $eq: ['$quantity', 0] }, 1, 0]
          }
        }
      }
    }
  ]);

  res.json({
    totalProducts: summary.totalProducts || 0,
    totalStock: summary.totalStock || 0,
    lowStock: summary.lowStock || 0,
    outOfStock: summary.outOfStock || 0,
    inventoryValue: Number((summary.inventoryValue || 0).toFixed(2))
  });
});

const getCharts = asyncHandler(async (req, res) => {
  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
  fourteenDaysAgo.setHours(0, 0, 0, 0);

  const [stockByCategory, movements, distribution] = await Promise.all([
    Product.aggregate([
      {
        $lookup: {
          from: 'categories',
          localField: 'category',
          foreignField: '_id',
          as: 'category'
        }
      },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: ['$category.name', 'Uncategorized'] },
          stock: { $sum: '$quantity' }
        }
      },
      { $sort: { stock: -1 } }
    ]),
    StockHistory.aggregate([
      { $match: { createdAt: { $gte: fourteenDaysAgo } } },
      {
        $group: {
          _id: {
            day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            action: '$action'
          },
          quantity: { $sum: '$quantity' }
        }
      },
      { $sort: { '_id.day': 1 } }
    ]),
    Product.aggregate([
      {
        $lookup: {
          from: 'categories',
          localField: 'category',
          foreignField: '_id',
          as: 'category'
        }
      },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: ['$category.name', 'Uncategorized'] },
          products: { $sum: 1 }
        }
      },
      { $sort: { products: -1 } }
    ])
  ]);

  const labels = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(fourteenDaysAgo);
    date.setDate(date.getDate() + index);
    return dayKey(date);
  });

  const movementByDay = new Map();
  movements.forEach((item) => {
    const current = movementByDay.get(item._id.day) || { stockIn: 0, stockOut: 0 };
    if (item._id.action === 'stock-in') current.stockIn = item.quantity;
    if (item._id.action === 'stock-out') current.stockOut = item.quantity;
    movementByDay.set(item._id.day, current);
  });

  res.json({
    inventoryOverview: {
      labels: stockByCategory.map((item) => item._id),
      values: stockByCategory.map((item) => item.stock)
    },
    stockMovement: {
      labels,
      stockIn: labels.map((label) => movementByDay.get(label)?.stockIn || 0),
      stockOut: labels.map((label) => movementByDay.get(label)?.stockOut || 0)
    },
    categoryDistribution: {
      labels: distribution.map((item) => item._id),
      values: distribution.map((item) => item.products)
    }
  });
});

const getRecentActivity = asyncHandler(async (req, res) => {
  const activity = await StockHistory.find()
    .populate({ path: 'productId', select: 'name sku image' })
    .populate({ path: 'userId', select: 'name email role' })
    .sort({ createdAt: -1 })
    .limit(8);

  res.json({ data: activity });
});

const getLowStock = asyncHandler(async (req, res) => {
  const products = await Product.find({
    $expr: { $lte: ['$quantity', '$minStock'] }
  })
    .populate({ path: 'category', select: 'name image' })
    .populate({ path: 'supplier', select: 'name company' })
    .sort({ quantity: 1 })
    .limit(8);

  res.json({ data: products });
});

module.exports = {
  getCharts,
  getLowStock,
  getRecentActivity,
  getStats
};
