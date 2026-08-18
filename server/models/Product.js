const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required.'],
      trim: true,
      maxlength: 140
    },
    sku: {
      type: String,
      required: [true, 'SKU is required.'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 60
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required.']
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      required: [true, 'Supplier is required.']
    },
    purchasePrice: {
      type: Number,
      required: [true, 'Purchase price is required.'],
      min: [0, 'Purchase price cannot be negative.']
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required.'],
      min: [0, 'Selling price cannot be negative.']
    },
    quantity: {
      type: Number,
      required: true,
      min: [0, 'Quantity cannot be negative.'],
      default: 0
    },
    minStock: {
      type: Number,
      required: true,
      min: [0, 'Minimum stock cannot be negative.'],
      default: 10
    },
    maxStock: {
      type: Number,
      min: [0, 'Maximum stock cannot be negative.'],
      default: 100
    },
    image: {
      type: String,
      trim: true,
      default: ''
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

productSchema.virtual('status').get(function getStatus() {
  if (this.quantity === 0) return 'OUT OF STOCK';
  if (this.quantity <= this.minStock) return 'LOW STOCK';
  return 'IN STOCK';
});

productSchema.virtual('profit').get(function getProfit() {
  return Number((this.sellingPrice - this.purchasePrice).toFixed(2));
});

productSchema.virtual('profitMargin').get(function getProfitMargin() {
  if (!this.purchasePrice) return 0;
  return Number((((this.sellingPrice - this.purchasePrice) / this.purchasePrice) * 100).toFixed(2));
});

productSchema.pre('validate', function validateStockRange(next) {
  if (this.maxStock !== undefined && this.minStock !== undefined && this.maxStock < this.minStock) {
    this.invalidate('maxStock', 'Maximum stock must be greater than or equal to minimum stock.');
  }
  next();
});

productSchema.index({ name: 'text', sku: 'text', description: 'text' });

module.exports = mongoose.model('Product', productSchema);
