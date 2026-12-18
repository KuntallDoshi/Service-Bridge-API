const fs = require('fs');
const path = require('path');

let migrationPromise = null;

const splitSqlBatches = (sqlText) => sqlText
  .split(/^\s*GO\s*$/gim)
  .map((batch) => batch.trim())
  .filter(Boolean);

/**
 * Apply every idempotent SQL migration in filename order.
 *
 * The same promise is shared by concurrent requests so a cold IIS start cannot
 * execute ALTER TABLE statements more than once at the same time.
 */
const runMigrations = async (pool) => {
  if (migrationPromise) return migrationPromise;

  migrationPromise = (async () => {
    const migrationsDirectory = path.join(__dirname, 'migrations');
    const migrationFiles = fs.readdirSync(migrationsDirectory)
      .filter((fileName) => fileName.toLowerCase().endsWith('.sql'))
      .sort();

    for (const fileName of migrationFiles) {
      const migrationPath = path.join(migrationsDirectory, fileName);
      const sqlText = fs.readFileSync(migrationPath, 'utf8');
      const batches = splitSqlBatches(sqlText);

      for (const batch of batches) {
        await pool.request().query(batch);
      }

      console.log(`[MIGRATE] Applied ${fileName}`);
    }
  })();

  try {
    await migrationPromise;
  } catch (error) {
    migrationPromise = null;
    throw error;
  }
};

module.exports = {
  runMigrations,
  splitSqlBatches
};
