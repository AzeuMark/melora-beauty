import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface BannerItem {
  image: string;
  alt: string;
  eyebrow: string;
  heading: string;
  body: string;
  cta: string;
  href: string;
}

export interface ContactSettings {
  email?: string;
  phone?: string;
  location?: string;
  socials?: string[];
}

export interface SettingsDocument extends Document {
  key: 'home';
  announcement: string;
  banners: BannerItem[];
  contacts: ContactSettings;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const bannerSchema = new Schema<BannerItem>(
  {
    image: { type: String, required: true, trim: true, maxlength: 500 },
    alt: { type: String, required: true, trim: true, maxlength: 240 },
    eyebrow: { type: String, required: true, trim: true, maxlength: 100 },
    heading: { type: String, required: true, trim: true, maxlength: 140 },
    body: { type: String, required: true, trim: true, maxlength: 360 },
    cta: { type: String, required: true, trim: true, maxlength: 60 },
    href: { type: String, required: true, trim: true, maxlength: 200 },
  },
  { _id: false },
);

const contactsSchema = new Schema<ContactSettings>(
  {
    email: { type: String, trim: true, maxlength: 254 },
    phone: { type: String, trim: true, maxlength: 40 },
    location: { type: String, trim: true, maxlength: 200 },
    socials: { type: [String], default: [] },
  },
  { _id: false },
);

const settingsSchema = new Schema<SettingsDocument>(
  {
    key: { type: String, enum: ['home'], required: true, default: 'home' },
    announcement: { type: String, required: true, trim: true, maxlength: 240 },
    banners: { type: [bannerSchema], required: true },
    contacts: { type: contactsSchema, default: () => ({}) },
    version: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false },
);

settingsSchema.index({ key: 1 }, { unique: true });

export const SettingsModel: Model<SettingsDocument> =
  mongoose.models.Settings || mongoose.model<SettingsDocument>('Settings', settingsSchema, 'settings');
