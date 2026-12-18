const sql = require('mssql');
const config = require('./env');
const { runMigrations } = require('../database/runMigrations');

let pool = null;
let connectionPromise = null;

/**
 * Get or initialize MSSQL Connection Pool
 */
const getPool = async () => {
  if (pool) return pool;
  if (connectionPromise) return connectionPromise;

  connectionPromise = (async () => {
    let connectedPool;

    try {
      connectedPool = await new sql.ConnectionPool(config.DB).connect();
      await runMigrations(connectedPool);

      connectedPool.on('error', err => {
        console.error('MSSQL Pool Error:', err);
      });

      pool = connectedPool;
      console.log(`[MSSQL] Successfully connected to database: ${config.DB.database} on ${config.DB.server}`);
      return pool;
    } catch (err) {
      if (connectedPool) {
        await connectedPool.close().catch(() => {});
      }
      console.error('[MSSQL] Database connection or migration failed:', err.message);
      throw err;
    } finally {
      connectionPromise = null;
    }
  })();

  return connectionPromise;
};

/**
 * Close MSSQL Connection Pool
 */
const closePool = async () => {
  try {
    if (pool) {
      await pool.close();
      pool = null;
      connectionPromise = null;
      console.log('[MSSQL] Connection pool closed.');
    }
  } catch (err) {
    console.error('[MSSQL] Error closing pool:', err.message);
  }
};

/**
 * Execute a parameterized SQL query
 * @param {string} queryText - SQL query string with @parameters
 * @param {Object} params - Key-value pair of parameters e.g. { name: 'John', id: 1 }
 */
const query = async (queryText, params = {}) => {
  const activePool = await getPool();
  const request = activePool.request();

  for (const [key, value] of Object.entries(params)) {
    if (value && typeof value === 'object' && value.type && value.value !== undefined) {
      request.input(key, value.type, value.value);
    } else {
      request.input(key, value);
    }
  }

  return await request.query(queryText);
};

/**
 * Execute work inside an MSSQL Transaction
 * @param {Function} callback - Async function receiving (transaction, request)
 */
const executeTransaction = async (callback) => {
  const activePool = await getPool();
  const transaction = new sql.Transaction(activePool);

  try {
    await transaction.begin();
    const request = new sql.Request(transaction);

    const result = await callback(transaction, request);

    await transaction.commit();
    return result;
  } catch (err) {
    try {
      await transaction.rollback();
    } catch (rollbackErr) {
      console.error('[MSSQL] Transaction rollback error:', rollbackErr.message);
    }
    throw err;
  }
};

module.exports = {
  sql,
  getPool,
  closePool,
  query,
  executeTransaction
};
