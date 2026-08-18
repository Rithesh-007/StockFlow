const mongoose = require('mongoose');

const stockHistorySchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    productName: {
      type: String,
      required: true,
      trim: true
    },
    productSku: {
      type: String,
      required: true,
      trim: true
    },
    action: {
      type: String,
      enum: ['stock-in', 'stock-out'],
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1.']
    },
    previousStock: {
      type: Number,
      required: true,
      min: 0
    },
    newStock: {
      type: Number,
      required: true,
      min: 0
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

stockHistorySchema.virtual('actionLabel').get(function getActionLabel() {
  return this.action === 'stock-in' ? 'STOCK IN' : 'STOCK OUT';
});

stockHistorySchema.index({ createdAt: -1 });
stockHistorySchema.index({ productName: 'text', productSku: 'text', reason: 'text', notes: 'text' });

module.exports = mongoose.model('StockHistory', stockHistorySchema);
