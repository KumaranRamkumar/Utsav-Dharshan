const multer = require('multer');
const path = require('path');
const crypto = require('crypto');

const storage = process.env.BLOB_READ_WRITE_TOKEN
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: path.join(__dirname, '..', '..', 'uploads'),
      filename: (req, file, cb) => {
        const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }[file.mimetype];
        cb(null, crypto.randomBytes(12).toString('hex') + ext);
      },
    });

module.exports = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB keeps pages light for low-data users
  fileFilter: (req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) return cb(null, true);
    cb(new Error('Poster must be a JPG, PNG or WebP image.'));
  },
});
