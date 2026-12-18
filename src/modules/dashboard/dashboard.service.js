const { query } = require('../../config/database');

/**
 * Get Admin Dashboard Overview Summary Metrics
 */
const getSummaryMetrics = async () => {
  const customerCount = await query(`SELECT COUNT(*) as total FROM dbo.tbl_Customers WHERE isActive = 1`);
  const activeAmcCount = await query(`SELECT COUNT(*) as total FROM dbo.tbl_AMCContracts WHERE contractStatus = 'ACTIVE'`);
  const expiredAmcCount = await query(`SELECT COUNT(*) as total FROM dbo.tbl_AMCContracts WHERE contractStatus = 'EXPIRED'`);
  const expiringAmcCount = await query(
    `SELECT COUNT(*) as total FROM dbo.tbl_AMCContracts WHERE contractStatus = 'ACTIVE' AND endDate BETWEEN GETDATE() AND DATEADD(day, 30, GETDATE())`
  );
  const todayJobsCount = await query(
    `SELECT COUNT(*) as total FROM dbo.tbl_ServiceJobs WHERE CAST(createdAt AS DATE) = CAST(GETDATE() AS DATE) OR CAST(preferredDate AS DATE) = CAST(GETDATE() AS DATE)`
  );
  const pendingJobsCount = await query(
    `SELECT COUNT(*) as total FROM dbo.tbl_ServiceJobs WHERE status IN ('CREATED', 'ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'IN_PROGRESS', 'ON_HOLD')`
  );
  const engineerCount = await query(`SELECT COUNT(*) as total FROM dbo.tbl_Users WHERE role = 'ENGINEER' AND isActive = 1`);
  const pendingPaymentsAmount = await query(
    `SELECT ISNULL(SUM(amount), 0) as total FROM dbo.tbl_Payments WHERE status = 'PENDING'`
  );

  return {
    totalCustomers: customerCount.recordset[0].total,
    activeAmcs: activeAmcCount.recordset[0].total,
    expiredAmcs: expiredAmcCount.recordset[0].total,
    expiringAmcs: expiringAmcCount.recordset[0].total,
    todayJobs: todayJobsCount.recordset[0].total,
    pendingJobs: pendingJobsCount.recordset[0].total,
    activeEngineers: engineerCount.recordset[0].total,
    pendingPaymentsAmount: pendingPaymentsAmount.recordset[0].total
  };
};

/**
 * Service Completion Trends Grouped by Day/Week/Month
 */
const getServiceTrend = async (period = 'month') => {
  const result = await query(
    `SELECT status, COUNT(*) as count 
     FROM dbo.tbl_ServiceJobs 
     WHERE createdAt >= DATEADD(month, -1, GETDATE())
     GROUP BY status`
  );
  return result.recordset;
};

/**
 * Revenue Metrics & Outstanding Totals
 */
const getRevenueMetrics = async () => {
  const paidResult = await query(
    `SELECT ISNULL(SUM(amount), 0) as totalPaid FROM dbo.tbl_Payments WHERE status = 'PAID'`
  );
  const pendingResult = await query(
    `SELECT ISNULL(SUM(amount), 0) as totalPending FROM dbo.tbl_Payments WHERE status = 'PENDING'`
  );
  const amcTotalResult = await query(
    `SELECT ISNULL(SUM(amount), 0) as totalAmcBilled FROM dbo.tbl_AMCContracts`
  );

  return {
    totalAmcBilled: amcTotalResult.recordset[0].totalAmcBilled,
    totalPaid: paidResult.recordset[0].totalPaid,
    totalPending: pendingResult.recordset[0].totalPending
  };
};

/**
 * Upcoming Scheduled Services
 */
const getUpcomingServices = async (days = 14) => {
  const result = await query(
    `SELECT ss.*, amc.contractNo, c.name as customerName, c.mobile as customerMobile, c.city as customerCity
     FROM dbo.tbl_ServiceSchedules ss
     INNER JOIN dbo.tbl_AMCContracts amc ON ss.amcContractId = amc.id
     INNER JOIN dbo.tbl_Customers c ON amc.customerId = c.id
     WHERE ss.dueDate BETWEEN CAST(GETDATE() AS DATE) AND DATEADD(day, @days, CAST(GETDATE() AS DATE))
     ORDER BY ss.dueDate ASC`,
    { days }
  );

  return result.recordset;
};

/**
 * Engineer Workload Distribution
 */
const getEngineerWorkload = async () => {
  const result = await query(
    `SELECT u.id as engineerId, u.name as engineerName, ep.employeeCode,
            (SELECT COUNT(*) FROM dbo.tbl_JobAssignments ja INNER JOIN dbo.tbl_ServiceJobs sj ON ja.serviceJobId = sj.id WHERE ja.engineerId = u.id AND ja.status = 'ACTIVE' AND sj.status IN ('ASSIGNED', 'ACCEPTED', 'EN_ROUTE', 'IN_PROGRESS')) as activeJobs,
            (SELECT COUNT(*) FROM dbo.tbl_JobAssignments ja INNER JOIN dbo.tbl_ServiceJobs sj ON ja.serviceJobId = sj.id WHERE ja.engineerId = u.id AND sj.status = 'COMPLETED') as completedJobs
     FROM dbo.tbl_Users u
     INNER JOIN dbo.tbl_EngineerProfiles ep ON u.id = ep.userId
     WHERE u.role = 'ENGINEER' AND u.isActive = 1`
  );

  return result.recordset;
};

module.exports = {
  getSummaryMetrics,
  getServiceTrend,
  getRevenueMetrics,
  getUpcomingServices,
  getEngineerWorkload
};
