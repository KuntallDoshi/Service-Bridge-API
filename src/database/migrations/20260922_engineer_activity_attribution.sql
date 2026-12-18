-- Tracks customers and AMC contracts created by an engineer.
-- Safe to run more than once on an existing ServiceBridge database.

IF OBJECT_ID(N'dbo.tbl_Customers', N'U') IS NOT NULL
   AND COL_LENGTH('dbo.tbl_Customers', 'createdByUserId') IS NULL
BEGIN
    ALTER TABLE dbo.tbl_Customers ADD createdByUserId BIGINT NULL;
END
GO

IF OBJECT_ID(N'dbo.tbl_AMCContracts', N'U') IS NOT NULL
   AND COL_LENGTH('dbo.tbl_AMCContracts', 'createdByUserId') IS NULL
BEGIN
    ALTER TABLE dbo.tbl_AMCContracts ADD createdByUserId BIGINT NULL;
END
GO

IF OBJECT_ID(N'dbo.tbl_Customers', N'U') IS NOT NULL
AND COL_LENGTH('dbo.tbl_Customers', 'createdByUserId') IS NOT NULL
AND NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = 'IX_tbl_Customers_createdByUserId'
      AND object_id = OBJECT_ID('dbo.tbl_Customers')
)
BEGIN
    CREATE INDEX IX_tbl_Customers_createdByUserId
        ON dbo.tbl_Customers(createdByUserId);
END
GO

IF OBJECT_ID(N'dbo.tbl_AMCContracts', N'U') IS NOT NULL
AND COL_LENGTH('dbo.tbl_AMCContracts', 'createdByUserId') IS NOT NULL
AND NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = 'IX_tbl_AMCContracts_createdByUserId'
      AND object_id = OBJECT_ID('dbo.tbl_AMCContracts')
)
BEGIN
    CREATE INDEX IX_tbl_AMCContracts_createdByUserId
        ON dbo.tbl_AMCContracts(createdByUserId);
END
GO
