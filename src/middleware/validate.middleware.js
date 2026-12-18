const ApiError = require('../utils/apiError');

/**
 * Zod Schema Validation Middleware
 * @param {import('zod').ZodSchema} schema 
 */
const validate = (schema) => (req, res, next) => {
  try {
    const parsed = schema.parse({
      body: req.body,
      query: req.query,
      params: req.params
    });
    
    // Replace with validated/parsed data
    req.body = parsed.body || req.body;
    req.query = parsed.query || req.query;
    req.params = parsed.params || req.params;

    next();
  } catch (err) {
    if (err.errors) {
      const formattedErrors = err.errors.map(e => ({
        field: e.path.join('.').replace(/^(body|query|params)\./, ''),
        message: e.message
      }));

      return next(ApiError.badRequest('Validation failed', 'VALIDATION_ERROR', formattedErrors));
    }
    next(err);
  }
};

module.exports = validate;
