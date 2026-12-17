import crypto from 'node:crypto';
import request from 'supertest';
import sharp from 'sharp';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Express } from 'express';
import { loadEnv, type AppEnv } from '../../src/config/env';
import { connectDatabase, setDbReady, type DatabaseHandle } from '../../src/config/db';
import { createApp } from '../../src/app';
import { ensureAdminAccount, ensureAllIndexes, seedDatabase } from '../../src/scripts/seed';
import { ProductModel } from '../../src/modules/catalog/product.model';
import { CategoryModel } from '../../src/modules/catalog/category.model';
import { VoucherModel } from '../../src/modules/vouchers/voucher.model';
import { QuoteModel } from '../../src/modules/orders/quote.model';
import { OrderModel } from '../../src/modules/orders/order.model';
import { UserModel } from '../../src/modules/auth/user.model';
import { ReviewModel } from '../../src/modules/reviews/review.model';
import { InquiryModel } from '../../src/modules/inquiries/inquiry.model';
import { MediaModel } from '../../src/modules/media/media.model';
import { AuditModel } from '../../src/modules/analytics/audit.model';

const ORIGIN = 'http://localhost:5173';
const ADMIN_EMAIL = 'admin.test@melora.demo';
const ADMIN_PASSWORD = 'TestAdminPassword!2026';

let db: DatabaseHandle;
let env: AppEnv;
let app: Express;

async function startSessionAgent() {
  const agent = request.agent(app);
  const res = await agent.get('/api/auth/session');
  expect(res.status).toBe(200);
  const csrfToken = res.body.data.csrfToken as string;
  expect(csrfToken).toBeTruthy();
  return { agent, csrfToken };
}

async function loginAsAdmin() {
  const { agent, csrfToken } = await startSessionAgent();
  const res = await agent
    .post('/api/auth/login')
    .set('Origin', ORIGIN)
    .set('X-CSRF-Token', csrfToken)
    .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  expect(res.status).toBe(200);
  return { agent, csrfToken: res.body.data.csrfToken as string };
}

beforeAll(async () => {
  env = loadEnv({
    NODE_ENV: 'test',
    DB_MODE: 'memory',
    CLIENT_ORIGIN: ORIGIN,
    SESSION_SECRET: 'test-suite-session-secret-0123456789abcdef0123456789abcdef',
    SEED_ON_START: 'true',
    ADMIN_EMAIL,
    ADMIN_PASSWORD,
  });
  db = await connectDatabase(env);
  await ensureAllIndexes();
  await seedDatabase();
  await ensureAdminAccount(env);
  setDbReady(true);
  app = createApp(env);
});

afterAll(async () => {
  await db.close();
});

beforeEach(async () => {
  await Promise.all([
    QuoteModel.deleteMany({}),
    OrderModel.deleteMany({}),
    ReviewModel.deleteMany({}),
    InquiryModel.deleteMany({}),
    MediaModel.deleteMany({}),
    AuditModel.deleteMany({}),
    UserModel.deleteMany({ role: { $ne: 'admin' } }),
    ProductModel.deleteMany({}),
    CategoryModel.deleteMany({}),
    VoucherModel.deleteMany({}),
  ]);
  await seedDatabase();
});

