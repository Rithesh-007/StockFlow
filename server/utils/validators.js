const mongoose = require('mongoose');
const AppError = require('./AppError');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(String(id));

const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toNumber = (value, field, options = {}) => {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    throw new AppError(`${field} must be a valid number.`, 400);
  }
  if (options.integer && !Number.isInteger(number)) {
    throw new AppError(`${field} must be a whole number.`, 400);
  }
  if (options.min !== undefined && number < options.min) {
    throw new AppError(`${field} cannot be less than ${options.min}.`, 400);
  }
  return number;
};

const requireFields = (body, fields) => {
  const missing = fields.filter((field) => {
    const value = body[field];
    return value === undefined || value === null || String(value).trim() === '';
  });

  if (missing.length) {
    throw new AppError(`Missing required field${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}.`, 400);
  }
};

const getPagination = (query) => {
  const page = Math.max(Number.parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

const assertValidObjectId = (id, label = 'ID') => {
  if (!isValidObjectId(id)) {
    throw new AppError(`Invalid ${label}.`, 400);
  }
};

module.exports = {
  assertValidObjectId,
  escapeRegex,
  getPagination,
  isValidObjectId,
  requireFields,
  toNumber
};
