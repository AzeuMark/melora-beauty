import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface ProductVariant {
  sku: string;
  label: string;
  hex: string | null;
  stock: number;
  active: boolean;
}

export interface ProductDocument extends Document {
  slug: string;
  name: string;
  brand: string;
  category: string;
  kind: string;
  size: string;
  finish: string;
  description: string;
  alt: string;
  priceCentavos: number;
  images: string[];
  variants: ProductVariant[];
  featured: boolean;
  active: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const variantSchema = new Schema<ProductVariant>(
  {
    sku: { type: String, required: true, trim: true, maxlength: 40 },
    label: { type: String, required: true, trim: true, maxlength: 80 },
    hex: { type: String, default: null },
    stock: { type: Number, required: true, min: 0, max: 99999 },
    active: { type: Boolean, required: true, default: true },
  },
  { _id: false },
);

const productSchema = new Schema<ProductDocument>(
  {
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 100 },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    brand: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, required: true, trim: true, lowercase: true, maxlength: 80 },
    kind: { type: String, required: true, trim: true, maxlength: 80 },
    size: { type: String, required: true, trim: true, maxlength: 60 },
    finish: { type: String, required: true, trim: true, maxlength: 60 },
    description: { type: String, required: true, trim: true, maxlength: 1500 },
    alt: { type: String, required: true, trim: true, maxlength: 240 },
    priceCentavos: { type: Number, required: true, min: 1, max: 10000000 },
    images: { type: [String], required: true },
    variants: { type: [variantSchema], required: true },
    featured: { type: Boolean, required: true, default: false },
    active: { type: Boolean, required: true, default: true },
    version: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false },
);

productSchema.index({ slug: 1 }, { unique: true });
productSchema.index({ 'variants.sku': 1 }, { unique: true });
productSchema.index({ category: 1, active: 1, priceCentavos: 1 });
productSchema.index({ featured: 1, active: 1 });

export const ProductModel: Model<ProductDocument> =
  mongoose.models.Product || mongoose.model<ProductDocument>('Product', productSchema, 'products');
