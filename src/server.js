const app = require('./app');
const config = require('./config/env');
const { getPool, closePool } = require('./config/database');

const PORT = config.PORT;

const startServer = async () => {
  try {
    console.log('====================================================');
    console.log('🚀 Initializing AMC & Service Management System Backend');
    console.log('====================================================');

    const server = app.listen(PORT, () => {
      console.log(`[SERVER] API Server running on port: ${PORT}`);
      console.log(`[SERVER] Environment: ${config.NODE_ENV}`);
      console.log(`[SERVER] Health check available at: http://localhost:${PORT}${config.API_PREFIX}/health`);
      console.log('====================================================');
    });

    // Do not block iisnode from accepting the first request while SQL Server
    // establishes its pool. Database-backed routes will still report their
    // normal JSON error if the connection is unavailable.
    getPool()
      .then(() => console.log('[DATABASE] MSSQL connection pool is ready.'))
      .catch((dbErr) => {
        console.warn('[WARNING] MSSQL connection could not be established.');
        console.warn(`[WARNING] Database error details: ${dbErr.message}`);
      });

    // Graceful Shutdown Handler
    const shutdown = async (signal) => {
      console.log(`\n[SERVER] ${signal} signal received. Closing HTTP server and DB connections...`);
      server.close(async () => {
        await closePool();
        console.log('[SERVER] Server closed gracefully.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

  } catch (err) {
    console.error('[FATAL] Failed to start server:', err);
    process.exit(1);
  }
};

startServer();
