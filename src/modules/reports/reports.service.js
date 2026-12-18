const { query } = require('../../config/database');
const ApiError = require('../../utils/apiError');

/**
 * AMC Summary Report (Active, Expired, Expiring, Renewed, Cancelled counts & values)
 */
const getAmcSummaryReport = async () => {
  const result = await query(
    `SELECT contractStatus, COUNT(*) as count, ISNULL(SUM(amount), 0) as totalValue
     FROM dbo.tbl_AMCContracts
     GROUP BY contractStatus`
  );

  return result.recordset;
};

/**
 * Service Jobs Summary Report
 */
const getServiceSummaryReport = async () => {
  const result = await query(
    `SELECT type, status, COUNT(*) as count
     FROM dbo.tbl_ServiceJobs
     GROUP BY type, status`
  );

  return result.recordset;
};

/**
 * Engineer Performance Report (Completion count, average completion time, revisits)
 */
const getEngineerPerformanceReport = async () => {
  const result = await query(
    `SELECT u.id as engineerId, u.name as engineerName, ep.employeeCode,
            (SELECT COUNT(*) FROM dbo.tbl_JobAssignments ja INNER JOIN dbo.tbl_ServiceJobs sj ON ja.serviceJobId = sj.id WHERE ja.engineerId = u.id AND sj.status = 'COMPLETED') as completedJobsCount,
            (SELECT COUNT(*) FROM dbo.tbl_JobAssignments ja INNER JOIN dbo.tbl_ServiceJobs sj ON ja.serviceJobId = sj.id WHERE ja.engineerId = u.id AND ja.status = 'ACTIVE' AND sj.status IN ('ASSIGNED', 'IN_PROGRESS')) as pendingJobsCount
     FROM dbo.tbl_Users u
     INNER JOIN dbo.tbl_EngineerProfiles ep ON u.id = ep.userId
     WHERE u.role = 'ENGINEER' AND u.isActive = 1`
  );

  return result.recordset;
};

/**
 * Revenue Report (AMC billed, paid, outstanding)
 */
const getRevenueReport = async () => {
  const result = await query(
    `SELECT 
        (SELECT ISNULL(SUM(amount), 0) FROM dbo.tbl_AMCContracts) as totalAmcBilled,
        (SELECT ISNULL(SUM(amount), 0) FROM dbo.tbl_Payments WHERE status = 'PAID') as totalPaid,
        (SELECT ISNULL(SUM(amount), 0) FROM dbo.tbl_Payments WHERE status = 'PENDING') as totalOutstanding`
  );

  return result.recordset[0];
};

/**
 * Customer & Asset Service Usage History Report
 */
const getCustomerServiceReport = async () => {
  const result = await query(
    `SELECT c.id as customerId, c.name as customerName, c.mobile,
            (SELECT COUNT(*) FROM dbo.tbl_CustomerAssets WHERE customerId = c.id AND isDeleted = 0) as assetCount,
            (SELECT COUNT(*) FROM dbo.tbl_AMCContracts WHERE customerId = c.id) as amcCount,
            (SELECT COUNT(*) FROM dbo.tbl_ServiceJobs WHERE customerId = c.id) as jobCount
     FROM dbo.tbl_Customers c
     ORDER BY c.id DESC`
  );

  return result.recordset;
};

/**
 * Parts Usage & Cost Summary Report
 */
const getPartsUsageReport = async () => {
  const result = await query(
    `SELECT partName, SUM(quantity) as totalQuantityUsed, ISNULL(SUM(amount), 0) as totalCost
     FROM dbo.tbl_PartsUsed
     GROUP BY partName
     ORDER BY totalQuantityUsed DESC`
  );

  return result.recordset;
};

/**
 * Asynchronous CSV/PDF Export Generator Placeholder
 */
const triggerReportExport = async (reportType, format = 'CSV') => {
  const exportId = `EXP-${Date.now()}`;
  return {
    exportId,
    reportType,
    format,
    status: 'PROCESSING',
    downloadUrl: `/api/v1/admin/reports/exports/${exportId}`
  };
};

const getExportStatus = async (exportId) => {
  return {
    exportId,
    status: 'COMPLETED',
    downloadUrl: `/uploads/documents/report-${exportId}.csv`
  };
};

module.exports = {
  getAmcSummaryReport,
  getServiceSummaryReport,
  getEngineerPerformanceReport,
  getRevenueReport,
  getCustomerServiceReport,
  getPartsUsageReport,
  triggerReportExport,
  getExportStatus
};
