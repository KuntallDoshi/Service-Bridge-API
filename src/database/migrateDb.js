const { getPool, closePool } = require('../config/database');

const migrateDatabase = async () => {
  try {
    await getPool();
    console.log('[MIGRATE] Database migrations completed successfully.');
    await closePool();
    process.exit(0);
  } catch (error) {
    console.error('[MIGRATE] Database migration failed:', error.message);
    await closePool();
    process.exit(1);
  }
};

migrateDatabase();
