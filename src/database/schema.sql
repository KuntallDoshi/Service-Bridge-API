-- ============================================================================
-- AMC & Service Management System - MSSQL Database Schema Script
-- Version: 1.1 (Decoupled Table Creation for Maximum Reliability)
-- Database Target: Microsoft SQL Server 2016+ / Azure SQL
-- ============================================================================

-- 1. Users Table
IF OBJECT_ID(N'dbo.tbl_Users', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_Users (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        organizationId BIGINT NULL,
        name NVARCHAR(150) NOT NULL,
        mobile NVARCHAR(20) NOT NULL,
        email NVARCHAR(150) NULL,
        passwordHash NVARCHAR(255) NOT NULL,
        role NVARCHAR(50) NOT NULL DEFAULT 'CUSTOMER',
        isActive BIT NOT NULL DEFAULT 1,
        lastLoginAt DATETIME2 NULL,
        createdAt DATETIME2 NOT NULL DEFAULT GETDATE(),
        updatedAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO

-- 2. Engineer Profiles Table
IF OBJECT_ID(N'dbo.tbl_EngineerProfiles', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_EngineerProfiles (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        userId BIGINT NOT NULL UNIQUE,
        employeeCode NVARCHAR(50) NOT NULL UNIQUE,
        address NVARCHAR(500) NULL,
        skillTags NVARCHAR(MAX) NULL,
        serviceArea NVARCHAR(200) NULL,
        currentStatus NVARCHAR(50) NOT NULL DEFAULT 'AVAILABLE',
        profilePhoto NVARCHAR(500) NULL,
        createdAt DATETIME2 NOT NULL DEFAULT GETDATE(),
        updatedAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO

-- 3. Customers Table
IF OBJECT_ID(N'dbo.tbl_Customers', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_Customers (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        organizationId BIGINT NULL,
        name NVARCHAR(150) NOT NULL,
        mobile NVARCHAR(20) NOT NULL,
        email NVARCHAR(150) NULL,
        addressLine1 NVARCHAR(255) NULL,
        addressLine2 NVARCHAR(255) NULL,
        city NVARCHAR(100) NULL,
        state NVARCHAR(100) NULL,
        pincode NVARCHAR(20) NULL,
        latitude DECIMAL(10,8) NULL,
        longitude DECIMAL(11,8) NULL,
        notes NVARCHAR(MAX) NULL,
        createdByUserId BIGINT NULL,
        isActive BIT NOT NULL DEFAULT 1,
        createdAt DATETIME2 NOT NULL DEFAULT GETDATE(),
        updatedAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO

IF COL_LENGTH('dbo.tbl_Customers', 'createdByUserId') IS NULL
BEGIN
    ALTER TABLE dbo.tbl_Customers ADD createdByUserId BIGINT NULL;
END
GO

-- 4. Customer Assets Table
IF OBJECT_ID(N'dbo.tbl_CustomerAssets', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_CustomerAssets (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        customerId BIGINT NOT NULL,
        category NVARCHAR(50) NOT NULL DEFAULT 'AC',
        type NVARCHAR(50) NULL,
        brand NVARCHAR(100) NULL,
        capacity NVARCHAR(50) NULL,
        modelNo NVARCHAR(100) NULL,
        serialNo NVARCHAR(100) NULL,
        installationDate DATE NULL,
        warrantyInfo NVARCHAR(255) NULL,
        notes NVARCHAR(MAX) NULL,
        isDeleted BIT NOT NULL DEFAULT 0,
        createdAt DATETIME2 NOT NULL DEFAULT GETDATE(),
        updatedAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO

-- 5. AMC Plans Table (Master Pricing)
IF OBJECT_ID(N'dbo.tbl_AMCPlans', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_AMCPlans (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        name NVARCHAR(150) NOT NULL,
        assetCategory NVARCHAR(50) NOT NULL DEFAULT 'AC',
        durationMonths INT NOT NULL DEFAULT 12,
        serviceCount INT NOT NULL DEFAULT 4,
        basePrice DECIMAL(18,2) NOT NULL DEFAULT 0.00,
        inclusions NVARCHAR(MAX) NULL,
        exclusions NVARCHAR(MAX) NULL,
        isActive BIT NOT NULL DEFAULT 1,
        createdAt DATETIME2 NOT NULL DEFAULT GETDATE(),
        updatedAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO

-- 6. AMC Contracts Table
IF OBJECT_ID(N'dbo.tbl_AMCContracts', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_AMCContracts (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        customerId BIGINT NOT NULL,
        planId BIGINT NULL,
        contractNo NVARCHAR(100) NOT NULL UNIQUE,
        startDate DATE NOT NULL,
        endDate DATE NOT NULL,
        serviceCount INT NOT NULL DEFAULT 1,
        completedServiceCount INT NOT NULL DEFAULT 0,
        amount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
        paymentStatus NVARCHAR(50) NOT NULL DEFAULT 'PENDING',
        contractStatus NVARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
        notes NVARCHAR(MAX) NULL,
        documentUrl NVARCHAR(500) NULL,
        previousAmcId BIGINT NULL,
        createdByUserId BIGINT NULL,
        createdAt DATETIME2 NOT NULL DEFAULT GETDATE(),
        updatedAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO

IF COL_LENGTH('dbo.tbl_AMCContracts', 'createdByUserId') IS NULL
BEGIN
    ALTER TABLE dbo.tbl_AMCContracts ADD createdByUserId BIGINT NULL;
END
GO

-- 7. AMC Contract Assets Junction Table
IF OBJECT_ID(N'dbo.tbl_AMCContractAssets', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_AMCContractAssets (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        amcContractId BIGINT NOT NULL,
        customerAssetId BIGINT NOT NULL,
        priceOverride DECIMAL(18,2) NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
        createdAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO

-- 8. Service Schedules Table
IF OBJECT_ID(N'dbo.tbl_ServiceSchedules', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_ServiceSchedules (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        amcContractId BIGINT NOT NULL,
        customerAssetId BIGINT NULL,
        sequenceNo INT NOT NULL DEFAULT 1,
        dueDate DATE NOT NULL,
        windowStart DATE NULL,
        windowEnd DATE NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'PLANNED',
        generatedBy NVARCHAR(50) NOT NULL DEFAULT 'AUTO',
        createdAt DATETIME2 NOT NULL DEFAULT GETDATE(),
        updatedAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO

-- 9. Service Jobs / Requests Table
IF OBJECT_ID(N'dbo.tbl_ServiceJobs', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_ServiceJobs (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        jobNo NVARCHAR(100) NOT NULL UNIQUE,
        customerId BIGINT NOT NULL,
        assetId BIGINT NULL,
        amcContractId BIGINT NULL,
        scheduleId BIGINT NULL,
        type NVARCHAR(50) NOT NULL DEFAULT 'AMC_SERVICE',
        priority NVARCHAR(50) NOT NULL DEFAULT 'NORMAL',
        complaint NVARCHAR(MAX) NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'CREATED',
        preferredDate DATE NULL,
        startedAt DATETIME2 NULL,
        completedAt DATETIME2 NULL,
        source NVARCHAR(50) NOT NULL DEFAULT 'ADMIN',
        coverageType NVARCHAR(20) NOT NULL DEFAULT 'NON_AMC',
        serviceCharge DECIMAL(18,2) NOT NULL DEFAULT 0.00,
        discountAmount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
        payableAmount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
        paidAmount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
        paymentStatus NVARCHAR(30) NOT NULL DEFAULT 'PENDING',
        paymentMethod NVARCHAR(50) NULL,
        billingNotes NVARCHAR(MAX) NULL,
        createdAt DATETIME2 NOT NULL DEFAULT GETDATE(),
        updatedAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO

IF COL_LENGTH('dbo.tbl_ServiceJobs', 'coverageType') IS NULL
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

-- 10. Job Assignments Table
IF OBJECT_ID(N'dbo.tbl_JobAssignments', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_JobAssignments (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        serviceJobId BIGINT NOT NULL,
        engineerId BIGINT NOT NULL,
        assignedBy BIGINT NOT NULL,
        assignedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
        acceptedAt DATETIME2 NULL,
        reassignedAt DATETIME2 NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'ACTIVE'
    );
END
GO

-- 11. Checklist Templates Table
IF OBJECT_ID(N'dbo.tbl_ChecklistTemplates', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_ChecklistTemplates (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        title NVARCHAR(200) NOT NULL,
        jobType NVARCHAR(50) NOT NULL,
        assetCategory NVARCHAR(50) NOT NULL,
        items NVARCHAR(MAX) NOT NULL,
        isActive BIT NOT NULL DEFAULT 1,
        createdAt DATETIME2 NOT NULL DEFAULT GETDATE(),
        updatedAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO

-- 12. Service Checklists Table
IF OBJECT_ID(N'dbo.tbl_ServiceChecklists', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_ServiceChecklists (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        jobId BIGINT NOT NULL UNIQUE,
        checklistTemplateId BIGINT NULL,
        answers NVARCHAR(MAX) NOT NULL,
        completedAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO

-- 13. Job Remarks Table
IF OBJECT_ID(N'dbo.tbl_JobRemarks', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_JobRemarks (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        jobId BIGINT NOT NULL,
        authorId BIGINT NOT NULL,
        problem NVARCHAR(MAX) NULL,
        diagnosis NVARCHAR(MAX) NULL,
        actionTaken NVARCHAR(MAX) NULL,
        remark NVARCHAR(MAX) NULL,
        createdAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO

-- 14. Parts Master Table
IF OBJECT_ID(N'dbo.tbl_PartsMaster', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_PartsMaster (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        sku NVARCHAR(100) NOT NULL UNIQUE,
        name NVARCHAR(200) NOT NULL,
        unitPrice DECIMAL(18,2) NOT NULL DEFAULT 0.00,
        stockQuantity INT NOT NULL DEFAULT 0,
        reorderThreshold INT NOT NULL DEFAULT 5,
        isActive BIT NOT NULL DEFAULT 1,
        createdAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO

-- 15. Parts Used Table
IF OBJECT_ID(N'dbo.tbl_PartsUsed', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_PartsUsed (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        jobId BIGINT NOT NULL,
        partId BIGINT NULL,
        partName NVARCHAR(200) NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        unitPrice DECIMAL(18,2) NOT NULL DEFAULT 0.00,
        chargeable BIT NOT NULL DEFAULT 1,
        amount AS (quantity * unitPrice),
        createdAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO

-- 16. Job Attachments Table
IF OBJECT_ID(N'dbo.tbl_JobAttachments', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_JobAttachments (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        jobId BIGINT NOT NULL,
        type NVARCHAR(50) NOT NULL,
        storageUrl NVARCHAR(500) NOT NULL,
        uploadedBy BIGINT NOT NULL,
        createdAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO

-- 17. Customer Signatures Table
IF OBJECT_ID(N'dbo.tbl_CustomerSignatures', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_CustomerSignatures (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        jobId BIGINT NOT NULL UNIQUE,
        signerName NVARCHAR(150) NOT NULL,
        signatureUrl NVARCHAR(500) NOT NULL,
        signedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
        latitude DECIMAL(10,8) NULL,
        longitude DECIMAL(11,8) NULL
    );
END
GO

-- 18. Payments Table
IF OBJECT_ID(N'dbo.tbl_Payments', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_Payments (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        customerId BIGINT NOT NULL,
        amcContractId BIGINT NULL,
        jobId BIGINT NULL,
        invoiceNo NVARCHAR(100) NULL,
        amount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
        status NVARCHAR(50) NOT NULL DEFAULT 'PAID',
        method NVARCHAR(50) NOT NULL DEFAULT 'CASH',
        transactionRef NVARCHAR(150) NULL,
        paidAt DATETIME2 NOT NULL DEFAULT GETDATE(),
        createdAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO


-- 20. Renewal Reminders Table
IF OBJECT_ID(N'dbo.tbl_RenewalReminders', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_RenewalReminders (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        amcContractId BIGINT NOT NULL,
        reminderDate DATE NOT NULL,
        channel NVARCHAR(50) NOT NULL DEFAULT 'WHATSAPP',
        status NVARCHAR(50) NOT NULL DEFAULT 'QUEUED',
        attempts INT NOT NULL DEFAULT 0,
        sentAt DATETIME2 NULL,
        createdAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO

-- 21. Audit Logs Table
IF OBJECT_ID(N'dbo.tbl_AuditLogs', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tbl_AuditLogs (
        id BIGINT IDENTITY(1,1) PRIMARY KEY,
        actorUserId BIGINT NOT NULL,
        action NVARCHAR(100) NOT NULL,
        entityType NVARCHAR(100) NOT NULL,
        entityId BIGINT NOT NULL,
        metadata NVARCHAR(MAX) NULL,
        ipAddress NVARCHAR(50) NULL,
        createdAt DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END
GO
