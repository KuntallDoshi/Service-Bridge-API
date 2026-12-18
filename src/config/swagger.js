const swaggerUi = require('swagger-ui-express');
const config = require('./env');

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'AMC & Service Management System API Documentation',
    version: '1.0.0',
    description: `
## Node.js + MSSQL Backend API Specification
Comprehensive REST API supporting Admin Panel, Engineer Mobile App, and prepared for Future Customer Login.

### Key Features:
- **Authentication**: JWT Bearer Token with 12-hour expiration & role guards (\`ADMIN\`, \`ENGINEER\`, \`CUSTOMER\`).
- **Transactional AMC Registration**: Single MSSQL transaction for Customer, Assets, AMC Contract, Payments & Schedules.
- **Multer Uploads**: Multer handling for documents, before/after photos, and customer digital signatures.
- **Job Completion Engine**: Enforces checklist completion, photo uploads, and digital customer signature before completing jobs.
- **Assignment Audit Trail**: Reassignments preserve full historical assignment logs in \`tbl_JobAssignments\`.
    `,
    contact: {
      name: 'Avantika Infotech Development Team',
      email: 'support@avantikainfotech.com'
    }
  },
  servers: [
    {
      url: `http://localhost:${config.PORT}`,
      description: 'Local Development Server'
    }
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT access token'
      }
    },
    schemas: {
      ApiResponseSuccess: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Operation completed successfully' },
          data: { type: 'object' },
          meta: { type: 'object' }
        }
      },
      ApiResponseError: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          code: { type: 'string', example: 'VALIDATION_ERROR' },
          message: { type: 'string', example: 'Validation failed' },
          errors: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                field: { type: 'string', example: 'mobile' },
                message: { type: 'string', example: 'Mobile number required' }
              }
            }
          }
        }
      }
    }
  },
  security: [
    {
      BearerAuth: []
    }
  ],
  tags: [
    { name: 'Auth', description: 'Authentication & Session Management APIs' },
    { name: 'Customer Management', description: 'Admin Customer CRUD & History APIs' },
    { name: 'Assets & AMC Plans', description: 'Equipment Assets & Pricing Plan Masters' },
    { name: 'AMC Contracts', description: 'Transactional AMC Registration, Document Uploads & Renewals' },
    { name: 'Service Schedules', description: 'AMC Service Schedule Calendar & Auto-Generator' },
    { name: 'Service Jobs (Admin)', description: 'Admin Job Operations, Assignments & Reports' },
    { name: 'Engineer Management', description: 'Admin Engineer Profiles & Workload Analytics' },
    { name: 'Engineer Mobile App', description: 'Field Service Workflow, Checklist, Photos & Completion' },
    { name: 'Checklist Templates', description: 'Inspection & Preventive Maintenance Checklist Masters' },
    { name: 'Parts & Inventory', description: 'Spare Parts Catalog & Stock Ledger Adjustments' },
    { name: 'Dashboard Analytics', description: 'Admin Summary Metrics & Revenue Analytics' },
    { name: 'Payments & Billing', description: 'Payment Logs, Summaries & Webhooks' },
    { name: 'Renewal Reminders', description: 'Expiring AMC Alerts & Reminder Dispatches' },
    { name: 'Notifications', description: 'Push Notifications & Mobile Device Token Registration' },
    { name: 'Reports', description: 'Analytical Reports & Async Export Generator' },
    { name: 'Settings', description: 'App Configuration, Service Types & Company Branding' },
    { name: 'File Uploads', description: 'Generic Signed/Multipart Uploads & Attachment Management' }
  ],
  paths: {
    '/api/v1/health': {
      get: {
        tags: ['System'],
        summary: 'System Health Check',
        responses: { 200: { description: 'API Server is healthy' } }
      }
    },
    '/api/v1/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'User / Admin / Engineer Login',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['username', 'password'],
                properties: {
                  username: { type: 'string', example: 'admin@amcservice.com' },
                  password: { type: 'string', example: 'Admin@123' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Login successful' },
          401: { description: 'Invalid credentials' }
        }
      }
    },
    '/api/v1/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Issue a new access token from valid refresh token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refreshToken'],
                properties: {
                  refreshToken: { type: 'string', example: 'jwt_refresh_token_here' }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Access token refreshed' } }
      }
    },
    '/api/v1/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Invalidate refresh token / logout user session',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Logged out successfully' } }
      }
    },
    '/api/v1/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Return logged-in user profile, role and permissions',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Logged-in user profile details' } }
      }
    },
    '/api/v1/auth/change-password': {
      post: {
        tags: ['Auth'],
        summary: 'Change own password after verifying old password',
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['oldPassword', 'newPassword'],
                properties: {
                  oldPassword: { type: 'string', example: 'Admin@123' },
                  newPassword: { type: 'string', example: 'NewSecret@123' }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Password changed successfully' } }
      }
    },
    '/api/v1/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Generate OTP or reset token flow',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['username'],
                properties: {
                  username: { type: 'string', example: 'admin@amcservice.com' }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Password reset OTP / token sent' } }
      }
    },
    '/api/v1/auth/reset-password': {
      post: {
        tags: ['Auth'],
        summary: 'Reset password using verified OTP / reset token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['resetToken', 'newPassword'],
                properties: {
                  resetToken: { type: 'string', example: 'jwt_reset_token_here' },
                  newPassword: { type: 'string', example: 'NewPassword@123' }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Password reset successfully' } }
      }
    },

    /* ================= CUSTOMER MANAGEMENT ================= */
    '/api/v1/admin/customers': {
      post: {
        tags: ['Customer Management'],
        summary: 'Create a new Customer',
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'mobile'],
                properties: {
                  name: { type: 'string', example: 'Rahul Sharma' },
                  mobile: { type: 'string', example: '9898012345' },
                  email: { type: 'string', example: 'rahul@example.com' },
                  address: { type: 'string', example: '102 Green Park, Sector 4' },
                  city: { type: 'string', example: 'Ahmedabad' },
                  pincode: { type: 'string', example: '380015' }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Customer created successfully' } }
      },
      get: {
        tags: ['Customer Management'],
        summary: 'Get all customers with pagination & filters',
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } }
        ],
        responses: { 200: { description: 'List of customers' } }
      }
    },
    '/api/v1/admin/customers/{customerId}': {
      get: {
        tags: ['Customer Management'],
        summary: 'Get Customer Details by ID',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'customerId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Customer detail object' } }
      },
      patch: {
        tags: ['Customer Management'],
        summary: 'Update Customer Information',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'customerId', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  email: { type: 'string' },
                  address: { type: 'string' }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Customer updated successfully' } }
      }
    },
    '/api/v1/admin/customers/{customerId}/status': {
      patch: {
        tags: ['Customer Management'],
        summary: 'Toggle Customer Active / Inactive Status',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'customerId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Status updated successfully' } }
      }
    },
    '/api/v1/admin/customers/{customerId}/assets': {
      get: {
        tags: ['Customer Management'],
        summary: 'List all AC/fridge/equipment records for customer',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'customerId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'List of customer assets' } }
      },
      post: {
        tags: ['Assets & AMC Plans'],
        summary: 'Add single Asset to Customer',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'customerId', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['category', 'brand'],
                properties: {
                  category: { type: 'string', example: 'AC' },
                  type: { type: 'string', example: 'SPLIT' },
                  brand: { type: 'string', example: 'Daikin' },
                  modelNumber: { type: 'string', example: 'FTKF50TV' },
                  serialNumber: { type: 'string', example: 'SN987654321' },
                  capacity: { type: 'string', example: '1.5 TON' }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Asset added successfully' } }
      }
    },
    '/api/v1/admin/customers/{customerId}/amcs': {
      get: {
        tags: ['Customer Management'],
        summary: 'Get all AMC contracts for customer',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'customerId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'List of customer AMC contracts' } }
      }
    },
    '/api/v1/admin/customers/{customerId}/service-history': {
      get: {
        tags: ['Customer Management'],
        summary: 'Get customer service job history',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'customerId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Customer service history' } }
      }
    },
    '/api/v1/admin/customers/{customerId}/payments': {
      get: {
        tags: ['Customer Management'],
        summary: 'Get customer payment transaction history',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'customerId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Customer payment history' } }
      }
    },

    /* ================= ASSETS & AMC PLANS ================= */
    '/api/v1/admin/customers/{customerId}/assets/bulk': {
      post: {
        tags: ['Assets & AMC Plans'],
        summary: 'Add Multiple Assets to Customer in Bulk',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'customerId', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    category: { type: 'string', example: 'AC' },
                    type: { type: 'string', example: 'SPLIT' },
                    brand: { type: 'string', example: 'Daikin' }
                  }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Bulk assets created' } }
      }
    },
    '/api/v1/admin/assets': {
      get: {
        tags: ['Assets & AMC Plans'],
        summary: 'Get Global Asset Directory across all customers',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Global asset list' } }
      }
    },
    '/api/v1/admin/assets/{assetId}': {
      get: {
        tags: ['Assets & AMC Plans'],
        summary: 'Get Asset details by ID',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'assetId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Asset detail' } }
      },
      patch: {
        tags: ['Assets & AMC Plans'],
        summary: 'Update Asset details',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'assetId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Asset updated' } }
      },
      delete: {
        tags: ['Assets & AMC Plans'],
        summary: 'Soft delete / Remove Asset',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'assetId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Asset removed' } }
      }
    },
    '/api/v1/admin/amc-plans': {
      post: {
        tags: ['Assets & AMC Plans'],
        summary: 'Create AMC Plan Master Preset',
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['planName', 'durationMonths', 'numberOfServices', 'price'],
                properties: {
                  planName: { type: 'string', example: 'Gold AC Premium 1 Year' },
                  durationMonths: { type: 'integer', example: 12 },
                  numberOfServices: { type: 'integer', example: 4 },
                  price: { type: 'number', example: 4999 }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'AMC Plan created' } }
      },
      get: {
        tags: ['Assets & AMC Plans'],
        summary: 'Get all active AMC Plan Master presets',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'List of AMC Plans' } }
      }
    },
    '/api/v1/admin/amc-plans/{planId}': {
      patch: {
        tags: ['Assets & AMC Plans'],
        summary: 'Update AMC Plan details',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'planId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'AMC Plan updated' } }
      }
    },
    '/api/v1/admin/amc-plans/{planId}/status': {
      patch: {
        tags: ['Assets & AMC Plans'],
        summary: 'Activate / Deactivate AMC Plan',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'planId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Plan status updated' } }
      }
    },

    /* ================= AMC CONTRACTS ================= */
    '/api/v1/admin/amcs': {
      post: {
        tags: ['AMC Contracts'],
        summary: 'Transactional AMC Registration (Single SQL Transaction)',
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  customer: {
                    type: 'object',
                    properties: {
                      name: { type: 'string', example: 'Rahul Sharma' },
                      mobile: { type: 'string', example: '9898012345' },
                      email: { type: 'string', example: 'rahul@example.com' }
                    }
                  },
                  amc: {
                    type: 'object',
                    properties: {
                      startDate: { type: 'string', example: '2026-09-10' },
                      endDate: { type: 'string', example: '2027-09-09' },
                      numberOfServices: { type: 'integer', example: 4 },
                      amount: { type: 'number', example: 6500 },
                      paymentStatus: { type: 'string', example: 'PAID' }
                    }
                  },
                  assets: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        category: { type: 'string', example: 'AC' },
                        type: { type: 'string', example: 'SPLIT' },
                        brand: { type: 'string', example: 'Daikin' },
                        capacity: { type: 'string', example: '1.5 TON' }
                      }
                    }
                  },
                  generateSchedule: { type: 'boolean', example: true }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'AMC Contract registered transactionally' } }
      },
      get: {
        tags: ['AMC Contracts'],
        summary: 'Get all AMC Contracts with status filters',
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string', example: 'ACTIVE' } },
          { name: 'search', in: 'query', schema: { type: 'string' } }
        ],
        responses: { 200: { description: 'List of AMC Contracts' } }
      }
    },
    '/api/v1/admin/amcs/{amcId}': {
      get: {
        tags: ['AMC Contracts'],
        summary: 'Get Full AMC Contract Details (Customer, Assets, Schedules, Payments)',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'amcId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'AMC detail object' } }
      },
      patch: {
        tags: ['AMC Contracts'],
        summary: 'Edit allowed AMC Contract fields before/subject to service rules',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'amcId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'AMC contract updated' } }
      }
    },
    '/api/v1/admin/amcs/{amcId}/assets': {
      post: {
        tags: ['AMC Contracts'],
        summary: 'Attach another customer asset to an existing AMC',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'amcId', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['assetId'],
                properties: {
                  assetId: { type: 'integer', example: 5 }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Asset attached to AMC' } }
      }
    },
    '/api/v1/admin/amcs/{amcId}/assets/{assetId}': {
      delete: {
        tags: ['AMC Contracts'],
        summary: 'Detach asset when no conflicting completed service exists',
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'amcId', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'assetId', in: 'path', required: true, schema: { type: 'integer' } }
        ],
        responses: { 200: { description: 'Asset detached from AMC' } }
      }
    },
    '/api/v1/admin/amcs/{amcId}/document': {
      post: {
        tags: ['AMC Contracts'],
        summary: 'Upload signed AMC Document / Invoice (Multer Upload)',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'amcId', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  document: { type: 'string', format: 'binary' }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Document uploaded successfully' } }
      }
    },
    '/api/v1/admin/amcs/{amcId}/usage': {
      get: {
        tags: ['AMC Contracts'],
        summary: 'Included services vs completed/remaining services usage breakdown',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'amcId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'AMC usage breakdown' } }
      }
    },
    '/api/v1/admin/amcs/{amcId}/status': {
      patch: {
        tags: ['AMC Contracts'],
        summary: 'Update AMC Contract Status (ACTIVE, EXPIRED, CANCELLED)',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'amcId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Status updated' } }
      }
    },
    '/api/v1/admin/amcs/{amcId}/renew': {
      post: {
        tags: ['AMC Contracts'],
        summary: 'Renew AMC Contract for new term preserving history',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'amcId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'AMC Contract renewed' } }
      }
    },

    /* ================= SERVICE SCHEDULES ================= */
    '/api/v1/admin/amcs/{amcId}/schedules/generate': {
      post: {
        tags: ['Service Schedules'],
        summary: 'Auto-generate Service Schedules for AMC based on interval',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'amcId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 201: { description: 'Schedules generated' } }
      }
    },
    '/api/v1/admin/amcs/{amcId}/service-schedules': {
      get: {
        tags: ['Service Schedules'],
        summary: 'Get Service Schedules for a specific AMC',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'amcId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'AMC schedules list' } }
      }
    },
    '/api/v1/admin/service-schedules': {
      get: {
        tags: ['Service Schedules'],
        summary: 'Get Calendar Service Schedules list across system',
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'startDate', in: 'query', schema: { type: 'string' } },
          { name: 'endDate', in: 'query', schema: { type: 'string' } }
        ],
        responses: { 200: { description: 'Service schedules calendar list' } }
      },
      post: {
        tags: ['Service Schedules'],
        summary: 'Create Manual Service Schedule Entry',
        security: [{ BearerAuth: [] }],
        responses: { 201: { description: 'Schedule created' } }
      }
    },
    '/api/v1/admin/service-schedules/{scheduleId}': {
      patch: {
        tags: ['Service Schedules'],
        summary: 'Reschedule Service Date',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'scheduleId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Service rescheduled' } }
      }
    },
    '/api/v1/admin/service-schedules/{scheduleId}/create-job': {
      post: {
        tags: ['Service Schedules'],
        summary: 'Convert Schedule into Active Service Job',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'scheduleId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 201: { description: 'Service Job created from schedule' } }
      }
    },
    '/api/v1/admin/service-schedules/{scheduleId}/skip': {
      post: {
        tags: ['Service Schedules'],
        summary: 'Skip a schedule with reason while keeping audit history',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'scheduleId', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  reason: { type: 'string', example: 'Customer requested cancellation for this cycle' }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Schedule skipped successfully' } }
      }
    },

    /* ================= SERVICE JOBS (ADMIN) ================= */
    '/api/v1/admin/service-jobs': {
      get: {
        tags: ['Service Jobs (Admin)'],
        summary: 'Get all Service Jobs with filters (status, engineer, customer)',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Service Jobs list' } }
      },
      post: {
        tags: ['Service Jobs (Admin)'],
        summary: 'Create On-Demand / Breakdown Service Job',
        security: [{ BearerAuth: [] }],
        responses: { 201: { description: 'Service Job created' } }
      }
    },
    '/api/v1/admin/service-jobs/{jobId}': {
      get: {
        tags: ['Service Jobs (Admin)'],
        summary: 'Full job details including assignment, checklist, remarks, photos, parts, signature and timeline',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Service Job detail' } }
      },
      patch: {
        tags: ['Service Jobs (Admin)'],
        summary: 'Update allowed job details, priority, preferred date or complaint',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Job updated' } }
      }
    },
    '/api/v1/admin/service-jobs/{jobId}/status': {
      patch: {
        tags: ['Service Jobs (Admin)'],
        summary: 'Admin override/cancel/close/reopen with permission and audit reason',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Status updated' } }
      }
    },
    '/api/v1/admin/service-jobs/{jobId}/assign': {
      post: {
        tags: ['Service Jobs (Admin)'],
        summary: 'Assign engineer and optionally visit date/time window',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Engineer assigned' } }
      }
    },
    '/api/v1/admin/service-jobs/{jobId}/reassign': {
      post: {
        tags: ['Service Jobs (Admin)'],
        summary: 'Reassign to another engineer; preserve previous assignment history',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Engineer reassigned' } }
      }
    },
    '/api/v1/admin/service-jobs/{jobId}/unassign': {
      post: {
        tags: ['Service Jobs (Admin)'],
        summary: 'Remove active assignment with reason',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Assignment removed' } }
      }
    },
    '/api/v1/admin/service-jobs/{jobId}/history': {
      get: {
        tags: ['Service Jobs (Admin)'],
        summary: 'Status and assignment timeline history',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Job timeline history' } }
      }
    },
    '/api/v1/admin/service-jobs/{jobId}/service-report': {
      get: {
        tags: ['Service Jobs (Admin)'],
        summary: 'Return service completion summary report for display/export',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Service completion report' } }
      }
    },

    /* ================= ENGINEER MANAGEMENT ================= */
    '/api/v1/admin/engineers': {
      post: {
        tags: ['Engineer Management'],
        summary: 'Create engineer login/profile',
        security: [{ BearerAuth: [] }],
        responses: { 201: { description: 'Engineer registered' } }
      },
      get: {
        tags: ['Engineer Management'],
        summary: 'List engineers; filters by active status, skill, area, availability',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Engineers list' } }
      }
    },
    '/api/v1/admin/engineers/availability': {
      get: {
        tags: ['Engineer Management'],
        summary: 'Availability/workload for assignment date and optional service area',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Engineer availability list' } }
      }
    },
    '/api/v1/admin/engineers/{engineerId}': {
      get: {
        tags: ['Engineer Management'],
        summary: 'Engineer profile and performance/workload summary',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'engineerId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Engineer detail object' } }
      },
      patch: {
        tags: ['Engineer Management'],
        summary: 'Update engineer details, skills and service area',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'engineerId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Engineer updated' } }
      }
    },
    '/api/v1/admin/engineers/{engineerId}/status': {
      patch: {
        tags: ['Engineer Management'],
        summary: 'Activate/deactivate engineer login',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'engineerId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Engineer status updated' } }
      }
    },
    '/api/v1/admin/engineers/{engineerId}/reset-password': {
      post: {
        tags: ['Engineer Management'],
        summary: 'Reset engineer password or trigger secure reset',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'engineerId', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  newPassword: { type: 'string', example: 'NewPass@123' }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Password reset successfully' } }
      }
    },
    '/api/v1/admin/engineers/{engineerId}/jobs': {
      get: {
        tags: ['Engineer Management'],
        summary: 'Engineer job history and active assignments',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'engineerId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Engineer jobs list' } }
      }
    },

    /* ================= ENGINEER MOBILE APP ================= */
    '/api/v1/engineer/jobs/today': {
      get: {
        tags: ['Engineer Mobile App'],
        summary: "Today's assigned jobs, sorted by scheduled time/priority",
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: "Today's jobs list" } }
      }
    },
    '/api/v1/engineer/jobs/upcoming': {
      get: {
        tags: ['Engineer Mobile App'],
        summary: 'Upcoming assigned jobs with date filters',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Upcoming jobs list' } }
      }
    },
    '/api/v1/engineer/jobs/history': {
      get: {
        tags: ['Engineer Mobile App'],
        summary: 'Completed/cancelled previous jobs assigned to logged-in engineer',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Engineer job history' } }
      }
    },
    '/api/v1/engineer/jobs/{jobId}': {
      get: {
        tags: ['Engineer Mobile App'],
        summary: 'Job + customer + address + asset + AMC coverage + previous service summary',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Job details' } }
      }
    },
    '/api/v1/engineer/jobs/{jobId}/accept': {
      post: {
        tags: ['Engineer Mobile App'],
        summary: 'Accept assigned job if assignment workflow requires acceptance',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Job accepted' } }
      }
    },
    '/api/v1/engineer/jobs/{jobId}/start': {
      post: {
        tags: ['Engineer Mobile App'],
        summary: 'Start service; record startedAt and optional GPS coordinates',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Job started' } }
      }
    },
    '/api/v1/engineer/jobs/{jobId}/checklist': {
      get: {
        tags: ['Engineer Mobile App'],
        summary: 'Get checklist template/items for this service type',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Checklist template items' } }
      },
      put: {
        tags: ['Engineer Mobile App'],
        summary: 'Save checklist answers; allow draft until job completion',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Checklist answers saved' } }
      }
    },
    '/api/v1/engineer/jobs/{jobId}/remarks': {
      post: {
        tags: ['Engineer Mobile App'],
        summary: 'Add problem, diagnosis, action and engineer remarks',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 201: { description: 'Remarks added' } }
      }
    },
    '/api/v1/engineer/jobs/{jobId}/parts': {
      post: {
        tags: ['Engineer Mobile App'],
        summary: 'Add one or more parts used',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 201: { description: 'Part added to job' } }
      }
    },
    '/api/v1/engineer/jobs/{jobId}/parts/{partUsedId}': {
      patch: {
        tags: ['Engineer Mobile App'],
        summary: 'Correct quantity/details before completion',
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'partUsedId', in: 'path', required: true, schema: { type: 'integer' } }
        ],
        responses: { 200: { description: 'Part details updated' } }
      },
      delete: {
        tags: ['Engineer Mobile App'],
        summary: 'Remove a part entry before completion',
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'partUsedId', in: 'path', required: true, schema: { type: 'integer' } }
        ],
        responses: { 200: { description: 'Part entry removed' } }
      }
    },
    '/api/v1/engineer/jobs/{jobId}/photos': {
      post: {
        tags: ['Engineer Mobile App'],
        summary: 'Upload before/after photos with type and optional caption',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 201: { description: 'Photo uploaded' } }
      }
    },
    '/api/v1/engineer/jobs/{jobId}/signature': {
      post: {
        tags: ['Engineer Mobile App'],
        summary: 'Upload/store customer signature and signer name',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 201: { description: 'Signature uploaded' } }
      }
    },
    '/api/v1/engineer/jobs/{jobId}/complete': {
      post: {
        tags: ['Engineer Mobile App'],
        summary: 'Validate checklist/photos/signature requirements and complete job',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'jobId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Job marked COMPLETED' } }
      }
    },
    '/api/v1/engineer/customers/{customerId}/service-history': {
      get: {
        tags: ['Engineer Mobile App'],
        summary: 'Previous service history for on-site context',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'customerId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Customer service history' } }
      }
    },
    '/api/v1/engineer/assets/{assetId}/service-history': {
      get: {
        tags: ['Engineer Mobile App'],
        summary: 'Asset-specific service history, preferred over only customer-level history',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'assetId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Asset service history' } }
      }
    },

    /* ================= CHECKLIST TEMPLATES ================= */
    '/api/v1/admin/checklist-templates': {
      post: {
        tags: ['Checklist Templates'],
        summary: 'Create Checklist Template by job type & asset category',
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title', 'jobType', 'assetCategory', 'items'],
                properties: {
                  title: { type: 'string', example: 'Split AC Preventive Service Checklist' },
                  jobType: { type: 'string', example: 'AMC_SERVICE' },
                  assetCategory: { type: 'string', example: 'AC' },
                  items: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        label: { type: 'string', example: 'Clean Air Filter' },
                        type: { type: 'string', example: 'BOOLEAN' },
                        required: { type: 'boolean', example: true }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Template created' } }
      },
      get: {
        tags: ['Checklist Templates'],
        summary: 'List Checklist Templates and active versions',
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'jobType', in: 'query', schema: { type: 'string' } },
          { name: 'assetCategory', in: 'query', schema: { type: 'string' } }
        ],
        responses: { 200: { description: 'List of templates' } }
      }
    },
    '/api/v1/admin/checklist-templates/{templateId}': {
      get: {
        tags: ['Checklist Templates'],
        summary: 'Get Checklist Template details and items',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'templateId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Template detail' } }
      },
      patch: {
        tags: ['Checklist Templates'],
        summary: 'Update Checklist Template',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'templateId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Template updated' } }
      }
    },
    '/api/v1/admin/checklist-templates/{templateId}/status': {
      patch: {
        tags: ['Checklist Templates'],
        summary: 'Activate / Deactivate Checklist Template',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'templateId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Status updated' } }
      }
    },

    /* ================= DASHBOARD & ANALYTICS ================= */
    '/api/v1/admin/dashboard/summary': {
      get: {
        tags: ['Dashboard Analytics'],
        summary: 'Get Key Performance Metrics & Count Cards',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Dashboard summary metrics' } }
      }
    },
    '/api/v1/admin/dashboard/service-trend': {
      get: {
        tags: ['Dashboard Analytics'],
        summary: 'Get Service Completion Trend grouped by day/week/month',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'period', in: 'query', schema: { type: 'string', example: 'month' } }],
        responses: { 200: { description: 'Service trend metrics' } }
      }
    },
    '/api/v1/admin/dashboard/revenue': {
      get: {
        tags: ['Dashboard Analytics'],
        summary: 'Get Revenue Metrics & Outstanding Payment Totals',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Revenue metrics' } }
      }
    },
    '/api/v1/admin/dashboard/upcoming-services': {
      get: {
        tags: ['Dashboard Analytics'],
        summary: 'Get Upcoming Scheduled Services within requested date range',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'days', in: 'query', schema: { type: 'integer', default: 14 } }],
        responses: { 200: { description: 'Upcoming services list' } }
      }
    },
    '/api/v1/admin/dashboard/engineer-workload': {
      get: {
        tags: ['Dashboard Analytics'],
        summary: 'Get Engineer Workload & Active Job Distribution',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Engineer workload breakdown' } }
      }
    },

    /* ================= PAYMENTS & BILLING ================= */
    '/api/v1/admin/payments': {
      post: {
        tags: ['Payments & Billing'],
        summary: 'Record AMC/job payment with amount, method, reference and date',
        security: [{ BearerAuth: [] }],
        responses: { 201: { description: 'Payment recorded' } }
      },
      get: {
        tags: ['Payments & Billing'],
        summary: 'Payment list with customer, AMC, status and date filters',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Payments list' } }
      }
    },
    '/api/v1/admin/payments/{paymentId}': {
      get: {
        tags: ['Payments & Billing'],
        summary: 'Get Payment detail by ID',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'paymentId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Payment detail' } }
      },
      patch: {
        tags: ['Payments & Billing'],
        summary: 'Correct allowed payment metadata with audit trail',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'paymentId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Payment updated' } }
      }
    },
    '/api/v1/admin/amcs/{amcId}/payments': {
      post: {
        tags: ['Payments & Billing'],
        summary: 'Convenience endpoint to record payment against AMC',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'amcId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 201: { description: 'AMC payment recorded' } }
      }
    },
    '/api/v1/admin/payment-summary': {
      get: {
        tags: ['Payments & Billing'],
        summary: 'Paid, partial, pending, overdue and total outstanding totals',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Payment summary totals' } }
      }
    },
    '/api/v1/webhooks/payments/{provider}': {
      post: {
        tags: ['Payments & Billing'],
        summary: 'Online payment webhook; verify provider signature/idempotency',
        parameters: [{ name: 'provider', in: 'path', required: true, schema: { type: 'string', example: 'razorpay' } }],
        responses: { 200: { description: 'Webhook received successfully' } }
      }
    },

    /* ================= RENEWAL REMINDERS ================= */
    '/api/v1/admin/amcs/expiring': {
      get: {
        tags: ['Renewal Reminders'],
        summary: 'AMCs expiring within daysBefore value (e.g. 7/15/30/45)',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'daysBefore', in: 'query', schema: { type: 'integer', default: 30 } }],
        responses: { 200: { description: 'Expiring AMCs list' } }
      }
    },
    '/api/v1/admin/amcs/{amcId}/send-renewal-reminder': {
      post: {
        tags: ['Renewal Reminders'],
        summary: 'Send renewal reminder immediately by enabled channel',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'amcId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Renewal reminder sent' } }
      }
    },
    '/api/v1/admin/renewal-reminders': {
      get: {
        tags: ['Renewal Reminders'],
        summary: 'Reminder queue/history with status and date filters',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Reminder history list' } }
      }
    },
    '/api/v1/admin/renewal-reminders/rules': {
      get: {
        tags: ['Renewal Reminders'],
        summary: 'Get current reminder rules',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Current reminder rules' } }
      },
      post: {
        tags: ['Renewal Reminders'],
        summary: 'Create/update automatic reminder rules',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Reminder rules updated' } }
      }
    },
    '/api/v1/internal/jobs/process-renewal-reminders': {
      post: {
        tags: ['Renewal Reminders'],
        summary: 'Worker-only processing endpoint/task',
        responses: { 200: { description: 'Worker job processed' } }
      }
    },

    /* ================= PARTS & INVENTORY ================= */
    '/api/v1/admin/parts': {
      post: {
        tags: ['Parts & Inventory'],
        summary: 'Create part master with SKU, price and stock settings',
        security: [{ BearerAuth: [] }],
        responses: { 201: { description: 'Part created' } }
      },
      get: {
        tags: ['Parts & Inventory'],
        summary: 'Search parts for job usage',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Parts catalog list' } }
      }
    },
    '/api/v1/admin/parts/{partId}': {
      patch: {
        tags: ['Parts & Inventory'],
        summary: 'Update part details / pricing',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'partId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Part updated' } }
      }
    },
    '/api/v1/admin/inventory/adjustments': {
      post: {
        tags: ['Parts & Inventory'],
        summary: 'Stock in/out adjustment with reason',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Stock adjusted' } }
      }
    },
    '/api/v1/admin/inventory/ledger': {
      get: {
        tags: ['Parts & Inventory'],
        summary: 'Inventory transaction history',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Inventory ledger history' } }
      }
    },
    '/api/v1/admin/inventory/low-stock': {
      get: {
        tags: ['Parts & Inventory'],
        summary: 'Parts below reorder threshold',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Low stock parts list' } }
      }
    },

    /* ================= NOTIFICATIONS & DEVICES ================= */
    '/api/v1/admin/notifications/send': {
      post: {
        tags: ['Notifications'],
        summary: 'Send Notification to engineer/customer or selected group',
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title', 'message'],
                properties: {
                  recipientUserId: { type: 'integer', example: 2 },
                  role: { type: 'string', example: 'ENGINEER' },
                  title: { type: 'string', example: 'New Job Assigned' },
                  message: { type: 'string', example: 'You have been assigned job #JOB-1024' }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Notification dispatched successfully' } }
      }
    },
    '/api/v1/admin/notifications': {
      get: {
        tags: ['Notifications'],
        summary: 'Notification log with delivery status',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Notification log list' } }
      }
    },
    '/api/v1/notifications': {
      get: {
        tags: ['Notifications'],
        summary: 'Logged-in user notification inbox',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'User notification inbox' } }
      }
    },
    '/api/v1/notifications/{notificationId}/read': {
      patch: {
        tags: ['Notifications'],
        summary: 'Mark notification as read',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'notificationId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Notification marked read' } }
      }
    },
    '/api/v1/devices': {
      post: {
        tags: ['Notifications'],
        summary: 'Register/update FCM/APNs push token for mobile app',
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['token'],
                properties: {
                  token: { type: 'string', example: 'fcm_token_xyz_123456' },
                  platform: { type: 'string', example: 'ANDROID' }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Push token registered' } }
      }
    },
    '/api/v1/devices/{deviceId}': {
      delete: {
        tags: ['Notifications'],
        summary: 'Remove device token on logout/uninstall',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'deviceId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Device token removed' } }
      }
    },

    /* ================= Reports ================= */
    '/api/v1/admin/reports/amc-summary': {
      get: {
        tags: ['Reports'],
        summary: 'Active, expired, expiring, renewed and cancelled AMC counts/value',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'AMC summary report fetched successfully' } }
      }
    },
    '/api/v1/admin/reports/service-summary': {
      get: {
        tags: ['Reports'],
        summary: 'Jobs by type/status/date; SLA and completion metrics',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Service summary report fetched successfully' } }
      }
    },
    '/api/v1/admin/reports/engineer-performance': {
      get: {
        tags: ['Reports'],
        summary: 'Engineer completion count, pending load, average completion time, revisits',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Engineer performance report fetched successfully' } }
      }
    },
    '/api/v1/admin/reports/revenue': {
      get: {
        tags: ['Reports'],
        summary: 'AMC billed/paid/outstanding by period',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Revenue report fetched successfully' } }
      }
    },
    '/api/v1/admin/reports/customer-service': {
      get: {
        tags: ['Reports'],
        summary: 'Customer and asset service usage/history',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Customer service history report fetched successfully' } }
      }
    },
    '/api/v1/admin/reports/parts-usage': {
      get: {
        tags: ['Reports'],
        summary: 'Parts usage and cost summary',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Parts usage report fetched successfully' } }
      }
    },
    '/api/v1/admin/reports/export': {
      post: {
        tags: ['Reports'],
        summary: 'Generate CSV/XLSX/PDF export asynchronously when dataset is large',
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  reportType: { type: 'string', example: 'AMC_SUMMARY', enum: ['AMC_SUMMARY', 'SERVICE_SUMMARY', 'ENGINEER_PERFORMANCE', 'REVENUE', 'CUSTOMER_SERVICE', 'PARTS_USAGE'] },
                  format: { type: 'string', example: 'CSV', enum: ['CSV', 'XLSX', 'PDF'] }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Async report export job triggered successfully' } }
      }
    },
    '/api/v1/admin/reports/exports/{exportId}': {
      get: {
        tags: ['Reports'],
        summary: 'Check/export completed report file',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'exportId', in: 'path', required: true, schema: { type: 'string', example: 'EXP-1726135000000' } }],
        responses: { 200: { description: 'Report export status fetched successfully' } }
      }
    },

    /* ================= Settings ================= */
    '/api/v1/admin/settings': {
      get: {
        tags: ['Settings'],
        summary: 'Return organization/app settings',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Organization app settings fetched successfully' } }
      },
      patch: {
        tags: ['Settings'],
        summary: 'Update company details, service rules, reminder defaults and notification settings',
        security: [{ BearerAuth: [] }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  companyName: { type: 'string', example: 'Avantika Infotech' },
                  supportEmail: { type: 'string', example: 'support@avantikainfotech.com' },
                  supportPhone: { type: 'string', example: '+919876543210' },
                  defaultReminderDays: { type: 'integer', example: 30 }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Organization app settings updated successfully' } }
      }
    },
    '/api/v1/admin/settings/service-types': {
      get: {
        tags: ['Settings'],
        summary: 'List configured service/job types',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Service types fetched successfully' } }
      },
      put: {
        tags: ['Settings'],
        summary: 'Manage service/job types and status',
        security: [{ BearerAuth: [] }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  serviceTypes: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string', example: 'PREVENTIVE' },
                        name: { type: 'string', example: 'Preventive Maintenance' },
                        isActive: { type: 'boolean', example: true }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Service types updated successfully' } }
      }
    },
    '/api/v1/admin/settings/branding': {
      get: {
        tags: ['Settings'],
        summary: 'Company logo/contact details used in invoices/service reports',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Company branding settings fetched successfully' } }
      },
      patch: {
        tags: ['Settings'],
        summary: 'Update branding metadata',
        security: [{ BearerAuth: [] }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  logoUrl: { type: 'string', example: '/uploads/branding/logo.png' },
                  primaryColor: { type: 'string', example: '#0052CC' },
                  invoiceFooterText: { type: 'string', example: 'Thank you for your business!' }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Company branding settings updated successfully' } }
      }
    },

    /* ================= FILE UPLOADS ================= */
    '/api/v1/uploads': {
      post: {
        tags: ['File Uploads'],
        summary: 'Generic signed/multipart upload; return storage key, URL, mime type and size',
        security: [{ BearerAuth: [] }],
        requestBody: {
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  document: { type: 'string', format: 'binary' }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'File uploaded successfully' } }
      }
    },
    '/api/v1/uploads/{attachmentId}': {
      delete: {
        tags: ['File Uploads'],
        summary: 'Delete uncommitted or permitted attachment',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'attachmentId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Attachment deleted successfully' } }
      }
    },
    '/api/v1/files/{fileId}': {
      get: {
        tags: ['File Uploads'],
        summary: 'Return signed/private download URL if private storage is used',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'fileId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'File download info' } }
      }
    }
  }
};

const setupSwagger = (app) => {
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDefinition));
  console.log('[SWAGGER] Interactive API Documentation available at: /api/docs');
};

module.exports = setupSwagger;
