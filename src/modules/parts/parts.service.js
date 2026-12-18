const { query, executeTransaction, sql } = require('../../config/database');
const ApiError = require('../../utils/apiError');

const createPart = async (data) => {
  const existing = await query(`SELECT id FROM dbo.tbl_PartsMaster WHERE sku = @sku`, { sku: data.sku });
  if (existing.recordset.length > 0) {
    throw ApiError.conflict(`Part with SKU '${data.sku}' already exists`);
  }

  const result = await query(
    `INSERT INTO dbo.tbl_PartsMaster (sku, name, unitPrice, stockQuantity, reorderThreshold)
     OUTPUT INSERTED.*
     VALUES (@sku, @name, @unitPrice, @stockQuantity, @reorderThreshold)`,
    {
      sku: data.sku,
      name: data.name,
      unitPrice: data.unitPrice,
      stockQuantity: data.stockQuantity || 0,
      reorderThreshold: data.reorderThreshold || 5
    }
  );

  return result.recordset[0];
};

const getParts = async (queryParams = {}) => {
  let whereClause = 'WHERE isActive = 1';
  const params = {};

  if (queryParams.search) {
    whereClause += ' AND (sku LIKE @search OR name LIKE @search)';
    params.search = `%${queryParams.search}%`;
  }

  const result = await query(`SELECT * FROM dbo.tbl_PartsMaster ${whereClause} ORDER BY name ASC`, params);
  return result.recordset;
};

const updatePart = async (partId, data) => {
  const updates = [];
  const params = { partId };

  if (data.name !== undefined) { updates.push('name = @name'); params.name = data.name; }
  if (data.unitPrice !== undefined) { updates.push('unitPrice = @unitPrice'); params.unitPrice = data.unitPrice; }
  if (data.stockQuantity !== undefined) { updates.push('stockQuantity = @stockQuantity'); params.stockQuantity = data.stockQuantity; }
  if (data.reorderThreshold !== undefined) { updates.push('reorderThreshold = @reorderThreshold'); params.reorderThreshold = data.reorderThreshold; }
  if (data.isActive !== undefined) { updates.push('isActive = @isActive'); params.isActive = data.isActive ? 1 : 0; }

  if (updates.length > 0) {
    await query(`UPDATE dbo.tbl_PartsMaster SET ${updates.join(', ')} WHERE id = @partId`, params);
  }

  const res = await query(`SELECT * FROM dbo.tbl_PartsMaster WHERE id = @partId`, { partId });
  return res.recordset[0];
};

const adjustInventory = async (data, adminUserId = 1) => {
  const partRes = await query(`SELECT * FROM dbo.tbl_PartsMaster WHERE id = @partId`, { partId: data.partId });
  if (partRes.recordset.length === 0) {
    throw ApiError.notFound(`Part ID ${data.partId} not found`);
  }

  const part = partRes.recordset[0];
  const delta = data.adjustmentType === 'IN' ? data.quantity : -data.quantity;
  const newStock = part.stockQuantity + delta;

  if (newStock < 0) {
    throw ApiError.badRequest(`Insufficient stock for part '${part.name}'. Current: ${part.stockQuantity}`);
  }

  await executeTransaction(async (transaction, request) => {
    // 1. Update stock
    const updateReq = new sql.Request(transaction);
    await updateReq
      .input('partId', sql.BigInt, data.partId)
      .input('newStock', sql.Int, newStock)
      .query(`UPDATE dbo.tbl_PartsMaster SET stockQuantity = @newStock WHERE id = @partId`);

    // 2. Audit log
    const auditReq = new sql.Request(transaction);
    await auditReq
      .input('adminUserId', sql.BigInt, adminUserId)
      .input('partId', sql.BigInt, data.partId)
      .input('metadata', sql.NVarChar, JSON.stringify({
        sku: part.sku,
        partName: part.name,
        adjustmentType: data.adjustmentType,
        quantity: data.quantity,
        oldStock: part.stockQuantity,
        newStock,
        reason: data.reason
      }))
      .query(`
        INSERT INTO dbo.tbl_AuditLogs (actorUserId, action, entityType, entityId, metadata)
        VALUES (@adminUserId, 'INVENTORY_ADJUSTMENT', 'tbl_PartsMaster', @partId, @metadata)
      `);
  });

  return { partId: data.partId, sku: part.sku, oldStock: part.stockQuantity, newStock, adjustmentType: data.adjustmentType };
};

const getLowStockParts = async () => {
  const result = await query(
    `SELECT * FROM dbo.tbl_PartsMaster WHERE stockQuantity <= reorderThreshold AND isActive = 1 ORDER BY stockQuantity ASC`
  );
  return result.recordset;
};

const getInventoryLedger = async () => {
  const result = await query(
    `SELECT al.*, u.name as actorName 
     FROM dbo.tbl_AuditLogs al
     INNER JOIN dbo.tbl_Users u ON al.actorUserId = u.id
     WHERE al.entityType = 'tbl_PartsMaster'
     ORDER BY al.id DESC`
  );
  return result.recordset;
};

module.exports = {
  createPart,
  getParts,
  updatePart,
  adjustInventory,
  getLowStockParts,
  getInventoryLedger
};
