const ApiError = require('../utils/apiError');
const config = require('../config/env');

/**
 * Global Exception Handler Middleware
 */
const errorHandler = (err, req, res, next) => {
  let error = err;

  // Multer Error Handling
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      error = ApiError.badRequest(`File size exceeds limit of ${config.UPLOAD.maxSizeBytes / (1024 * 1024)}MB`, 'FILE_TOO_LARGE');
    } else {
      error = ApiError.badRequest(err.message, 'FILE_UPLOAD_ERROR');
    }
  }

  // Convert generic Error to ApiError
  if (!(error instanceof ApiError)) {
    const statusCode = error.statusCode || 500;
    const message = error.message || 'Internal Server Error';
    error = new ApiError(statusCode, message, 'INTERNAL_ERROR', error.errors || []);
  }

  const response = {
    success: false,
    code: error.code || 'ERROR',
    message: error.message,
    ...(error.errors && error.errors.length > 0 && { errors: error.errors }),
    ...(config.NODE_ENV === 'development' && { stack: err.stack })
  };

  console.error(`[Error Handler] ${req.method} ${req.url} - ${error.message}`);
  if (config.NODE_ENV === 'development' && !(err instanceof ApiError)) {
    console.error(err);
  }

  return res.status(error.statusCode || 500).json(response);
};

module.exports = errorHandler;
