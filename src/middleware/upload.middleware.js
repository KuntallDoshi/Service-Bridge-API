const { upload } = require('../config/multer');

/**
 * File upload middleware helpers
 */
const uploadMiddleware = {
  singleDocument: upload.single('document'),
  singlePhoto: upload.single('photo'),
  singleSignature: upload.single('signature'),
  multiplePhotos: upload.array('photos', 5),
  genericUpload: upload.single('file')
};

module.exports = uploadMiddleware;
