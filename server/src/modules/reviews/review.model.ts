import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface ReviewDocument extends Document {
  productSlug: string;
  userId: Types.ObjectId;
  orderId: Types.ObjectId;
  authorName: string;
  rating: number;
  text: string;
  status: ReviewStatus;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<ReviewDocument>(
  {
    productSlug: { type: String, required: true, trim: true, lowercase: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
    authorName: { type: String, required: true, trim: true, maxlength: 80 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, required: true, trim: true, minlength: 5, maxlength: 800 },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], required: true, default: 'pending' },
    version: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false },
);

reviewSchema.index({ productSlug: 1, userId: 1 }, { unique: true });
reviewSchema.index({ productSlug: 1, status: 1 });

export const ReviewModel: Model<ReviewDocument> =
  mongoose.models.Review || mongoose.model<ReviewDocument>('Review', reviewSchema, 'reviews');
