import mongoose, { Schema, type Document, type Model } from 'mongoose';

export type VoucherKind = 'percent' | 'fixed';

export interface VoucherDocument extends Document {
  code: string;
  kind: VoucherKind;
  value: number;
  minCentavos: number;
  capCentavos: number;
  active: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const voucherSchema = new Schema<VoucherDocument>(
  {
    code: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
    kind: { type: String, enum: ['percent', 'fixed'], required: true },
    value: { type: Number, required: true, min: 1 },
    minCentavos: { type: Number, required: true, min: 0 },
    capCentavos: { type: Number, required: true, min: 1 },
    active: { type: Boolean, required: true, default: true },
    version: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false },
);

voucherSchema.index({ code: 1 }, { unique: true });

export const VoucherModel: Model<VoucherDocument> =
  mongoose.models.Voucher || mongoose.model<VoucherDocument>('Voucher', voucherSchema, 'vouchers');
