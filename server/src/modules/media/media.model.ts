import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export interface MediaDocument extends Document {
  mime: string;
  bytes: Buffer;
  alt: string;
  uploadedBy: Types.ObjectId;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const mediaSchema = new Schema<MediaDocument>(
  {
    mime: { type: String, required: true, enum: ['image/jpeg', 'image/png', 'image/webp'] },
    bytes: { type: Buffer, required: true },
    alt: { type: String, required: true, trim: true, maxlength: 240 },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    version: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false },
);

export const MediaModel: Model<MediaDocument> =
  mongoose.models.Media || mongoose.model<MediaDocument>('Media', mediaSchema, 'media');
