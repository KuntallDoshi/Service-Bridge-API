const ApiError = require('../utils/apiError');

/**
 * Role-Based Access Control Guard
 * @param  {...string} allowedRoles - e.g. 'ADMIN', 'ENGINEER'
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return next(ApiError.unauthorized('User context missing'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(ApiError.forbidden(`Role '${req.user.role}' is not authorized to perform this action`));
    }

    next();
  };
};

module.exports = authorizeRoles;
