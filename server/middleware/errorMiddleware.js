const AppError = require('../utils/AppError');

const notFound = (req, res, next) => {
  next(new AppError(`Route not found: ${req.originalUrl}`, 404));
};

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || res.statusCode || 500;
  let message = err.message || 'Something went wrong. Please try again.';
  let details = err.details || null;

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed.';
    details = Object.values(err.errors).map((error) => error.message);
  }

  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate ${field}. Please use a different value.`;
  }

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}.`;
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication failed. Please sign in again.';
  }

  const response = {
    message: statusCode >= 500 ? 'Something went wrong. Please try again.' : message
  };

  if (details) {
    response.details = details;
  }

  if (process.env.NODE_ENV !== 'production' && statusCode >= 500) {
    response.debug = err.message;
  }

  res.status(statusCode).json(response);
};

module.exports = { errorHandler, notFound };
