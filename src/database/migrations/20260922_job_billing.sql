-- Adds AMC/non-AMC billing details to service jobs.
-- Safe to run more than once on an existing ServiceBridge database.

IF OBJECT_ID(N'dbo.tbl_ServiceJobs', N'U') IS NOT NULL
   AND COL_LENGTH('dbo.tbl_ServiceJobs', 'coverageType') IS NULL
BEGIN
    ALTER TABLE dbo.tbl_ServiceJobs ADD
        coverageType NVARCHAR(20) NOT NULL CONSTRAINT DF_ServiceJobs_coverageType DEFAULT 'NON_AMC',
        serviceCharge DECIMAL(18,2) NOT NULL CONSTRAINT DF_ServiceJobs_serviceCharge DEFAULT 0.00,
        discountAmount DECIMAL(18,2) NOT NULL CONSTRAINT DF_ServiceJobs_discountAmount DEFAULT 0.00,
        payableAmount DECIMAL(18,2) NOT NULL CONSTRAINT DF_ServiceJobs_payableAmount DEFAULT 0.00,
        paidAmount DECIMAL(18,2) NOT NULL CONSTRAINT DF_ServiceJobs_paidAmount DEFAULT 0.00,
        paymentStatus NVARCHAR(30) NOT NULL CONSTRAINT DF_ServiceJobs_paymentStatus DEFAULT 'PENDING',
        paymentMethod NVARCHAR(50) NULL,
        billingNotes NVARCHAR(MAX) NULL;
END
GO
