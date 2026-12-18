const { query, executeTransaction, sql } = require('../../config/database');
const ApiError = require('../../utils/apiError');

/**
 * Record AMC / Job Payment
 */
const recordPayment = async (data) => {
  const invoiceNo = data.invoiceNo || `INV-${Date.now()}`;

  return await executeTransaction(async (transaction, request) => {
    // 1. Insert Payment
    const insertReq = new sql.Request(transaction);
    const payRes = await insertReq
      .input('customerId', sql.BigInt, data.customerId)
      .input('amcContractId', sql.BigInt, data.amcContractId || null)
      .input('jobId', sql.BigInt, data.jobId || null)
      .input('invoiceNo', sql.NVarChar, invoiceNo)
      .input('amount', sql.Decimal(18, 2), data.amount)
      .input('status', sql.NVarChar, data.status || 'PAID')
      .input('method', sql.NVarChar, data.method || 'CASH')
      .input('transactionRef', sql.NVarChar, data.transactionRef || null)
      .query(`
        INSERT INTO dbo.tbl_Payments (
          customerId, amcContractId, jobId, invoiceNo, amount, status, method, transactionRef
        ) OUTPUT INSERTED.* VALUES (
          @customerId, @amcContractId, @jobId, @invoiceNo, @amount, @status, @method, @transactionRef
        )
      `);

    const payment = payRes.recordset[0];

    // 2. Update linked AMC paymentStatus if fully paid
    if (data.amcContractId && data.status === 'PAID') {
      const updateAmcReq = new sql.Request(transaction);
      await updateAmcReq
        .input('amcId', sql.BigInt, data.amcContractId)
        .query(`UPDATE dbo.tbl_AMCContracts SET paymentStatus = 'PAID', updatedAt = GETDATE() WHERE id = @amcId`);
    }

    return payment;
  });
};

/**
 * Get Payments List with Filters
 */
const getPayments = async (queryParams) => {
  const page = parseInt(queryParams.page, 10) || 1;
  const limit = parseInt(queryParams.limit, 10) || 20;
  const offset = (page - 1) * limit;

  const status = queryParams.status;
  const customerId = queryParams.customerId;
  const amcContractId = queryParams.amcContractId;
  const method = queryParams.method;
  const search = queryParams.search;

  let whereClause = 'WHERE 1=1';
  const params = { limit, offset };

  if (status) {
    whereClause += ' AND p.status = @status';
    params.status = status;
  }
  if (customerId) {
    whereClause += ' AND p.customerId = @customerId';
    params.customerId = customerId;
  }
  if (amcContractId) {
    whereClause += ' AND p.amcContractId = @amcContractId';
    params.amcContractId = amcContractId;
  }
  if (method) {
    whereClause += ' AND p.method = @method';
    params.method = method;
  }
  if (search) {
    whereClause += ' AND (p.invoiceNo LIKE @search OR c.name LIKE @search OR c.mobile LIKE @search OR p.transactionRef LIKE @search)';
    params.search = `%${search}%`;
  }

  const countResult = await query(
    `SELECT COUNT(*) as total FROM dbo.tbl_Payments p INNER JOIN dbo.tbl_Customers c ON p.customerId = c.id ${whereClause}`,
    params
  );
  const total = countResult.recordset[0].total;

  const dataResult = await query(
    `SELECT p.*, c.name as customerName, c.mobile as customerMobile, c.city as customerCity, amc.contractNo
     FROM dbo.tbl_Payments p
     INNER JOIN dbo.tbl_Customers c ON p.customerId = c.id
     LEFT JOIN dbo.tbl_AMCContracts amc ON p.amcContractId = amc.id
     ${whereClause}
     ORDER BY p.id DESC
     OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`,
    params
  );

  return {
    data: dataResult.recordset,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) }
  };
};

/**
 * Get Payment Details
 */
const getPaymentById = async (paymentId) => {
  const result = await query(
    `SELECT p.*, c.name as customerName, c.mobile as customerMobile, c.email as customerEmail, amc.contractNo
     FROM dbo.tbl_Payments p
     INNER JOIN dbo.tbl_Customers c ON p.customerId = c.id
     LEFT JOIN dbo.tbl_AMCContracts amc ON p.amcContractId = amc.id
     WHERE p.id = @paymentId`,
    { paymentId }
  );

  if (result.recordset.length === 0) {
    throw ApiError.notFound(`Payment ID ${paymentId} not found`);
  }

  return result.recordset[0];
};

/**
 * Correct Payment Metadata with Audit Trail
 */
const updatePayment = async (paymentId, data, adminUserId = 1) => {
  const payment = await getPaymentById(paymentId);

  const updates = [];
  const params = { paymentId };

  if (data.method !== undefined) { updates.push('method = @method'); params.method = data.method; }
  if (data.transactionRef !== undefined) { updates.push('transactionRef = @transactionRef'); params.transactionRef = data.transactionRef; }
  if (data.status !== undefined) { updates.push('status = @status'); params.status = data.status; }
  if (data.invoiceNo !== undefined) { updates.push('invoiceNo = @invoiceNo'); params.invoiceNo = data.invoiceNo; }

  if (updates.length > 0) {
    await query(`UPDATE dbo.tbl_Payments SET ${updates.join(', ')} WHERE id = @paymentId`, params);
    
    // Audit log
    await query(
      `INSERT INTO dbo.tbl_AuditLogs (actorUserId, action, entityType, entityId, metadata)
       VALUES (@adminUserId, 'PAYMENT_UPDATED', 'tbl_Payments', @paymentId, @metadata)`,
      {
        adminUserId,
        paymentId,
        metadata: JSON.stringify({ oldPayment: payment, updatedFields: data })
      }
    );
  }

  return await getPaymentById(paymentId);
};

/**
 * Payment Summary (Paid, Partial, Pending, Overdue Totals)
 */
const getPaymentSummary = async () => {
  const result = await query(
    `SELECT 
        ISNULL(SUM(CASE WHEN status = 'PAID' THEN amount ELSE 0 END), 0) as paidAmount,
        ISNULL(SUM(CASE WHEN status = 'PARTIAL' THEN amount ELSE 0 END), 0) as partialAmount,
        ISNULL(SUM(CASE WHEN status = 'PENDING' THEN amount ELSE 0 END), 0) as pendingAmount,
        ISNULL(SUM(CASE WHEN status = 'OVERDUE' THEN amount ELSE 0 END), 0) as overdueAmount,
        ISNULL(SUM(amount), 0) as totalBilledAmount
     FROM dbo.tbl_Payments`
  );

  return result.recordset[0];
};

module.exports = {
  recordPayment,
  getPayments,
  getPaymentById,
  updatePayment,
  getPaymentSummary
};
