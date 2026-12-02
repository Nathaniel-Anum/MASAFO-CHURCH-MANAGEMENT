require('dotenv').config();

function parseFrontendOrigins(rawOrigins) {
  return rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const defaultFrontendOrigins = 'http://localhost:5173,http://localhost:5175';

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || 'development-only-secret',
  frontendOrigins: parseFrontendOrigins(process.env.FRONTEND_ORIGIN || defaultFrontendOrigins)
};

module.exports = { env };
