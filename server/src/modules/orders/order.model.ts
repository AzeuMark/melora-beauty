import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose';
import type { FulfillmentMethod } from '../../lib/money';
import type { TotalsSnapshot } from './quote.model';

export type OrderStatus = 'placed' | 'confirmed' | 'dispatched' | 'ready' | 'completed' | 'cancelled';
export type PaymentMethod = 'cod' | 'gcash' | 'card';

export interface OrderCustomer {
  name: string;
  email: string;
  mobile: string;
}

export interface OrderAddress {
  region: string;
  province: string | null;
  city: string;
  barangay: string;
  street: string;
  postalCode: string;
}

export interface OrderLine {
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

export interface OrderEvent {
  status: OrderStatus;
  at: Date;
  actorId?: Types.ObjectId;
  reason?: string;
}

export interface OrderDocument extends Document {
  reference: string;
  userId?: Types.ObjectId;
  scopeHash: string;
  idempotencyKey: string;
  payloadHash: string;
  customer: OrderCustomer;
  fulfillment: FulfillmentMethod;
  address?: OrderAddress;
  method: PaymentMethod;
  simulated: true;
  acceptedAt: Date;
  items: OrderLine[];
  voucherCode?: string;
  totals: TotalsSnapshot;
  status: OrderStatus;
  history: OrderEvent[];
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const customerSchema = new Schema<OrderCustomer>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    mobile: { type: String, required: true, trim: true, maxlength: 20 },
  },
  { _id: false },
);

const addressSchema = new Schema<OrderAddress>(
  {
    region: { type: String, required: true, trim: true, maxlength: 120 },
    province: { type: String, default: null, trim: true, maxlength: 120 },
    city: { type: String, required: true, trim: true, maxlength: 120 },
    barangay: { type: String, required: true, trim: true, maxlength: 120 },
    street: { type: String, required: true, trim: true, maxlength: 120 },
    postalCode: { type: String, required: true, trim: true, match: /^\d{4}$/ },
  },
  { _id: false },
);

const lineSchema = new Schema<OrderLine>(
  {
    productSlug: { type: String, required: true },
    name: { type: String, required: true },
    brand: { type: String, required: true },
    sku: { type: String, required: true },
    label: { type: String, required: true },
    image: { type: String, required: true },
    unitCentavos: { type: Number, required: true, min: 1 },
    qty: { type: Number, required: true, min: 1 },
    lineCentavos: { type: Number, required: true, min: 1 },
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

const eventSchema = new Schema<OrderEvent>(
  {
    status: {
      type: String,
      enum: ['placed', 'confirmed', 'dispatched', 'ready', 'completed', 'cancelled'],
      required: true,
    },
    at: { type: Date, required: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User' },
    reason: { type: String, maxlength: 300 },
  },
  { _id: false },
);

const orderSchema = new Schema<OrderDocument>(
  {
    reference: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    scopeHash: { type: String, required: true },
    idempotencyKey: { type: String, required: true },
    payloadHash: { type: String, required: true },
    customer: { type: customerSchema, required: true },
    fulfillment: { type: String, enum: ['delivery', 'pickup'], required: true },
    address: { type: addressSchema },
    method: { type: String, enum: ['cod', 'gcash', 'card'], required: true },
    simulated: { type: Boolean, required: true, default: true },
    acceptedAt: { type: Date, required: true },
    items: { type: [lineSchema], required: true },
    voucherCode: { type: String },
    totals: { type: totalsSchema, required: true },
    status: {
      type: String,
      enum: ['placed', 'confirmed', 'dispatched', 'ready', 'completed', 'cancelled'],
      required: true,
      default: 'placed',
    },
    history: { type: [eventSchema], required: true },
    version: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false },
);

orderSchema.index({ reference: 1 }, { unique: true });
orderSchema.index({ scopeHash: 1, idempotencyKey: 1 }, { unique: true });
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1, updatedAt: -1 });

export const OrderModel: Model<OrderDocument> =
  mongoose.models.Order || mongoose.model<OrderDocument>('Order', orderSchema, 'orders');
