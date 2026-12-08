import SiteSettings from '../models/SiteSettings.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sanitizeSettings } from '../services/mappers.js';
import SiteMedia, { HOMEPAGE_INTRO_VIDEO_ID } from '../models/SiteMedia.js';

async function withHomepageVideoStatus(settings) {
  const video = await SiteMedia.findById(HOMEPAGE_INTRO_VIDEO_ID).select('updatedAt').lean();
  return {
    ...settings,
    homepageIntroVideoAvailable: Boolean(video),
    homepageIntroVideoUpdatedAt: video?.updatedAt || null,
  };
}

export const getPublicSettings = asyncHandler(async (_req, res) => {
  const settings = await withHomepageVideoStatus(sanitizeSettings(await SiteSettings.getSingleton()));
  return res.status(200).json({
    success: true,
    data: settings,
    ...settings,
  });
});

export const getAdminSettings = asyncHandler(async (_req, res) => {
  const settings = await withHomepageVideoStatus(sanitizeSettings(await SiteSettings.getSingleton()));
  return res.status(200).json({ success: true, data: settings, settings });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const settings = sanitizeSettings(await SiteSettings.updateSingleton(req.body));
  return ApiResponse.success(res, settings, 'Settings updated');
});
