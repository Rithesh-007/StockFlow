const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Supplier name is required.'],
      trim: true,
      maxlength: 100
    },
    company: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ''
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Enter a valid email address.'],
      default: ''
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 40,
      default: ''
    },
    address: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ''
    },
    website: {
      type: String,
      trim: true,
      maxlength: 200,
      default: ''
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Supplier', supplierSchema);
