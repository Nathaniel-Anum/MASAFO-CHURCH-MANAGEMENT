const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const routes = require('./routes');
const { env } = require('./config/env');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    // Allow server-to-server tools and non-browser requests without an Origin header.
    if (!origin) {
      return callback(null, true);
    }

    if (env.frontendOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true
}));
app.use(express.json({ limit: '1mb' }));

if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

app.use('/api', routes);
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
