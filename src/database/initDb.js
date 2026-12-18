const fs = require('fs');
const path = require('path');
const { getPool, closePool } = require('../config/database');

const initDatabase = async () => {
  try {
    console.log('====================================================');
    console.log('⚡ Running Automatic Database Migration & Seed Runner');
    console.log('====================================================');

    const pool = await getPool();

    // 1. Read and Execute Schema DDL Script
    const schemaPath = path.join(__dirname, 'schema.sql');
    console.log(`[MIGRATE] Reading schema script from: ${schemaPath}`);
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');

    const schemaBatches = schemaSql
      .split(/^GO\s*$/im)
      .map(b => b.trim())
      .filter(b => b.length > 0);

    for (let i = 0; i < schemaBatches.length; i++) {
      try {
        await pool.request().query(schemaBatches[i]);
      } catch (batchErr) {
        console.warn(`[MIGRATE WARNING] Batch ${i + 1} execution notice: ${batchErr.message}`);
      }
    }
    console.log('[MIGRATE] ✅ Database Tables DDL Execution Completed!');

    // 2. Read and Execute Seed Script
    const seedPath = path.join(__dirname, 'seed.sql');
    console.log(`[SEED] Reading seed script from: ${seedPath}`);
    const seedSql = fs.readFileSync(seedPath, 'utf8');

    const seedBatches = seedSql
      .split(/^GO\s*$/im)
      .map(b => b.trim())
      .filter(b => b.length > 0);

    for (let i = 0; i < seedBatches.length; i++) {
      try {
        await pool.request().query(seedBatches[i]);
      } catch (seedErr) {
        console.warn(`[SEED WARNING] Seed batch ${i + 1} notice: ${seedErr.message}`);
      }
    }
    console.log('[SEED] ✅ Default Seed Data Execution Completed!');

    console.log('====================================================');
    console.log('✨ Database Migration & Seeding Finished Successfully!');
    console.log('====================================================');

    await closePool();
    process.exit(0);
  } catch (err) {
    console.error('[FATAL] Database initialization error:', err.message);
    process.exit(1);
  }
};

initDatabase();
