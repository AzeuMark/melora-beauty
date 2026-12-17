import mongoose from 'mongoose';
import { CategoryModel } from '../catalog/category.model';
import { ProductModel } from '../catalog/product.model';
import { VoucherModel } from '../vouchers/voucher.model';
import { QuoteModel, type QuoteItemSnapshot, type TotalsSnapshot } from './quote.model';
import {
  OrderModel,
  type OrderAddress,
  type OrderCustomer,
  type OrderDocument,
  type OrderStatus,
  type PaymentMethod,
} from './order.model';
import { recordAudit } from '../analytics/audit.model';
import { AppError } from '../../lib/errors';
import {
  calculateOrderTotals,
  MAX_DISTINCT_SKUS,
  MAX_QTY_PER_SKU,
  mergeSkuItems,
  normalizeVoucherCode,
  type FulfillmentMethod,
} from '../../lib/money';
import {
  generateOrderReference,
  generateRandomToken,
  normalizeEmail,
  normalizePhMobile,
  sha256,
  stableStringify,
} from '../../lib/reference';
import { validateAddressHierarchy } from '../locations/locations.service';

const QUOTE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export interface ComputedQuoteData {
  items: QuoteItemSnapshot[];
  totals: TotalsSnapshot;
  remainingForFreeShippingCentavos: number;
  voucherCode?: string;
  cartDigest: string;
}

export async function computeLiveQuote(params: {
  items: Array<{ sku: string; qty: number }>;
  fulfillment: FulfillmentMethod;
  voucherCode?: string;
}): Promise<ComputedQuoteData> {
  const merged = mergeSkuItems(params.items);
  if (merged.length < 1 || merged.length > MAX_DISTINCT_SKUS) {
    throw new AppError(422, 'VALIDATION_ERROR', `Your bag must have between 1 and ${MAX_DISTINCT_SKUS} distinct items.`, {
      fields: { items: `Include 1 to ${MAX_DISTINCT_SKUS} distinct shades.` },
    });
  }

  for (let i = 0; i < merged.length; i += 1) {
    const entry = merged[i]!;
    if (!Number.isInteger(entry.qty) || entry.qty < 1 || entry.qty > MAX_QTY_PER_SKU) {
      throw new AppError(422, 'VALIDATION_ERROR', `Quantity must be between 1 and ${MAX_QTY_PER_SKU} per shade.`, {
        fields: { [`items.${i}.qty`]: `Choose between 1 and ${MAX_QTY_PER_SKU}.` },
      });
    }
  }

  const skuList = merged.map((m) => m.sku);
  const products = await ProductModel.find({ 'variants.sku': { $in: skuList } }).lean();
  const activeCategories = new Set(
    (await CategoryModel.find({ active: true }).select('slug').lean()).map((c) => c.slug),
  );

  const skuMap = new Map<
    string,
    {
      product: (typeof products)[number];
      variant: (typeof products)[number]['variants'][number];
    }
  >();

  for (const product of products) {
    for (const variant of product.variants) {
      skuMap.set(variant.sku, { product, variant });
    }
  }

  const stockErrors: Record<string, string> = {};
  const pricedItems: QuoteItemSnapshot[] = [];

  for (let i = 0; i < merged.length; i += 1) {
    const reqItem = merged[i]!;
    const match = skuMap.get(reqItem.sku);
    if (!match || !match.product.active || !activeCategories.has(match.product.category)) {
      stockErrors[`items.${i}.sku`] = 'This item is no longer available.';
      continue;
    }
    if (match.variant.active === false) {
      stockErrors[`items.${i}.sku`] = `${match.variant.label} is no longer available.`;
      continue;
    }
    if (match.variant.stock <= 0) {
      stockErrors[`items.${i}.qty`] = `${match.product.name} (${match.variant.label}) is sold out.`;
      continue;
    }
    if (match.variant.stock < reqItem.qty) {
      stockErrors[`items.${i}.qty`] =
        match.variant.stock === 1
          ? 'Only 1 left.'
          : `Only ${match.variant.stock} left.`;
      continue;
    }

    const lineCentavos = match.product.priceCentavos * reqItem.qty;
    pricedItems.push({
      productSlug: match.product.slug,
      name: match.product.name,
      brand: match.product.brand,
      sku: match.variant.sku,
      label: match.variant.label,
      image: match.product.images[0] ?? '/images/products/p01.jpg',
      unitCentavos: match.product.priceCentavos,
      qty: reqItem.qty,
      lineCentavos,
    });
  }

  if (Object.keys(stockErrors).length > 0) {
    throw new AppError(
      409,
      'STOCK_CHANGED',
      'That shade just ran low. Review the quantity in your bag.',
      { fields: stockErrors },
    );
  }

  const normalizedCode = normalizeVoucherCode(params.voucherCode);
  let voucherDoc = null;
  if (normalizedCode) {
    voucherDoc = await VoucherModel.findOne({ code: normalizedCode }).lean();
    if (!voucherDoc) {
      throw new AppError(422, 'VOUCHER_INVALID', `Voucher "${normalizedCode}" is not recognized.`, {
        fields: { voucherCode: 'Invalid voucher code.' },
      });
    }
  }

  const totalsResult = calculateOrderTotals({
    items: pricedItems.map((i) => ({ sku: i.sku, unitCentavos: i.unitCentavos, qty: i.qty })),
    fulfillment: params.fulfillment,
    voucher: voucherDoc,
  });

  if (!totalsResult.ok) {
    throw new AppError(422, 'VOUCHER_INVALID', totalsResult.reason, {
      fields: { voucherCode: totalsResult.reason },
    });
  }

  const totals: TotalsSnapshot = {
    subtotalCentavos: totalsResult.totals.subtotalCentavos,
    discountCentavos: totalsResult.totals.discountCentavos,
    shippingCentavos: totalsResult.totals.shippingCentavos,
    totalCentavos: totalsResult.totals.totalCentavos,
  };

  const cartDigest = sha256(
    stableStringify({
      items: pricedItems.map((i) => ({
        sku: i.sku,
        qty: i.qty,
        unitCentavos: i.unitCentavos,
      })),
      fulfillment: params.fulfillment,
      voucherCode: normalizedCode ?? null,
      totals,
    }),
  );

  return {
    items: pricedItems,
    totals,
    remainingForFreeShippingCentavos: totalsResult.totals.remainingForFreeShippingCentavos,
    voucherCode: normalizedCode,
    cartDigest,
  };
}

