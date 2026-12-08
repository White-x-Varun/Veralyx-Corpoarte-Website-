import multer from 'multer';
import path from 'path';
import ApiError from '../utils/ApiError.js';

export const MAX_HOMEPAGE_VIDEO_BYTES = 14 * 1024 * 1024;

const allowedVideoTypes = new Map([
  ['.mp4', ['video/mp4', 'application/mp4']],
  ['.webm', ['video/webm']],
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_HOMEPAGE_VIDEO_BYTES, files: 1 },
  fileFilter(_req, file, cb) {
    const extension = path.extname(file.originalname || '').toLowerCase();
    const acceptedMimeTypes = allowedVideoTypes.get(extension);
    if (!acceptedMimeTypes || !acceptedMimeTypes.includes(file.mimetype)) {
      return cb(ApiError.badRequest('Homepage video must be an MP4 or WebM file'));
    }
    return cb(null, true);
  },
});

export const homepageVideoUpload = upload.single('video');

export function handleHomepageVideoMulterError(err, _req, _res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(ApiError.badRequest('Homepage video must be 14 MB or smaller'));
    }
    return next(ApiError.badRequest(err.message));
  }
  return next(err);
}
