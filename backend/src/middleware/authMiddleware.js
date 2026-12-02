const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

function authenticate(req, res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: { message: 'Authentication required', statusCode: 401 } });
  }

  try {
    req.user = jwt.verify(token, env.jwtSecret);
    return next();
  } catch (error) {
    return res.status(401).json({ error: { message: 'Invalid or expired token', statusCode: 401 } });
  }
}

function authorize(requiredPermission) {
  return (req, res, next) => {
    const permissions = req.user && Array.isArray(req.user.permissions) ? req.user.permissions : [];

    if (!permissions.includes(requiredPermission)) {
      return res.status(403).json({ error: { message: 'Permission denied', statusCode: 403 } });
    }

    return next();
  };
}

module.exports = {
  authenticate,
  authorize
};
