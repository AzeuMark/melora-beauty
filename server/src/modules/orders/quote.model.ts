import mongoose, { Schema, type Document, type Model } from 'mongoose';
import type { FulfillmentMethod } from '../../lib/money';

export interface TotalsSnapshot {
  subtotalCentavos: number;
  discountCentavos: number;
  shippingCentavos: number;
  totalCentavos: number;
}

export interface QuoteItemSnapshot {
  productSlug: string;
  name: string;
  brand: string;
  sku: string;
  label: string;
  image: string;
  unitCentavos: number;
  qty: number;
  lineCentavos: number;
}

export interface QuoteDocument extends Document {
  tokenHash: string;
  scopeHash: string;
  cartDigest: string;
  fulfillment: FulfillmentMethod;
  voucherCode?: string;
  items: QuoteItemSnapshot[];
  totals: TotalsSnapshot;
  remainingForFreeShippingCentavos: number;
  expiresAt: Date;
  consumed: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const quoteItemSchema = new Schema<QuoteItemSnapshot>(
  {
    productSlug: { type: String, required: true },
    name: { type: String, required: true },
    brand: { type: String, required: true },
    sku: { type: String, required: true },
    label: { type: String, required: true },
    image: { type: String, required: true },
    unitCentavos: { type: Number, required: true },
    qty: { type: Number, required: true },
    lineCentavos: { type: Number, required: true },
  },
  { _id: false },
);

const totalsSchema = new Schema<TotalsSnapshot>(
  {
    subtotalCentavos: { type: Number, required: true, min: 0 },
    discountCentavos: { type: Number, required: true, min: 0 },
    shippingCentavos: { type: Number, required: true, min: 0 },
    totalCentavos: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const quoteSchema = new Schema<QuoteDocument>(
  {
    tokenHash: { type: String, required: true },
    scopeHash: { type: String, required: true },
    cartDigest: { type: String, required: true },
    fulfillment: { type: String, enum: ['delivery', 'pickup'], required: true },
    voucherCode: { type: String },
    items: { type: [quoteItemSchema], required: true },
    totals: { type: totalsSchema, required: true },
    remainingForFreeShippingCentavos: { type: Number, required: true, min: 0 },
    expiresAt: { type: Date, required: true },
    consumed: { type: Boolean, required: true, default: false },
    version: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false },
);

quoteSchema.index({ tokenHash: 1 }, { unique: true });
quoteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const QuoteModel: Model<QuoteDocument> =
  mongoose.models.Quote || mongoose.model<QuoteDocument>('Quote', quoteSchema, 'quotes');
