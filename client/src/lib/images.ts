export const FALLBACK_IMAGE = '/images/showcase/cream.jpg';

export function resolveImageSrc(src?: string | null): string {
  if (!src || typeof src !== 'string') return FALLBACK_IMAGE;
  if (src.startsWith('/images/') || src.startsWith('/api/media/') || src.startsWith('https://res.cloudinary.com/')) {
    return src;
  }
  return FALLBACK_IMAGE;
}

export function getGalleryAlt(productName: string, productAlt: string, index: number): string {
  if (index === 0) return productAlt || `${productName} illustrative product photograph`;
  return `${productName} texture and finish study`;
}