export async function createPersistedQuote(params: {
  scopeHash: string;
  items: Array<{ sku: string; qty: number }>;
  fulfillment: FulfillmentMethod;
  voucherCode?: string;
}) {
  const computed = await computeLiveQuote(params);
  const quoteToken = generateRandomToken(24);
  const expiresAt = new Date(Date.now() + QUOTE_TTL_MS);

  await QuoteModel.create({
    tokenHash: sha256(quoteToken),
    scopeHash: params.scopeHash,
    cartDigest: computed.cartDigest,
    fulfillment: params.fulfillment,
    voucherCode: computed.voucherCode,
    items: computed.items,
    totals: computed.totals,
    remainingForFreeShippingCentavos: computed.remainingForFreeShippingCentavos,
    expiresAt,
    consumed: false,
  });

  return {
    quoteToken,
    expiresAt: expiresAt.toISOString(),
    items: computed.items,
    totals: computed.totals,
    remainingForFreeShippingCentavos: computed.remainingForFreeShippingCentavos,
    voucherCode: computed.voucherCode ?? null,
  };
}

export function serializeOrderReceipt(order: OrderDocument | Record<string, unknown>, includeCustomer = false) {
  const doc = order as OrderDocument;
  return {
    reference: doc.reference,
    status: doc.status,
    simulated: doc.simulated,
    fulfillment: doc.fulfillment,
    method: doc.method,
    voucherCode: doc.voucherCode ?? null,
    items: doc.items,
    totals: doc.totals,
    history: doc.history.map((e) => ({ status: e.status, at: e.at })),
    createdAt: doc.createdAt,
    ...(includeCustomer
      ? {
          customer: doc.customer,
          address: doc.address ?? null,
        }
      : {}),
  };
}

