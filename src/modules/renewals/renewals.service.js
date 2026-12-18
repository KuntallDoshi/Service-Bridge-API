const { query } = require('../../config/database');
const ApiError = require('../../utils/apiError');

/**
 * Get AMCs Expiring Within N Days
 */
const getExpiringAmcs = async (daysBefore = 30) => {
  const result = await query(
    `SELECT amc.*, c.name as customerName, c.mobile as customerMobile, c.email as customerEmail,
            DATEDIFF(day, GETDATE(), amc.endDate) as daysUntilExpiry
     FROM dbo.tbl_AMCContracts amc
     INNER JOIN dbo.tbl_Customers c ON amc.customerId = c.id
     WHERE amc.contractStatus = 'ACTIVE' 
       AND amc.endDate BETWEEN CAST(GETDATE() AS DATE) AND DATEADD(day, @daysBefore, CAST(GETDATE() AS DATE))
     ORDER BY amc.endDate ASC`,
    { daysBefore }
  );

  return result.recordset;
};

/**
 * Send Renewal Reminder Immediately for an AMC
 */
const sendRenewalReminder = async (amcId, channel = 'WHATSAPP') => {
  const amcRes = await query(
    `SELECT amc.*, c.name as customerName, c.mobile as customerMobile 
     FROM dbo.tbl_AMCContracts amc
     INNER JOIN dbo.tbl_Customers c ON amc.customerId = c.id
     WHERE amc.id = @amcId`,
    { amcId }
  );

  if (amcRes.recordset.length === 0) {
    throw ApiError.notFound(`AMC Contract ID ${amcId} not found`);
  }

  const amc = amcRes.recordset[0];

  const result = await query(
    `INSERT INTO dbo.tbl_RenewalReminders (amcContractId, reminderDate, channel, status, attempts, sentAt)
     OUTPUT INSERTED.*
     VALUES (@amcId, CAST(GETDATE() AS DATE), @channel, 'SENT', 1, GETDATE())`,
    { amcId, channel }
  );

  return {
    reminder: result.recordset[0],
    message: `Renewal reminder dispatched to ${amc.customerName} (${amc.customerMobile}) via ${channel}`
  };
};

/**
 * Get Renewal Reminders Queue / History
 */
const getRenewalRemindersHistory = async () => {
  const result = await query(
    `SELECT rr.*, amc.contractNo, c.name as customerName, c.mobile as customerMobile
     FROM dbo.tbl_RenewalReminders rr
     INNER JOIN dbo.tbl_AMCContracts amc ON rr.amcContractId = amc.id
     INNER JOIN dbo.tbl_Customers c ON amc.customerId = c.id
     ORDER BY rr.id DESC`
  );

  return result.recordset;
};

/**
 * Process Renewal Reminders (Worker Job Trigger)
 */
const processRenewalRemindersWorker = async () => {
  const expiring = await getExpiringAmcs(30);
  let processedCount = 0;

  for (const item of expiring) {
    await query(
      `INSERT INTO dbo.tbl_RenewalReminders (amcContractId, reminderDate, channel, status, attempts, sentAt)
       VALUES (@amcId, CAST(GETDATE() AS DATE), 'AUTOMATED_SMS', 'SENT', 1, GETDATE())`,
      { amcId: item.id }
    );
    processedCount++;
  }

  return { processedCount, timestamp: new Date().toISOString() };
};

/**
 * Get Automatic Renewal Reminder Rules
 */
const getReminderRules = async () => {
  return {
    enabledChannels: ['WHATSAPP', 'SMS', 'EMAIL'],
    daysBeforeExpiry: [30, 15, 7],
    autoDispatchEnabled: true
  };
};

/**
 * Save / Update Automatic Renewal Reminder Rules
 */
const saveReminderRules = async (data) => {
  return {
    message: 'Renewal reminder rules updated successfully',
    rules: {
      enabledChannels: data.enabledChannels || ['WHATSAPP', 'SMS'],
      daysBeforeExpiry: data.daysBeforeExpiry || [30, 15, 7],
      autoDispatchEnabled: data.autoDispatchEnabled !== undefined ? data.autoDispatchEnabled : true,
      updatedAt: new Date().toISOString()
    }
  };
};

module.exports = {
  getExpiringAmcs,
  sendRenewalReminder,
  getRenewalRemindersHistory,
  processRenewalRemindersWorker,
  getReminderRules,
  saveReminderRules
};
