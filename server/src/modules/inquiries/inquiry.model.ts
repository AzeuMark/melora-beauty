import mongoose, { Schema, type Document, type Model } from 'mongoose';

export type InquiryStatus = 'open' | 'resolved';

export interface InquiryDocument extends Document {
  reference: string;
  name: string;
  email: string;
  message: string;
  status: InquiryStatus;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const inquirySchema = new Schema<InquiryDocument>(
  {
    reference: { type: String, required: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 1500 },
    status: { type: String, enum: ['open', 'resolved'], required: true, default: 'open' },
    version: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false },
);

inquirySchema.index({ reference: 1 }, { unique: true });
inquirySchema.index({ status: 1, createdAt: -1 });

export const InquiryModel: Model<InquiryDocument> =
  mongoose.models.Inquiry || mongoose.model<InquiryDocument>('Inquiry', inquirySchema, 'inquiries');
