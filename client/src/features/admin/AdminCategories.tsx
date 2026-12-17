import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { apiRequest, ApiClientError, type Category } from '../../lib/api';
import { resolveImageSrc } from '../../lib/images';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Field';
import { CheckboxField } from '../../components/ui/Checkbox';
import { Modal } from '../../components/ui/Dialog';
import { ErrorState, Skeleton, StatusPill } from '../../components/ui/Feedback';
import { useToastStore } from '../../stores/useToastStore';

export function AdminCategories() {
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const [editing, setEditing] = useState<Category | null>(null);
  const [creating, setCreating] = useState(false);
  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');
  const [image, setImage] = useState('/images/categories/lips.jpg');
  const [sort, setSort] = useState('6');
  const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: categories = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: async () => (await apiRequest<Category[]>('/admin/categories')).data,
  });

  function openCreate() {
    setEditing(null);
    setCreating(true);
    setSlug('');
    setName('');
    setImage('/images/categories/lips.jpg');
    setSort(String(categories.length + 1));
    setActive(true);
    setError(null);
  }

  function openEdit(cat: Category) {
    setCreating(false);
    setEditing(cat);
    setSlug(cat.slug);
    setName(cat.name);
    setImage(cat.image);
    setSort(String(cat.sort));
    setActive(cat.active);
    setError(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (creating) {
        await apiRequest('/admin/categories', {
          method: 'POST',
          body: { slug: slug.trim().toLowerCase(), name: name.trim(), image: image.trim(), sort: Number(sort), active },
        });
        pushToast({ tone: 'success', message: `Category ${name} created.` });
      } else if (editing) {
        await apiRequest(`/admin/categories/${encodeURIComponent(editing.slug)}`, {
          method: 'PATCH',
          body: { name: name.trim(), image: image.trim(), sort: Number(sort), active, version: editing.version ?? 0 },
        });
        pushToast({ tone: 'success', message: `Category ${name} saved.` });
      }
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin', 'categories'] }),
        qc.invalidateQueries({ queryKey: ['categories'] }),
      ]);
      setCreating(false);
      setEditing(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save category.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-[24px] p-6 sm:p-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="label-eyebrow text-[var(--wine)]">Store taxonomy</span>
          <h1 className="m-0 mt-1 text-[34px] sm:text-[42px]">Categories</h1>
          <p className="m-0 mt-1 text-[14px] text-[var(--ink-muted)]">
            Categories with active products cannot be archived until those products are reassigned or archived.
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New category
        </Button>
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : isLoading ? (
        <Skeleton className="h-48 w-full rounded-[24px]" />
      ) : (
        <div className="glass-panel rounded-[24px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-[var(--rule)] bg-[var(--ivory)]/80 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Slug</th>
                  <th className="px-4 py-3.5">Sort</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)]">
                {categories.map((c) => (
                  <tr key={c.slug} className="hover:bg-[var(--blush-soft)]/35 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3.5">
                        <img
                          src={resolveImageSrc(c.image)}
                          alt={c.name}
                          className="h-12 w-12 rounded-[10px] object-cover bg-[var(--blush-soft)] border border-[var(--rule)] shrink-0"
                        />
                        <span className="font-display text-[22px] text-[var(--ink)]">{c.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[12px] text-[var(--ink-muted)]">{c.slug}</td>
                    <td className="px-4 py-3.5 tabular-nums text-[var(--ink-muted)]">{c.sort}</td>
                    <td className="px-4 py-3.5">
                      <StatusPill status={c.active ? 'active' : 'archived'} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button size="sm" variant="secondary" onClick={() => openEdit(c)}>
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
        title={creating ? 'New category' : `Edit ${editing?.name ?? ''}`}
        maxWidthClass="max-w-[520px]"
      >
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <InputField label="Slug" required disabled={!creating} value={slug} onChange={(e) => setSlug(e.target.value)} />
          <InputField label="Display name" required value={name} onChange={(e) => setName(e.target.value)} />
          <InputField label="Image path" required value={image} onChange={(e) => setImage(e.target.value)} />
          <InputField label="Sort order" type="number" min={0} required value={sort} onChange={(e) => setSort(e.target.value)} />
          <CheckboxField label="Active" checked={active} onChange={setActive} />
          {error && (
            <p role="alert" className="m-0 text-[14px] text-[var(--error)]">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => { setCreating(false); setEditing(null); }}>
              Cancel
            </Button>
            <Button type="submit" busy={busy} busyLabel="Saving…">
              Save category
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
