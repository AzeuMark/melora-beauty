import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface CategoryDocument extends Document {
  slug: string;
  name: string;
  image: string;
  sort: number;
  active: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<CategoryDocument>(
  {
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 80 },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    image: { type: String, required: true, trim: true, maxlength: 500 },
    sort: { type: Number, required: true, default: 0 },
    active: { type: Boolean, required: true, default: true },
    version: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false },
);

categorySchema.index({ slug: 1 }, { unique: true });
categorySchema.index({ active: 1, sort: 1 });

export const CategoryModel: Model<CategoryDocument> =
  mongoose.models.Category || mongoose.model<CategoryDocument>('Category', categorySchema, 'categories');