describe('MÉLORA Beauty API integration suite', () => {
  it('returns healthy status and seeds idempotently without overwriting edits', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.data).toEqual({ ok: true, db: 'ready' });

    // Edit one stock value, then seed again
    await ProductModel.updateOne(
      { slug: 'rose-letter-lipstick', 'variants.sku': 'MB01-01' },
      { $set: { 'variants.$.stock': 7 } },
    );
    const secondSeed = await seedDatabase();
    expect(secondSeed.categoriesInserted).toBe(0);
    expect(secondSeed.productsInserted).toBe(0);
    expect(secondSeed.vouchersInserted).toBe(0);

    const [catCount, prodList, voucherCount] = await Promise.all([
      CategoryModel.countDocuments(),
      ProductModel.find().lean(),
      VoucherModel.countDocuments(),
    ]);
    expect(catCount).toBe(5);
    expect(prodList.length).toBe(24);
    expect(prodList.reduce((acc, p) => acc + p.variants.length, 0)).toBe(49);
    expect(voucherCount).toBe(2);

    const rose = prodList.find((p) => p.slug === 'rose-letter-lipstick');
    expect(rose?.variants.find((v) => v.sku === 'MB01-01')?.stock).toBe(7);
  });

  it('serves anonymous session, public catalog, 8 featured products, and expected stock fixtures', async () => {
    const { agent } = await startSessionAgent();
    const [settingsRes, featuredRes, dahliaRes, sageRes] = await Promise.all([
      agent.get('/api/settings'),
      agent.get('/api/products?featured=true&limit=24'),
      agent.get('/api/products/after-hours-lipstick'),
      agent.get('/api/products/petal-blender'),
    ]);

    expect(settingsRes.status).toBe(200);
    expect(settingsRes.body.data.banners).toHaveLength(3);
    expect(featuredRes.body.data).toHaveLength(8);
    expect(dahliaRes.body.data.variants.find((v: { sku: string }) => v.sku === 'MB02-02').stock).toBe(0);
    expect(sageRes.body.data.variants.find((v: { sku: string }) => v.sku === 'MB24-02').stock).toBe(3);
  });

  it('enforces CSRF, rejects role field on registration, blocks non-admin access, and rate-limits failed logins', async () => {
    const { agent, csrfToken } = await startSessionAgent();

    // Missing CSRF rejected
    const noCsrf = await agent
      .post('/api/auth/register')
      .set('Origin', ORIGIN)
      .send({ name: 'Student', email: 's1@example.com', password: 'ValidPassword123!' });
    expect(noCsrf.status).toBe(403);

    // Extra role field rejected
    const withRole = await agent
      .post('/api/auth/register')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', csrfToken)
      .send({
        name: 'Student',
        email: 's1@example.com',
        password: 'ValidPassword123!',
        role: 'admin',
      });
    expect(withRole.status).toBe(422);

    // Valid registration
    const reg = await agent
      .post('/api/auth/register')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', csrfToken)
      .send({ name: 'Student One', email: 's1@example.com', password: 'ValidPassword123!' });
    expect(reg.status).toBe(201);
    expect(reg.body.data.user.role).toBe('user');

    // Non-admin blocked from admin endpoints
    const adminAttempt = await agent.get('/api/admin/metrics');
    expect(adminAttempt.status).toBe(403);

    // Rate limit on 6th failed login for same email
    const anon = await startSessionAgent();
    for (let i = 0; i < 5; i += 1) {
      const fail = await anon.agent
        .post('/api/auth/login')
        .set('Origin', ORIGIN)
        .set('X-CSRF-Token', anon.csrfToken)
        .send({ email: 's1@example.com', password: 'WrongPassword123' });
      expect(fail.status).toBe(401);
    }
    const limited = await anon.agent
      .post('/api/auth/login')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', anon.csrfToken)
      .send({ email: 's1@example.com', password: 'WrongPassword123' });
    expect(limited.status).toBe(429);
  });

  it('completes worked checkout, enforces idempotency, rejects invalid fields, and protects guest tracking', async () => {
    const { agent, csrfToken } = await startSessionAgent();

    // Sold-out Dahlia rejected
    const soldOut = await agent
      .post('/api/quotes')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', csrfToken)
      .send({ items: [{ sku: 'MB02-02', qty: 1 }], fulfillment: 'delivery' });
    expect(soldOut.status).toBe(409);
    expect(soldOut.body.error.code).toBe('STOCK_CHANGED');

    // Worked checkout quote: MB01-01 x 2 + PETAL50 + delivery = 82500
    const quoteRes = await agent
      .post('/api/quotes')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', csrfToken)
      .send({ items: [{ sku: 'MB01-01', qty: 2 }], fulfillment: 'delivery', voucherCode: 'PETAL50' });
    expect(quoteRes.status).toBe(201);
    expect(quoteRes.body.data.totals).toEqual({
      subtotalCentavos: 79000,
      discountCentavos: 5000,
      shippingCentavos: 8500,
      totalCentavos: 82500,
    });

    const quoteToken = quoteRes.body.data.quoteToken as string;
    const basePayload = {
      quoteToken,
      items: [{ sku: 'MB01-01', qty: 2 }],
      fulfillment: 'delivery',
      voucherCode: 'PETAL50',
      customer: { name: 'Demo Student', email: 'guest@example.com', mobile: '09000000000' },
      address: {
        region: 'Region X',
        province: 'Misamis Oriental',
        city: 'Manticao',
        barangay: 'Poblacion',
        street: 'Demo Street 1',
        postalCode: '0000',
      },
      method: 'gcash',
      simulationAccepted: true,
    };

    // Missing consent rejected
    const noConsent = await agent
      .post('/api/orders')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', csrfToken)
      .set('Idempotency-Key', crypto.randomUUID())
      .send({ ...basePayload, simulationAccepted: false });
    expect(noConsent.status).toBe(422);

    // Extra payment field rejected
    const extraPayment = await agent
      .post('/api/orders')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', csrfToken)
      .set('Idempotency-Key', crypto.randomUUID())
      .send({ ...basePayload, cardNumber: '4111111111111111' });
    expect(extraPayment.status).toBe(422);

    // Valid order placement
    const idemKey = crypto.randomUUID();
    const orderRes = await agent
      .post('/api/orders')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', csrfToken)
      .set('Idempotency-Key', idemKey)
      .send(basePayload);
    expect(orderRes.status).toBe(201);
    const ref = orderRes.body.data.reference as string;
    expect(ref).toMatch(/^MLR-[A-F0-9]{32}$/);
    expect(orderRes.body.data.totals.totalCentavos).toBe(82500);

    // Stock decremented from 11 to 9
    const afterProd = await ProductModel.findOne({ slug: 'rose-letter-lipstick' }).lean();
    expect(afterProd?.variants.find((v) => v.sku === 'MB01-01')?.stock).toBe(9);

    // Idempotent replay returns same order with status 200 and does NOT decrement stock again
    const replay = await agent
      .post('/api/orders')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', csrfToken)
      .set('Idempotency-Key', idemKey)
      .send(basePayload);
    expect(replay.status).toBe(200);
    expect(replay.body.data.reference).toBe(ref);

    const afterReplay = await ProductModel.findOne({ slug: 'rose-letter-lipstick' }).lean();
    expect(afterReplay?.variants.find((v) => v.sku === 'MB01-01')?.stock).toBe(9);

    // Reusing same key with modified payload returns 409 KEY_REUSED
    const reused = await agent
      .post('/api/orders')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', csrfToken)
      .set('Idempotency-Key', idemKey)
      .send({ ...basePayload, method: 'cod' });
    expect(reused.status).toBe(409);
    expect(reused.body.error.code).toBe('KEY_REUSED');

    // Guest tracking reveals only status, dates, fulfillment, totalCentavos (no customer PII)
    const trackOk = await agent
      .post('/api/orders/track')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', csrfToken)
      .send({ reference: ref, email: 'guest@example.com' });
    expect(trackOk.status).toBe(200);
    expect(trackOk.body.data).toMatchObject({
      reference: ref,
      status: 'placed',
      fulfillment: 'delivery',
      totalCentavos: 82500,
    });
    expect(trackOk.body.data.customer).toBeUndefined();
    expect(trackOk.body.data.address).toBeUndefined();

    // Same generic 404 for wrong email or wrong reference
    const wrongEmail = await agent
      .post('/api/orders/track')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', csrfToken)
      .send({ reference: ref, email: 'other@example.com' });
    const wrongRef = await agent
      .post('/api/orders/track')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', csrfToken)
      .send({ reference: 'MLR-00000000000000000000000000000000', email: 'guest@example.com' });
    expect(wrongEmail.status).toBe(404);
    expect(wrongRef.status).toBe(404);
    expect(wrongEmail.body.error.message).toBe(wrongRef.body.error.message);
  });

  it('prevents overselling when two concurrent buyers request the final unit', async () => {
    // Set MB24-02 stock to exactly 1
    await ProductModel.updateOne(
      { slug: 'petal-blender', 'variants.sku': 'MB24-02' },
      { $set: { 'variants.$.stock': 1 } },
    );

    const [b1, b2] = await Promise.all([startSessionAgent(), startSessionAgent()]);
    const [q1, q2] = await Promise.all([
      b1.agent
        .post('/api/quotes')
        .set('Origin', ORIGIN)
        .set('X-CSRF-Token', b1.csrfToken)
        .send({ items: [{ sku: 'MB24-02', qty: 1 }], fulfillment: 'pickup' }),
      b2.agent
        .post('/api/quotes')
        .set('Origin', ORIGIN)
        .set('X-CSRF-Token', b2.csrfToken)
        .send({ items: [{ sku: 'MB24-02', qty: 1 }], fulfillment: 'pickup' }),
    ]);

    expect(q1.status).toBe(201);
    expect(q2.status).toBe(201);

    const [r1, r2] = await Promise.all([
      b1.agent
        .post('/api/orders')
        .set('Origin', ORIGIN)
        .set('X-CSRF-Token', b1.csrfToken)
        .set('Idempotency-Key', crypto.randomUUID())
        .send({
          quoteToken: q1.body.data.quoteToken,
          items: [{ sku: 'MB24-02', qty: 1 }],
          fulfillment: 'pickup',
          customer: { name: 'Buyer One', email: 'b1@example.com', mobile: '09000000001' },
          method: 'cod',
          simulationAccepted: true,
        }),
      b2.agent
        .post('/api/orders')
        .set('Origin', ORIGIN)
        .set('X-CSRF-Token', b2.csrfToken)
        .set('Idempotency-Key', crypto.randomUUID())
        .send({
          quoteToken: q2.body.data.quoteToken,
          items: [{ sku: 'MB24-02', qty: 1 }],
          fulfillment: 'pickup',
          customer: { name: 'Buyer Two', email: 'b2@example.com', mobile: '09000000002' },
          method: 'cod',
          simulationAccepted: true,
        }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const updated = await ProductModel.findOne({ slug: 'petal-blender' }).lean();
    expect(updated?.variants.find((v) => v.sku === 'MB24-02')?.stock).toBe(0);
  });

  it('handles order lifecycle, single cancellation restock, immutable snapshots, reviews, inquiries, media, and metrics', async () => {
    // Register User A and User B
    const sA = await startSessionAgent();
    const regA = await sA.agent
      .post('/api/auth/register')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', sA.csrfToken)
      .send({ name: 'User A', email: 'usera@example.com', password: 'PasswordA12345!' });
    const csrfA = regA.body.data.csrfToken as string;

    const sB = await startSessionAgent();
    await sB.agent
      .post('/api/auth/register')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', sB.csrfToken)
      .send({ name: 'User B', email: 'userb@example.com', password: 'PasswordB12345!' });

    // Place 2 pickup orders as User A (one to complete, one to cancel)
    const placePickup = async (sku: string, qty: number) => {
      const q = await sA.agent
        .post('/api/quotes')
        .set('Origin', ORIGIN)
        .set('X-CSRF-Token', csrfA)
        .send({ items: [{ sku, qty }], fulfillment: 'pickup' });
      const o = await sA.agent
        .post('/api/orders')
        .set('Origin', ORIGIN)
        .set('X-CSRF-Token', csrfA)
        .set('Idempotency-Key', crypto.randomUUID())
        .send({
          quoteToken: q.body.data.quoteToken,
          items: [{ sku, qty }],
          fulfillment: 'pickup',
          customer: { name: 'User A', email: 'usera@example.com', mobile: '09000000010' },
          method: 'card',
          simulationAccepted: true,
        });
      expect(o.status).toBe(201);
      return o.body.data.reference as string;
    };

    const refComplete = await placePickup('MB01-01', 2); // stock 11 -> 9
    const refCancel = await placePickup('MB01-01', 1); // stock 9 -> 8

    // User B cannot view User A's receipt
    const bRead = await sB.agent.get(`/api/me/orders/${refComplete}`);
    expect(bRead.status).toBe(404);

    // User A cannot review before completion
    const earlyRev = await sA.agent
      .post('/api/products/rose-letter-lipstick/reviews')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', csrfA)
      .send({ orderReference: refComplete, rating: 5, text: 'Loved this rose shade.' });
    expect(earlyRev.status).toBe(409);

    // Admin transitions
    const admin = await loginAsAdmin();

    // Invalid transition placed -> completed rejected
    const badJump = await admin.agent
      .patch(`/api/admin/orders/${refComplete}/status`)
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ status: 'completed', version: 0 });
    expect(badJump.status).toBe(409);

    // Cancel refCancel once -> stock restores 8 -> 9
    const cancel1 = await admin.agent
      .patch(`/api/admin/orders/${refCancel}/status`)
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ status: 'cancelled', version: 0, reason: 'Demo cancellation test' });
    expect(cancel1.status).toBe(200);
    const prodAfterCancel = await ProductModel.findOne({ slug: 'rose-letter-lipstick' }).lean();
    expect(prodAfterCancel?.variants.find((v) => v.sku === 'MB01-01')?.stock).toBe(9);

    // Cancel twice -> rejected, stock stays 9
    const cancel2 = await admin.agent
      .patch(`/api/admin/orders/${refCancel}/status`)
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ status: 'cancelled', version: 1, reason: 'Duplicate cancel' });
    expect(cancel2.status).toBe(409);
    const prodAfterCancel2 = await ProductModel.findOne({ slug: 'rose-letter-lipstick' }).lean();
    expect(prodAfterCancel2?.variants.find((v) => v.sku === 'MB01-01')?.stock).toBe(9);

    // Complete refComplete: placed -> confirmed -> ready -> completed
    await admin.agent
      .patch(`/api/admin/orders/${refComplete}/status`)
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ status: 'confirmed', version: 0 });
    await admin.agent
      .patch(`/api/admin/orders/${refComplete}/status`)
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ status: 'ready', version: 1 });
    const doneRes = await admin.agent
      .patch(`/api/admin/orders/${refComplete}/status`)
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ status: 'completed', version: 2 });
    expect(doneRes.status).toBe(200);

    // Dashboard metrics count ONLY completed order (79000), NOT cancelled order
    const metrics = await admin.agent.get('/api/admin/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.body.data.completedValueCentavos).toBe(79000);
    expect(metrics.body.data.orderCounts.completed).toBe(1);
    expect(metrics.body.data.orderCounts.cancelled).toBe(1);
    expect(metrics.body.data.topSkus[0]).toMatchObject({ sku: 'MB01-01', qty: 2 });

    // Submit review after completion -> pending -> approve -> public without email
    const revCreate = await sA.agent
      .post('/api/products/rose-letter-lipstick/reviews')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', csrfA)
      .send({ orderReference: refComplete, rating: 5, text: 'Smooth satin finish for everyday wear.' });
    expect(revCreate.status).toBe(201);
    expect(revCreate.body.data.status).toBe('pending');

    const beforeApprove = await request(app).get('/api/products/rose-letter-lipstick/reviews');
    expect(beforeApprove.body.data).toHaveLength(0);

    const revApprove = await admin.agent
      .patch(`/api/admin/reviews/${revCreate.body.data.id}`)
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ status: 'approved', version: 0 });
    expect(revApprove.status).toBe(200);

    const afterApprove = await request(app).get('/api/products/rose-letter-lipstick/reviews');
    expect(afterApprove.body.data).toHaveLength(1);
    expect(afterApprove.body.data[0].email).toBeUndefined();

    // Admin edits product price and archives it -> User A's old receipt still has original price 39500
    const adminProd = await admin.agent.get('/api/admin/products/rose-letter-lipstick');
    const patchProd = await admin.agent
      .patch('/api/admin/products/rose-letter-lipstick')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({
        priceCentavos: 55000,
        active: false,
        version: adminProd.body.data.version,
      });
    expect(patchProd.status).toBe(200);

    const receiptRes = await sA.agent.get(`/api/me/orders/${refComplete}`);
    expect(receiptRes.status).toBe(200);
    expect(receiptRes.body.data.items[0].unitCentavos).toBe(39500);
    expect(receiptRes.body.data.items[0].name).toBe('Rose Letter Lipstick');

    // Inquiry submission & admin resolution
    const inqRes = await sA.agent
      .post('/api/inquiries')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', csrfA)
      .send({ name: 'Demo Student', email: 'guest@example.com', message: 'Testing classroom inquiry inbox flow.' });
    expect(inqRes.status).toBe(201);
    expect(inqRes.body.data.status).toBe('open');

    // Media upload: reject invalid bytes, accept valid PNG
    const badMedia = await admin.agent
      .post('/api/admin/media')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', admin.csrfToken)
      .field('alt', 'Not an image')
      .attach('file', Buffer.from('hello world not an image'), 'fake.jpg');
    expect(badMedia.status).toBe(415);

    const validPng = await sharp({
      create: { width: 32, height: 32, channels: 3, background: { r: 235, g: 203, b: 200 } },
    })
      .png()
      .toBuffer();

    const okMedia = await admin.agent
      .post('/api/admin/media')
      .set('Origin', ORIGIN)
      .set('X-CSRF-Token', admin.csrfToken)
      .field('alt', 'Blush swatch test')
      .attach('file', validPng, 'swatch.png');
    expect(okMedia.status).toBe(201);
    expect(okMedia.body.data.url).toMatch(/^\/api\/media\/[a-f0-9]{24}$/);

    const fetchedImg = await request(app).get(okMedia.body.data.url);
    expect(fetchedImg.status).toBe(200);
    expect(fetchedImg.headers['content-type']).toBe('image/webp');
    expect(fetchedImg.headers['x-content-type-options']).toBe('nosniff');
  });
});
