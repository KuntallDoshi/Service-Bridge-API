const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const config = require('./config/env');
const errorHandler = require('./middleware/errorHandler.middleware');
const ApiError = require('./utils/apiError');
const ApiResponse = require('./utils/apiResponse');

const setupSwagger = require('./config/swagger');
const {
  privacyPolicy,
  termsAndConditions,
  accountDeletion
} = require('./pages/legal.pages');

const app = express();

// Initialize Swagger OpenAPI Documentation
setupSwagger(app);

// Security Middlewares
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(cors());

// Logging & Parsing Middlewares
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Public legal documents used by the Play Store listing and in-app links.
app.get('/legal.css', (req, res) => {
  res.set('Cache-Control', 'public, max-age=86400');
  return res.sendFile(path.join(__dirname, 'pages', 'legal.css'));
});
app.get(['/privacy-policy', '/privacy'], (req, res) => {
  res.set('Cache-Control', 'public, max-age=3600');
  return res.type('html').send(privacyPolicy());
});
app.get(['/terms-and-conditions', '/terms'], (req, res) => {
  res.set('Cache-Control', 'public, max-age=3600');
  return res.type('html').send(termsAndConditions());
});
app.get('/account-deletion', (req, res) => {
  res.set('Cache-Control', 'public, max-age=3600');
  return res.type('html').send(accountDeletion());
});

// Serve Uploaded Files Statically
app.use('/uploads', express.static(path.join(__dirname, '../', config.UPLOAD.path)));

// Health Check API
app.get(`${config.API_PREFIX}/health`, (req, res) => {
  return ApiResponse.success(res, 'AMC Service API Backend is running healthy', {
    environment: config.NODE_ENV,
    timestamp: new Date().toISOString()
  });
});

// API Welcome Route
app.get('/', (req, res) => {
  res.json({
    name: 'AMC & Service Management System API',
    version: '1.0.0',
    documentation: '/api/docs',
    privacyPolicy: '/privacy-policy',
    termsAndConditions: '/terms-and-conditions',
    accountDeletion: '/account-deletion'
  });
});

// Import Module Routers
const authRoutes = require('./modules/auth/auth.routes');
const customerRoutes = require('./modules/customers/customer.routes');
const assetRoutes = require('./modules/assets/asset.routes');
const amcRoutes = require('./modules/amc-contracts/amc.routes');
const scheduleRoutes = require('./modules/service-schedules/schedule.routes');
const jobRoutes = require('./modules/service-jobs/job.routes');
const checklistRoutes = require('./modules/checklists/checklist.routes');
const partsRoutes = require('./modules/parts/parts.routes');
const engineerRoutes = require('./modules/engineers/engineer.routes');
const engineerAppRoutes = require('./modules/engineer-app/engineer-app.routes');
const dashboardRoutes = require('./modules/dashboard/dashboard.routes');
const paymentsRoutes = require('./modules/payments/payments.routes');
const renewalsRoutes = require('./modules/renewals/renewals.routes');
const notificationsRoutes = require('./modules/notifications/notifications.routes');
const reportsRoutes = require('./modules/reports/reports.routes');
const settingsRoutes = require('./modules/settings/settings.routes');
const uploadsRoutes = require('./modules/uploads/uploads.routes');

// Register Module API Endpoints
app.use(`${config.API_PREFIX}/auth`, authRoutes);
app.use(`${config.API_PREFIX}/admin/customers`, customerRoutes);
app.use(`${config.API_PREFIX}/admin`, assetRoutes);
app.use(`${config.API_PREFIX}/admin/amcs`, amcRoutes);
app.use(`${config.API_PREFIX}/admin`, scheduleRoutes);
app.use(`${config.API_PREFIX}/admin/service-jobs`, jobRoutes);
app.use(`${config.API_PREFIX}/admin`, checklistRoutes);
app.use(`${config.API_PREFIX}/admin`, partsRoutes);
app.use(`${config.API_PREFIX}/admin/engineers`, engineerRoutes);
app.use(`${config.API_PREFIX}/engineer`, engineerAppRoutes);
app.use(`${config.API_PREFIX}/admin`, dashboardRoutes);
app.use(`${config.API_PREFIX}`, paymentsRoutes);
app.use(`${config.API_PREFIX}`, renewalsRoutes);
app.use(`${config.API_PREFIX}`, notificationsRoutes);
app.use(`${config.API_PREFIX}/admin`, reportsRoutes);
app.use(`${config.API_PREFIX}/admin`, settingsRoutes);
app.use(`${config.API_PREFIX}`, uploadsRoutes);

// 404 Route Handler
app.use((req, res, next) => {
  next(ApiError.notFound(`Cannot find endpoint ${req.originalUrl} on this server`));
});

// Global Error Handler
app.use(errorHandler);

module.exports = app;
