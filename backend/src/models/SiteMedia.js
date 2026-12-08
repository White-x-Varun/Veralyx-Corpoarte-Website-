import mongoose from 'mongoose';

export const HOMEPAGE_INTRO_VIDEO_ID = 'homepage-intro-video';

const siteMediaSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    data: { type: Buffer, required: true, select: false },
    contentType: { type: String, required: true },
    fileName: { type: String, required: true, maxlength: 160 },
    updatedAt: { type: Date, default: Date.now },
  },
  { versionKey: false, collection: 'site_media' },
);

const SiteMedia = mongoose.models.SiteMedia || mongoose.model('SiteMedia', siteMediaSchema);

export default SiteMedia;