function isTransientMongoError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const mongoErr = err as { errorLabels?: string[]; hasErrorLabel?: (label: string) => boolean; code?: number };
  if (typeof mongoErr.hasErrorLabel === 'function') {
    if (
      mongoErr.hasErrorLabel('TransientTransactionError') ||
      mongoErr.hasErrorLabel('UnknownTransactionCommitResult')
    ) {
      return true;
    }
  }
  if (Array.isArray(mongoErr.errorLabels)) {
    if (
      mongoErr.errorLabels.includes('TransientTransactionError') ||
      mongoErr.errorLabels.includes('UnknownTransactionCommitResult')
    ) {
      return true;
    }
  }
  return mongoErr.code === 112; // WriteConflict
}

export async function placeDemoOrder(params: {
  scopeHash: string;
  userId?: string;
  idempotencyKey: string;
  quoteToken: string;
  items: Array<{ sku: string; qty: number }>;
  fulfillment: FulfillmentMethod;
  voucherCode?: string;
  customer: { name: string; email: string; mobile: string };
  address?: OrderAddress;
  method: PaymentMethod;
  simulationAccepted: true;
}): Promise<{ order: ReturnType<typeof serializeOrderReceipt>; replayed: boolean }> {
  const normalizedMobile = normalizePhMobile(params.customer.mobile);
  if (!normalizedMobile) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Enter a valid Philippine mobile number.', {
      fields: { 'customer.mobile': 'Use 09XXXXXXXXX or +639XXXXXXXXX format.' },
    });
  }

  const normalizedCustomer: OrderCustomer = {
    name: params.customer.name.trim(),
    email: normalizeEmail(params.customer.email),
    mobile: normalizedMobile,
  };

  let cleanAddress: OrderAddress | undefined;
  if (params.fulfillment === 'delivery') {
    if (!params.address) {
      throw new AppError(422, 'VALIDATION_ERROR', 'Delivery address is required.', {
        fields: { address: 'Complete all delivery address fields.' },
      });
    }
    const hierarchyCheck = validateAddressHierarchy(params.address);
    if (!hierarchyCheck.ok) {
      throw new AppError(422, 'VALIDATION_ERROR', hierarchyCheck.message, {
        fields: { [hierarchyCheck.field]: hierarchyCheck.message },
      });
    }
    cleanAddress = {
      region: params.address.region.trim(),
      province: params.address.province ? params.address.province.trim() : null,
      city: params.address.city.trim(),
      barangay: params.address.barangay.trim(),
      street: params.address.street.trim(),
      postalCode: params.address.postalCode.trim(),
    };
  } else if (params.address) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Do not include a delivery address for pickup orders.', {
      fields: { address: 'Pickup orders must omit delivery address.' },
    });
  }

  const mergedItems = mergeSkuItems(params.items);
  const normalizedVoucher = normalizeVoucherCode(params.voucherCode) ?? null;

  const payloadHash = sha256(
    stableStringify({
      items: mergedItems,
      fulfillment: params.fulfillment,
      voucherCode: normalizedVoucher,
      customer: normalizedCustomer,
      address: cleanAddress ?? null,
      method: params.method,
      simulationAccepted: params.simulationAccepted,
    }),
  );

  // 1. Check idempotency BEFORE quote checks
  const existingOrder = await OrderModel.findOne({
    scopeHash: params.scopeHash,
    idempotencyKey: params.idempotencyKey,
  }).lean();

  if (existingOrder) {
    if (existingOrder.payloadHash === payloadHash) {
      return { order: serializeOrderReceipt(existingOrder), replayed: true };
    }
    throw new AppError(
      409,
      'KEY_REUSED',
      'This checkout attempt key was already used with different details. Request a fresh quote and try again.',
    );
  }

  // 2. Verify quote token ownership, consumption and expiry
  const tokenHash = sha256(params.quoteToken);
  const quote = await QuoteModel.findOne({ tokenHash, scopeHash: params.scopeHash }).lean();
  if (!quote) {
    throw new AppError(409, 'QUOTE_EXPIRED', 'Your checkout quote could not be found. Review totals and try again.');
  }
  if (quote.consumed) {
    throw new AppError(409, 'QUOTE_EXPIRED', 'That checkout quote was already used. Request a fresh quote.');
  }
  if (quote.expiresAt.getTime() <= Date.now()) {
    throw new AppError(409, 'QUOTE_EXPIRED', 'Your checkout quote expired. Review updated totals and confirm again.');
  }

  // 3. Recompute live prices, stock, voucher and compare digest
  const freshComputed = await computeLiveQuote({
    items: mergedItems,
    fulfillment: params.fulfillment,
    voucherCode: normalizedVoucher ?? undefined,
  });

  if (freshComputed.cartDigest !== quote.cartDigest) {
    const newQuote = await createPersistedQuote({
      scopeHash: params.scopeHash,
      items: mergedItems,
      fulfillment: params.fulfillment,
      voucherCode: normalizedVoucher ?? undefined,
    });
    throw new AppError(
      409,
      'QUOTE_CHANGED',
      'Prices, availability, or bag totals changed since your quote. Please review the updated total and confirm again.',
      { details: { quote: newQuote } },
    );
  }

  // 4. Atomic MongoDB transaction with retry on transient WriteConflict
  const maxAttempts = 5;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const session = await mongoose.startSession();
    try {
      let createdOrder: OrderDocument | null = null;

      await session.withTransaction(async () => {
        // Consume quote atomically inside transaction
        const consumedQuote = await QuoteModel.findOneAndUpdate(
          { _id: quote._id, consumed: false, expiresAt: { $gt: new Date() } },
          { $set: { consumed: true }, $inc: { version: 1 } },
          { new: true, session },
        );
        if (!consumedQuote) {
          throw new AppError(409, 'QUOTE_EXPIRED', 'Your checkout quote expired or was already used.');
        }

        // Sort SKUs deterministically to avoid deadlocks and decrement atomically
        const sortedLines = [...freshComputed.items].sort((a, b) => a.sku.localeCompare(b.sku));
        for (const line of sortedLines) {
          const updatedProduct = await ProductModel.findOneAndUpdate(
            {
              slug: line.productSlug,
              active: true,
              priceCentavos: line.unitCentavos,
              variants: {
                $elemMatch: {
                  sku: line.sku,
                  active: { $ne: false },
                  stock: { $gte: line.qty },
                },
              },
            },
            {
              $inc: { 'variants.$.stock': -line.qty, version: 1 },
            },
            { new: true, session },
          );

          if (!updatedProduct) {
            throw new AppError(
              409,
              'STOCK_CHANGED',
              'That shade just ran low. Review the quantity in your bag.',
              { fields: { [line.sku]: `Insufficient stock for ${line.name} (${line.label}).` } },
            );
          }
        }

        const now = new Date();
        const docs = await OrderModel.create(
          [
            {
              reference: generateOrderReference(),
              userId: params.userId ? new mongoose.Types.ObjectId(params.userId) : undefined,
              scopeHash: params.scopeHash,
              idempotencyKey: params.idempotencyKey,
              payloadHash,
              customer: normalizedCustomer,
              fulfillment: params.fulfillment,
              address: cleanAddress,
              method: params.method,
              simulated: true,
              acceptedAt: now,
              items: freshComputed.items,
              voucherCode: freshComputed.voucherCode,
              totals: freshComputed.totals,
              status: 'placed',
              history: [{ status: 'placed', at: now }],
              version: 0,
            },
          ],
          { session },
        );
        createdOrder = docs[0] ?? null;
      });

      await session.endSession();
      if (!createdOrder) {
        throw new AppError(500, 'INTERNAL_ERROR', 'Unable to save practice order.');
      }
      return { order: serializeOrderReceipt(createdOrder), replayed: false };
    } catch (err) {
      await session.endSession();

      // Handle concurrent idempotency race
      if (typeof err === 'object' && err !== null && 'code' in err && (err as { code?: number }).code === 11000) {
        const raced = await OrderModel.findOne({
          scopeHash: params.scopeHash,
          idempotencyKey: params.idempotencyKey,
        }).lean();
        if (raced) {
          if (raced.payloadHash === payloadHash) {
            return { order: serializeOrderReceipt(raced), replayed: true };
          }
          throw new AppError(409, 'KEY_REUSED', 'Idempotency key was already used with a different payload.');
        }
      }

      if (isTransientMongoError(err) && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 40 * attempt));
        continue;
      }

      throw err;
    }
  }

  throw new AppError(409, 'STOCK_CHANGED', 'High checkout contention. Please review your bag and retry.');
}

