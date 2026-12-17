/**
 * Node equivalent of resources/verify-kit.py.
 * Validates seed JSON integrity, SKU uniqueness, category references, local images,
 * image credits, and team credit without external packages.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function readJson(name) {
  const filePath = path.join(root, 'server', 'seeds', `${name}.json`);
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function check(ok, message) {
  if (!ok) {
    throw new Error(`Kit verification failed: ${message}`);
  }
}

function listJpgs(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listJpgs(full));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.jpg')) {
      results.push(full);
    }
  }
  return results;
}

const products = readJson('products');
const categories = readJson('categories');
const vouchers = readJson('vouchers');

const catSlugs = new Set(categories.map((c) => c.slug));
const prodSlugs = new Set(products.map((p) => p.slug));
check(products.length === 24 && prodSlugs.size === 24, 'Expected 24 unique product slugs');
check(categories.length === 5 && catSlugs.size === 5, 'Expected 5 unique categories');
check(products.filter((p) => p.featured).length === 8, 'Expected 8 featured products');

const voucherCodes = new Set(vouchers.map((v) => v.code));
check(
  voucherCodes.size === 2 && voucherCodes.has('GLOW10') && voucherCodes.has('PETAL50'),
  'Expected GLOW10 and PETAL50 vouchers',
);

const skus = [];
const imagePaths = categories.map((c) => c.image);
const hexRe = /^#[0-9a-fA-F]{6}$/;

for (const p of products) {
  check(catSlugs.has(p.category), `Unknown category for ${p.slug}`);
  check(Number.isInteger(p.priceCentavos) && p.priceCentavos > 0, `Invalid price for ${p.slug}`);
  check(Array.isArray(p.variants) && p.variants.length > 0, `Missing variants for ${p.slug}`);
  check(Array.isArray(p.images) && p.images.length > 0, `Missing images for ${p.slug}`);
  imagePaths.push(...p.images);
  for (const v of p.variants) {
    check(Number.isInteger(v.stock) && v.stock >= 0, `Invalid stock for ${v.sku}`);
    check(v.hex === null || hexRe.test(v.hex), `Invalid hex color for ${v.sku}`);
    skus.push(v.sku);
  }
}

check(skus.length === 49 && new Set(skus).size === 49, `Expected 49 unique SKUs, got ${skus.length}`);

for (const rel of imagePaths) {
  const full = path.join(root, 'client', 'public', rel.replace(/^\/+/, ''));
  check(fs.existsSync(full) && fs.statSync(full).isFile(), `Missing referenced image: ${rel}`);
}

const imagesRoot = path.join(root, 'client', 'public', 'images');
const credits = fs.readFileSync(path.join(root, 'resources', 'image-sources.md'), 'utf8');
const photos = listJpgs(imagesRoot);
check(photos.length === 40, `Expected 40 JPG photos, found ${photos.length}`);

for (const photo of photos) {
  const relPosix = path.relative(imagesRoot, photo).split(path.sep).join('/');
  check(credits.includes(relPosix), `Missing credit for ${relPosix}`);
  const buf = Buffer.alloc(2);
  const fd = fs.openSync(photo, 'r');
  try {
    fs.readSync(fd, buf, 0, 2, 0);
  } finally {
    fs.closeSync(fd);
  }
  check(buf[0] === 0xff && buf[1] === 0xd8, `Invalid JPEG header for ${relPosix}`);
}

const previewHtml = fs.readFileSync(path.join(root, 'PREVIEW.html'), 'utf8');
check(previewHtml.includes('Jen B. Opeso and Groupmates'), 'Missing team credit in PREVIEW.html');

console.log('PASS: 24 products, 49 SKUs, 5 categories, 2 vouchers, 40 credited images and team credit.');
