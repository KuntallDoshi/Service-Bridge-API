const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';

module.exports = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: nodeEnv,
  API_PREFIX: process.env.API_PREFIX || '/api/v1',

  // MSSQL Database Config
  DB: {
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || '',
    server: process.env.DB_SERVER || 'localhost',
    database: process.env.DB_NAME || 'AMC_Service_DB',
    port: parseInt(process.env.DB_PORT, 10) || 1433,
    options: {
      encrypt: process.env.DB_ENCRYPT === 'true',
      trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE === 'true',
      enableArithAbort: true
    },
    pool: {
      max: parseInt(process.env.DB_POOL_MAX, 10) || 10,
      min: parseInt(process.env.DB_POOL_MIN, 10) || 0,
      idleTimeoutMillis: parseInt(process.env.DB_POOL_IDLE_TIMEOUT, 10) || 30000
    }
  },

  // JWT Configuration
  JWT: {
    secret: process.env.JWT_SECRET || 'amc_jwt_default_secret_key',
    expiresIn: process.env.JWT_EXPIRES_IN || '12h',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'amc_jwt_refresh_default_secret',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
  },

  // One-time initial admin creation. Always configure an explicit key in production.
  ADMIN_BOOTSTRAP: {
    enabled: process.env.ADMIN_BOOTSTRAP_ENABLED
      ? process.env.ADMIN_BOOTSTRAP_ENABLED === 'true'
      : nodeEnv !== 'production',
    key: process.env.ADMIN_BOOTSTRAP_KEY || (nodeEnv !== 'production' ? 'ServiceGo@Setup2026' : '')
  },

  // Upload Configuration
  UPLOAD: {
    path: process.env.UPLOAD_PATH || 'uploads',
    maxSizeBytes: (parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 10) * 1024 * 1024,
    allowedTypes: (process.env.ALLOWED_FILE_TYPES || 'pdf,jpg,jpeg,png').split(',')
  }
};
