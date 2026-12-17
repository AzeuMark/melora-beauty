import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Upload } from 'lucide-react';
import { apiRequest, ApiClientError, type Category, type Product, type ProductVariant } from '../../lib/api';
import { formatPhp } from '../../lib/money';
import { resolveImageSrc } from '../../lib/images';
import { Button } from '../../components/ui/Button';
import { InputField, TextareaField } from '../../components/ui/Field';
import { CheckboxField } from '../../components/ui/Checkbox';
import { Modal } from '../../components/ui/Dialog';
import { ErrorState, Skeleton, StatusPill } from '../../components/ui/Feedback';
import { useToastStore } from '../../stores/useToastStore';

export function AdminProducts() {
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Product | null>(null);
  const [creating, setCreating] = useState(false);

  // Form state
  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('MÉLORA Beauty');
  const [category, setCategory] = useState('lips');
  const [kind, setKind] = useState('Lipstick');
  const [size, setSize] = useState('3.5 g');
  const [finish, setFinish] = useState('Satin');
  const [description, setDescription] = useState('');
  const [alt, setAlt] = useState('');
  const [pricePesos, setPricePesos] = useState('395');
  const [imagesText, setImagesText] = useState('/images/products/p01.jpg\n/images/showcase/pigment.jpg');
  const [featured, setFeatured] = useState(false);
  const [active, setActive] = useState(true);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [uploadAlt, setUploadAlt] = useState('');
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: catRes } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: async () => (await apiRequest<Category[]>('/admin/categories')).data,
  });

  const { data: prodRes, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'products', q],
    queryFn: async () =>
      apiRequest<Product[]>(`/admin/products?limit=50${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ''}`),
  });

  function openCreate() {
    setEditing(null);
    setCreating(true);
    setSlug('');
    setName('');
    setBrand('MÉLORA Beauty');
    setCategory(catRes?.[0]?.slug ?? 'lips');
    setKind('Lipstick');
    setSize('3.5 g');
    setFinish('Satin');
    setDescription('');
    setAlt('');
    setPricePesos('395');
    setImagesText('/images/products/p01.jpg');
    setFeatured(false);
    setActive(true);
    setVariants([{ sku: 'MB99-01', label: 'Rose', hex: '#b66865', stock: 10, active: true }]);
    setError(null);
  }

  function openEdit(p: Product) {
    setCreating(false);
    setEditing(p);
    setSlug(p.slug);
    setName(p.name);
    setBrand(p.brand);
    setCategory(p.category);
    setKind(p.kind);
    setSize(p.size);
    setFinish(p.finish);
    setDescription(p.description);
    setAlt(p.alt);
    setPricePesos(String(p.priceCentavos / 100));
    setImagesText(p.images.join('\n'));
    setFeatured(p.featured);
    setActive(p.active);
    setVariants(p.variants.map((v) => ({ ...v, active: v.active ?? true })));
    setError(null);
  }

  async function handleImageUpload(file: File) {
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('alt', uploadAlt.trim() || `${name || 'Product'} studio photograph`);
      const res = await apiRequest<{ url: string; alt: string }>('/admin/media', {
        method: 'POST',
        formData: fd,
      });
      setImagesText((prev) => [res.data.url, ...prev.split('\n').map((s) => s.trim()).filter(Boolean)].join('\n'));
      setUploadAlt('');
      pushToast({ tone: 'success', message: 'Image uploaded and prepended to gallery.' });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const priceCentavos = Math.round(Number(pricePesos) * 100);
    const images = imagesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (creating) {
        await apiRequest('/admin/products', {
          method: 'POST',
          body: {
            slug: slug.trim().toLowerCase(),
            name: name.trim(),
            brand: brand.trim(),
            category,
            kind: kind.trim(),
            size: size.trim(),
            finish: finish.trim(),
            description: description.trim(),
            alt: alt.trim(),
            priceCentavos,
            images,
            variants: variants.map((v) => ({
              sku: v.sku.trim(),
              label: v.label.trim(),
              hex: v.hex ? v.hex.trim() : null,
              stock: Number(v.stock),
              active: v.active ?? true,
            })),
            featured,
            active,
          },
        });
        pushToast({ tone: 'success', message: `Created product ${name}.` });
      } else if (editing) {
        await apiRequest(`/admin/products/${encodeURIComponent(editing.slug)}`, {
          method: 'PATCH',
          body: {
            name: name.trim(),
            brand: brand.trim(),
            category,
            kind: kind.trim(),
            size: size.trim(),
            finish: finish.trim(),
            description: description.trim(),
            alt: alt.trim(),
            priceCentavos,
            images,
            variants: variants.map((v) => ({
              sku: v.sku.trim(),
              label: v.label.trim(),
              hex: v.hex ? v.hex.trim() : null,
              active: v.active ?? true,
              ...(editing.variants.some((ov) => ov.sku === v.sku) ? {} : { stock: Number(v.stock) }),
            })),
            featured,
            active,
            version: editing.version ?? 0,
          },
        });
        pushToast({ tone: 'success', message: `Saved changes to ${name}.` });
      }

      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin', 'products'] }),
        qc.invalidateQueries({ queryKey: ['products'] }),
        qc.invalidateQueries({ queryKey: ['product'] }),
      ]);
      setCreating(false);
      setEditing(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save product.');
    } finally {
      setBusy(false);
    }
  }

  const products = prodRes?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-[24px] p-6 sm:p-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="label-eyebrow text-[var(--wine)]">Catalog management</span>
          <h1 className="m-0 mt-1 text-[34px] sm:text-[42px]">Products</h1>
          <p className="m-0 mt-1 text-[14px] text-[var(--ink-muted)]">
            Create, edit, feature, or archive catalog items. Use Inventory to adjust stock on existing SKUs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial sm:w-64">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search products"
              placeholder="Search product, brand, SKU…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="min-h-[44px] w-full rounded-full border border-[var(--rule-strong)] bg-[var(--ivory)] pl-10 pr-4 text-[14px] text-[var(--ink)]"
            />
          </div>
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New product
          </Button>
        </div>
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : isLoading ? (
        <Skeleton className="h-64 w-full rounded-[24px]" />
      ) : products.length === 0 ? (
        <div className="glass-panel rounded-[24px] p-10 text-center text-[15px] text-[var(--ink-muted)]">
          No products match your search.
        </div>
      ) : (
        <div className="glass-panel rounded-[24px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-[var(--rule)] bg-[var(--ivory)]/80 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">SKUs</th>
                  <th className="px-4 py-3.5 text-right">Price</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)]">
                {products.map((p) => (
                  <tr key={p.slug} className="hover:bg-[var(--blush-soft)]/35 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={resolveImageSrc(p.images[0])}
                          alt={p.alt}
                          className="h-14 w-12 rounded-[10px] object-cover bg-[var(--blush-soft)] border border-[var(--rule)] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="m-0 font-display text-[20px] leading-tight text-[var(--ink)] truncate">
                              {p.name}
                            </p>
                            {p.featured && (
                              <span className="rounded-full bg-[var(--blush-soft)] border border-[var(--rule)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--wine)] shrink-0">
                                Featured
                              </span>
                            )}
                          </div>
                          <p className="m-0 mt-0.5 text-[12px] text-[var(--ink-muted)]">
                            {p.brand} · {p.finish}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 capitalize text-[13px] text-[var(--ink)]">{p.category}</td>
                    <td className="px-4 py-3.5 tabular-nums text-[13px] text-[var(--ink-muted)]">
                      {p.variants.length} SKU{p.variants.length > 1 ? 's' : ''}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-[var(--ink)] whitespace-nowrap">
                      {formatPhp(p.priceCentavos)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusPill status={p.active ? 'active' : 'archived'} />
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <Button size="sm" variant="secondary" onClick={() => openEdit(p)}>
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={creating || Boolean(editing)}
        onOpenChange={(o) => {
          if (!o) {
            setCreating(false);
            setEditing(null);
          }
        }}
        title={creating ? 'New product' : `Edit ${editing?.name ?? ''}`}
      >
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              label="Slug (lowercase ASCII)"
              required
              disabled={!creating}
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="velvet-rose-balm"
            />
            <InputField label="Product name" required value={name} onChange={(e) => setName(e.target.value)} />
            <InputField label="Brand" required value={brand} onChange={(e) => setBrand(e.target.value)} />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="prod-cat" className="text-[13px] font-medium">
                Category
              </label>
              <select
                id="prod-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="min-h-[48px] rounded-[12px] border border-[var(--rule-strong)] bg-[var(--paper)] px-3 text-[15px]"
              >
                {(catRes ?? []).map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <InputField label="Kind / Type" required value={kind} onChange={(e) => setKind(e.target.value)} />
            <InputField label="Price (PHP)" type="number" step="0.01" required value={pricePesos} onChange={(e) => setPricePesos(e.target.value)} />
            <InputField label="Size" required value={size} onChange={(e) => setSize(e.target.value)} />
            <InputField label="Finish" required value={finish} onChange={(e) => setFinish(e.target.value)} />
          </div>

          <TextareaField label="Usage description" required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          <InputField label="Main image alt text" required value={alt} onChange={(e) => setAlt(e.target.value)} />

          {/* Image paths + Upload */}
          <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--paper)] p-4 space-y-3">
            <TextareaField
              label="Gallery image paths (one per line)"
              rows={2}
              value={imagesText}
              onChange={(e) => setImagesText(e.target.value)}
              help="Use /images/... paths or upload a JPEG/PNG/WebP below."
            />
            <div className="flex flex-wrap items-end gap-3">
              <InputField
                label="Upload alt text"
                value={uploadAlt}
                onChange={(e) => setUploadAlt(e.target.value)}
                placeholder="Describe uploaded photo"
                className="flex-1 min-w-[180px]"
              />
              <label className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[var(--rule-strong)] bg-[var(--ivory)] px-5 text-[14px] font-medium cursor-pointer hover:border-[var(--ink)]">
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>{uploading ? 'Uploading…' : 'Upload photo'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleImageUpload(file);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          {/* Variants editor */}
          <div className="space-y-3 rounded-[14px] border border-[var(--rule)] bg-[var(--paper)] p-4">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold">Variants (SKUs are immutable once saved)</span>
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    { sku: `MB-NEW-${prev.length + 1}`, label: 'New shade', hex: '#c88f91', stock: 5, active: true },
                  ])
                }
              >
                Add variant
              </Button>
            </div>
            {variants.map((v, idx) => {
              const isExisting = Boolean(editing?.variants.some((ov) => ov.sku === v.sku));
              return (
                <div key={`${v.sku}-${idx}`} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center border-t border-[var(--rule)] pt-2">
                  <input
                    aria-label="Variant SKU"
                    value={v.sku}
                    disabled={isExisting}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, sku: e.target.value } : item)),
                      )
                    }
                    className="min-h-[40px] rounded-[8px] border border-[var(--rule-strong)] px-2.5 text-[13px] disabled:bg-[var(--ivory)]"
                  />
                  <input
                    aria-label="Shade label"
                    value={v.label}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item)),
                      )
                    }
                    className="min-h-[40px] rounded-[8px] border border-[var(--rule-strong)] px-2.5 text-[13px]"
                  />
                  <input
                    aria-label="Hex color or blank"
                    placeholder="#RRGGBB"
                    value={v.hex ?? ''}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, hex: e.target.value.trim() || null } : item,
                        ),
                      )
                    }
                    className="min-h-[40px] rounded-[8px] border border-[var(--rule-strong)] px-2.5 text-[13px]"
                  />
                  <input
                    aria-label="Initial stock"
                    type="number"
                    min={0}
                    disabled={isExisting}
                    value={v.stock}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, stock: Math.max(0, Number(e.target.value)) } : item,
                        ),
                      )
                    }
                    className="min-h-[40px] rounded-[8px] border border-[var(--rule-strong)] px-2.5 text-[13px] disabled:bg-[var(--ivory)]"
                  />
                  <label className="inline-flex items-center gap-1.5 text-[12px]">
                    <input
                      type="checkbox"
                      checked={v.active ?? true}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, active: e.target.checked } : item)),
                        )
                      }
                    />
                    Active
                  </label>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-6">
            <CheckboxField label="Featured in The MÉLORA Edit" checked={featured} onChange={setFeatured} />
            <CheckboxField label="Active (visible in storefront)" checked={active} onChange={setActive} />
          </div>

          {error && (
            <p role="alert" className="m-0 text-[14px] text-[var(--error)]">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="secondary"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" busy={busy} busyLabel="Saving…">
              Save product
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
