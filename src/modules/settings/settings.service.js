const { query } = require('../../config/database');

// Default App & Company Settings State
let globalSettings = {
  companyName: 'Avantika Infotech Service System',
  supportEmail: 'support@avantikainfotech.com',
  supportPhone: '+91 9876543210',
  address: 'Ahmedabad, Gujarat, India',
  currency: 'INR',
  taxRate: 18.0,
  reminderDefaultsDays: [30, 15, 7],
  autoGenerateSchedules: true
};

let configuredServiceTypes = [
  { id: 'AMC_SERVICE', label: 'Routine AMC Service', isActive: true },
  { id: 'COMPLAINT', label: 'Breakdown Complaint', isActive: true },
  { id: 'REPAIR', label: 'Part Repair / Replacement', isActive: true },
  { id: 'INSTALLATION', label: 'New Asset Installation', isActive: true },
  { id: 'INSPECTION', label: 'Pre-AMC Site Inspection', isActive: true },
  { id: 'OTHER', label: 'Other On-site Visit', isActive: true }
];

let brandingMetadata = {
  logoUrl: '/uploads/documents/company-logo.png',
  headerColor: '#1A365D',
  invoiceFooterText: 'Thank you for choosing Avantika Infotech for your appliance maintenance!',
  gstin: '24AAAAA0000A1Z5'
};

const getAppSettings = async () => {
  return globalSettings;
};

const updateAppSettings = async (newSettings) => {
  globalSettings = { ...globalSettings, ...newSettings };
  return globalSettings;
};

const getServiceTypes = async () => {
  return configuredServiceTypes;
};

const updateServiceTypes = async (typesArray) => {
  configuredServiceTypes = typesArray;
  return configuredServiceTypes;
};

const getBrandingSettings = async () => {
  return brandingMetadata;
};

const updateBrandingSettings = async (newBranding) => {
  brandingMetadata = { ...brandingMetadata, ...newBranding };
  return brandingMetadata;
};

module.exports = {
  getAppSettings,
  updateAppSettings,
  getServiceTypes,
  updateServiceTypes,
  getBrandingSettings,
  updateBrandingSettings
};
