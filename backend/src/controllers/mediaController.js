import path from 'path';
import SiteMedia, { HOMEPAGE_INTRO_VIDEO_ID } from '../models/SiteMedia.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

function hasValidVideoSignature(file) {
  if (file.mimetype === 'video/mp4' || file.mimetype === 'application/mp4') {
    return file.buffer.length >= 12 && file.buffer.toString('ascii', 4, 8) === 'ftyp';
  }
  if (file.mimetype === 'video/webm') {
    return file.buffer.length >= 4 && file.buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  }
  return false;
}

export const uploadHomepageIntroVideo = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('Choose an MP4 or WebM video to upload');
  if (!hasValidVideoSignature(req.file)) {
    throw ApiError.badRequest('The selected file does not appear to be a valid MP4 or WebM video');
  }

  const extension = path.extname(req.file.originalname).toLowerCase();
  const fileName = path.basename(req.file.originalname)
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 160) || `homepage-intro${extension}`;
  const media = await SiteMedia.findOneAndUpdate(
    { _id: HOMEPAGE_INTRO_VIDEO_ID },
    {
      data: req.file.buffer,
      contentType: req.file.mimetype === 'application/mp4' ? 'video/mp4' : req.file.mimetype,
      fileName,
      updatedAt: new Date(),
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  ).select('-data');

  return ApiResponse.success(res, {
    available: true,
    fileName: media.fileName,
    updatedAt: media.updatedAt,
  }, 'Homepage video uploaded');
});

export const deleteHomepageIntroVideo = asyncHandler(async (_req, res) => {
  await SiteMedia.deleteOne({ _id: HOMEPAGE_INTRO_VIDEO_ID });
  return ApiResponse.success(res, { available: false }, 'Homepage video removed');
});

export const getHomepageIntroVideo = asyncHandler(async (req, res) => {
  const media = await SiteMedia.findById(HOMEPAGE_INTRO_VIDEO_ID).select('+data').lean();
  if (!media) throw ApiError.notFound('Homepage video is not available');

  const video = Buffer.from(media.data);
  const size = video.length;
  const headers = {
    'Content-Type': media.contentType,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=60, must-revalidate',
    'X-Content-Type-Options': 'nosniff',
  };
  const range = req.get('range');

  if (!range) {
    res.set({ ...headers, 'Content-Length': String(size) });
    return req.method === 'HEAD' ? res.end() : res.status(200).end(video);
  }

  const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!match || (!match[1] && !match[2])) {
    return res.status(416).set({ ...headers, 'Content-Range': `bytes */${size}` }).end();
  }

  const start = match[1] ? Number(match[1]) : Math.max(size - Number(match[2]), 0);
  const end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || end < start) {
    return res.status(416).set({ ...headers, 'Content-Range': `bytes */${size}` }).end();
  }

  const chunk = video.subarray(start, end + 1);
  res.set({
    ...headers,
    'Content-Length': String(chunk.length),
    'Content-Range': `bytes ${start}-${end}/${size}`,
  });
  return req.method === 'HEAD' ? res.status(206).end() : res.status(206).end(chunk);
});
