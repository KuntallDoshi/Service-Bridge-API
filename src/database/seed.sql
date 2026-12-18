-- ============================================================================
-- AMC & Service Management System - MSSQL Database Seed Data Script
-- Default Admin Password: Admin@123
-- Default Engineer Password: Admin@123
-- ============================================================================

-- 1. Insert Admin User
IF NOT EXISTS (SELECT 1 FROM dbo.tbl_Users WHERE mobile = '9999999999')
BEGIN
    INSERT INTO dbo.tbl_Users (organizationId, name, mobile, email, passwordHash, role, isActive)
    VALUES (
        1,
        'System Admin',
        '9999999999',
        'admin@amcservice.com',
        '$2b$10$j5CeH/z1OrvzK1HreuAb1O.EKuuM0bf74M0MAxKeWAMf.EikpGNMW', -- Admin@123
        'ADMIN',
        1
    );
END
GO

-- 2. Insert Engineer Users & Profiles
IF NOT EXISTS (SELECT 1 FROM dbo.tbl_Users WHERE mobile = '9876543210')
BEGIN
    INSERT INTO dbo.tbl_Users (organizationId, name, mobile, email, passwordHash, role, isActive)
    VALUES (
        1,
        'Ramesh Kumar',
        '9876543210',
        'ramesh.engineer@amcservice.com',
        '$2b$10$j5CeH/z1OrvzK1HreuAb1O.EKuuM0bf74M0MAxKeWAMf.EikpGNMW', -- Admin@123
        'ENGINEER',
        1
    );

    DECLARE @Eng1Id BIGINT = SCOPE_IDENTITY();

    INSERT INTO dbo.tbl_EngineerProfiles (userId, employeeCode, address, skillTags, serviceArea, currentStatus)
    VALUES (
        @Eng1Id,
        'ENG-001',
        'Sector 15, Gandhinagar',
        '["AC_SPLIT", "AC_WINDOW", "REFRIGERATOR"]',
        'Ahmedabad North',
        'AVAILABLE'
    );
END
GO

IF NOT EXISTS (SELECT 1 FROM dbo.tbl_Users WHERE mobile = '9876543211')
BEGIN
    INSERT INTO dbo.tbl_Users (organizationId, name, mobile, email, passwordHash, role, isActive)
    VALUES (
        1,
        'Suresh Patel',
        '9876543211',
        'suresh.engineer@amcservice.com',
        '$2b$10$j5CeH/z1OrvzK1HreuAb1O.EKuuM0bf74M0MAxKeWAMf.EikpGNMW', -- Admin@123
        'ENGINEER',
        1
    );

    DECLARE @Eng2Id BIGINT = SCOPE_IDENTITY();

    INSERT INTO dbo.tbl_EngineerProfiles (userId, employeeCode, address, skillTags, serviceArea, currentStatus)
    VALUES (
        @Eng2Id,
        'ENG-002',
        'Satellite, Ahmedabad',
        '["AC_SPLIT", "AC_PACKAGE"]',
        'Ahmedabad South',
        'AVAILABLE'
    );
END
GO

-- 3. Insert Sample Customer
IF NOT EXISTS (SELECT 1 FROM dbo.tbl_Customers WHERE mobile = '9898012345')
BEGIN
    INSERT INTO dbo.tbl_Customers (organizationId, name, mobile, email, addressLine1, addressLine2, city, state, pincode, latitude, longitude, notes)
    VALUES (
        1,
        'Rahul Sharma',
        '9898012345',
        'rahul.sharma@example.com',
        'Flat 402, Green Acres',
        'Bodakdev',
        'Ahmedabad',
        'Gujarat',
        '380054',
        23.039567,
        72.506543,
        'Residential customer with 2 ACs'
    );

    DECLARE @CustId BIGINT = SCOPE_IDENTITY();

    -- Insert Sample Customer Assets
    INSERT INTO dbo.tbl_CustomerAssets (customerId, category, type, brand, capacity, modelNo, serialNo, installationDate)
    VALUES 
    (@CustId, 'AC', 'SPLIT', 'Daikin', '1.5 TON', 'FTKF50TV', 'SN-DAIKIN-9001', '2024-03-15'),
    (@CustId, 'AC', 'WINDOW', 'Voltas', '1.0 TON', '123V-CZ', 'SN-VOLTAS-8821', '2023-06-10');
END
GO

-- 4. Insert Sample AMC Plan
IF NOT EXISTS (SELECT 1 FROM dbo.tbl_AMCPlans WHERE name = 'Annual Comprehensive AC Maintenance')
BEGIN
    INSERT INTO dbo.tbl_AMCPlans (name, assetCategory, durationMonths, serviceCount, basePrice, inclusions, exclusions, isActive)
    VALUES (
        'Annual Comprehensive AC Maintenance',
        'AC',
        12,
        4,
        6500.00,
        '["4 Routine Wet/Dry Services", "Gas Top-up up to 200g", "Electrical Component Repair"]',
        '["Compressor Replacement", "Physical Damage", "Coil Change"]',
        1
    );
END
GO

-- 5. Insert Sample Checklist Template
IF NOT EXISTS (SELECT 1 FROM dbo.tbl_ChecklistTemplates WHERE title = 'Standard AC Preventive Maintenance Checklist')
BEGIN
    INSERT INTO dbo.tbl_ChecklistTemplates (title, jobType, assetCategory, items, isActive)
    VALUES (
        'Standard AC Preventive Maintenance Checklist',
        'AMC_SERVICE',
        'AC',
        '[
            {"id": 1, "label": "Inspect Air Filter & Clean", "type": "BOOLEAN", "required": true},
            {"id": 2, "label": "Check Cooling Coil & Condenser Cleanliness", "type": "BOOLEAN", "required": true},
            {"id": 3, "label": "Measure Operating Voltage & Current (Amps)", "type": "NUMBER", "required": true, "unit": "Amps"},
            {"id": 4, "label": "Check Refrigerant Gas Pressure (PSI)", "type": "NUMBER", "required": true, "unit": "PSI"},
            {"id": 5, "label": "Inspect Drain Pipe & Clean Blockage", "type": "BOOLEAN", "required": true},
            {"id": 6, "label": "General Vibration & Noise Check", "type": "BOOLEAN", "required": false}
        ]',
        1
    );
END
GO