const ALLOWED_TRANSITIONS: Record<FulfillmentMethod, Record<OrderStatus, OrderStatus[]>> = {
  delivery: {
    placed: ['confirmed', 'cancelled'],
    confirmed: ['dispatched', 'cancelled'],
    dispatched: ['completed'],
    ready: [],
    completed: [],
    cancelled: [],
  },
  pickup: {
    placed: ['confirmed', 'cancelled'],
    confirmed: ['ready', 'cancelled'],
    ready: ['completed'],
    dispatched: [],
    completed: [],
    cancelled: [],
  },
};

export function getAllowedNextStatuses(fulfillment: FulfillmentMethod, current: OrderStatus): OrderStatus[] {
  return ALLOWED_TRANSITIONS[fulfillment][current] ?? [];
}

export async function transitionOrderStatus(params: {
  reference: string;
  nextStatus: OrderStatus;
  version: number;
  actorId: string;
  reason?: string;
}): Promise<OrderDocument> {
  const maxAttempts = 4;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const session = await mongoose.startSession();
    try {
      let updatedOrder: OrderDocument | null = null;

      await session.withTransaction(async () => {
        const existing = await OrderModel.findOne({ reference: params.reference }).session(session);
        if (!existing) {
          throw new AppError(404, 'NOT_FOUND', 'Order not found.');
        }
        if (existing.version !== params.version) {
          throw new AppError(409, 'VERSION_CONFLICT', 'Order was updated elsewhere. Refresh and try again.');
        }

        const legal = getAllowedNextStatuses(existing.fulfillment, existing.status);
        if (!legal.includes(params.nextStatus)) {
          throw new AppError(
            409,
            'INVALID_TRANSITION',
            `Cannot change ${existing.fulfillment} order from "${existing.status}" to "${params.nextStatus}".`,
          );
        }

        if (params.nextStatus === 'cancelled' && (!params.reason || params.reason.trim().length < 3)) {
          throw new AppError(422, 'VALIDATION_ERROR', 'Provide a brief reason for cancelling this demo order.', {
            fields: { reason: 'Cancellation reason is required (at least 3 characters).' },
          });
        }

        const now = new Date();
        const event = {
          status: params.nextStatus,
          at: now,
          actorId: new mongoose.Types.ObjectId(params.actorId),
          ...(params.reason?.trim() ? { reason: params.reason.trim() } : {}),
        };

        const condUpdated = await OrderModel.findOneAndUpdate(
          {
            _id: existing._id,
            status: existing.status,
            version: params.version,
          },
          {
            $set: { status: params.nextStatus },
            $push: { history: event },
            $inc: { version: 1 },
          },
          { new: true, session },
        );

        if (!condUpdated) {
          throw new AppError(409, 'VERSION_CONFLICT', 'Order status changed concurrently. Refresh and retry.');
        }

        // Restore stock once within the same transaction when cancelling (including archived products)
        if (params.nextStatus === 'cancelled') {
          const sortedLines = [...existing.items].sort((a, b) => a.sku.localeCompare(b.sku));
          for (const line of sortedLines) {
            await ProductModel.updateOne(
              { 'variants.sku': line.sku },
              { $inc: { 'variants.$.stock': line.qty, version: 1 } },
              { session },
            );
          }
        }

        await recordAudit({
          actor: params.actorId,
          action: 'order.status',
          target: `order:${existing.reference}`,
          reason: params.reason?.trim(),
          changes: { from: existing.status, to: params.nextStatus },
          session,
        });

        updatedOrder = condUpdated;
      });

      await session.endSession();
      if (!updatedOrder) {
        throw new AppError(500, 'INTERNAL_ERROR', 'Could not update order status.');
      }
      return updatedOrder;
    } catch (err) {
      await session.endSession();
      if (isTransientMongoError(err) && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 40 * attempt));
        continue;
      }
      throw err;
    }
  }

  throw new AppError(409, 'VERSION_CONFLICT', 'Concurrent order update conflict. Please retry.');
}
