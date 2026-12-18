const multer = require('multer');
const path = require('path');
const fs = require('fs');
const config = require('./env');

// Base uploads directory
const uploadBasePath = path.join(__dirname, '../../', config.UPLOAD.path);

// Ensure directories exist
const ensureDirExists = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

ensureDirExists(uploadBasePath);
ensureDirExists(path.join(uploadBasePath, 'documents'));
ensureDirExists(path.join(uploadBasePath, 'photos'));
ensureDirExists(path.join(uploadBasePath, 'signatures'));

// Multer Storage Engine
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let subFolder = 'documents';
    
    if (file.fieldname === 'signature' || req.originalUrl.includes('/signature')) {
      subFolder = 'signatures';
    } else if (file.fieldname === 'photo' || file.fieldname === 'photos' || req.originalUrl.includes('/photos')) {
      subFolder = 'photos';
    } else if (file.fieldname === 'document' || req.originalUrl.includes('/document')) {
      subFolder = 'documents';
    }

    const destDir = path.join(uploadBasePath, subFolder);
    ensureDirExists(destDir);
    cb(null, destDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    const basename = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9]/g, '_');
    cb(null, `${basename}-${uniqueSuffix}${ext}`);
  }
});

// File Filter for MIME Types
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'application/pdf'
  ];

  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
  
  if (allowedMimeTypes.includes(file.mimetype) && config.UPLOAD.allowedTypes.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type (${file.mimetype}). Allowed types: PDF, JPG, JPEG, PNG`), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: config.UPLOAD.maxSizeBytes
  },
  fileFilter: fileFilter
});

module.exports = {
  upload,
  uploadBasePath
};
