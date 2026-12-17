import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest, ApiClientError, type BannerItem, type PublicSettings } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { InputField, TextareaField } from '../../components/ui/Field';
import { ErrorState, Skeleton } from '../../components/ui/Feedback';
import { useToastStore } from '../../stores/useToastStore';

export function AdminContent() {
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const { data: settings, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: async () => (await apiRequest<PublicSettings>('/admin/settings')).data,
  });

  const [announcement, setAnnouncement] = useState('');
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactLocation, setContactLocation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!settings) return;
    setAnnouncement(settings.announcement);
    setBanners(settings.banners);
    setContactEmail(settings.contacts?.email ?? '');
    setContactPhone(settings.contacts?.phone ?? '');
    setContactLocation(settings.contacts?.location ?? '');
  }, [settings]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest('/admin/settings', {
        method: 'PATCH',
        body: {
          announcement: announcement.trim(),
          banners,
          contacts: {
            email: contactEmail.trim(),
            phone: contactPhone.trim(),
            location: contactLocation.trim(),
            socials: settings.contacts?.socials ?? [],
          },
          version: settings.version ?? 0,
        },
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin', 'settings'] }),
        qc.invalidateQueries({ queryKey: ['settings'] }),
      ]);
      pushToast({ tone: 'success', message: 'Storefront content updated.' });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save content.');
    } finally {
      setBusy(false);
    }
  }

  if (isLoading) return <Skeleton className="h-64 w-full rounded-[24px]" />;
  if (isError || !settings) return <ErrorState onRetry={() => void refetch()} />;

  return (
    <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
      <div className="glass-panel rounded-[24px] p-6 sm:p-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="label-eyebrow text-[var(--wine)]">Editorial publishing</span>
          <h1 className="m-0 mt-1 text-[34px] sm:text-[42px]">Store content &amp; banners</h1>
          <p className="m-0 mt-1 text-[14px] text-[var(--ink-muted)]">
            Customize homepage hero slides, internal links, and optional storefront contact details.
          </p>
        </div>
        <Button type="submit" size="sm" busy={busy} busyLabel="Saving…">
          Save storefront content
        </Button>
      </div>

      <section className="glass-panel rounded-[24px] p-6 space-y-4">
        <h2 className="m-0 font-display text-[26px]">Announcement copy</h2>
        <InputField
          label="Announcement message"
          required
          value={announcement}
          onChange={(e) => setAnnouncement(e.target.value)}
        />
      </section>

      <section className="space-y-4">
        <h2 className="m-0 font-display text-[28px]">Hero slides ({banners.length})</h2>
        {banners.map((b, idx) => (
          <div key={idx} className="glass-panel rounded-[24px] p-6 space-y-4">
            <span className="label-eyebrow text-[var(--wine)]">Slide 0{idx + 1}</span>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InputField
                label="Eyebrow"
                required
                value={b.eyebrow}
                onChange={(e) =>
                  setBanners((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, eyebrow: e.target.value } : item)),
                  )
                }
              />
              <InputField
                label="Heading"
                required
                value={b.heading}
                onChange={(e) =>
                  setBanners((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, heading: e.target.value } : item)),
                  )
                }
              />
              <InputField
                label="CTA label"
                required
                value={b.cta}
                onChange={(e) =>
                  setBanners((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, cta: e.target.value } : item)),
                  )
                }
              />
              <InputField
                label="Internal link (/shop or /product/...)"
                required
                value={b.href}
                onChange={(e) =>
                  setBanners((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, href: e.target.value } : item)),
                  )
                }
              />
              <InputField
                label="Image path"
                required
                value={b.image}
                onChange={(e) =>
                  setBanners((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, image: e.target.value } : item)),
                  )
                }
              />
              <InputField
                label="Image alt text"
                required
                value={b.alt}
                onChange={(e) =>
                  setBanners((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, alt: e.target.value } : item)),
                  )
                }
              />
            </div>
            <TextareaField
              label="Body copy"
              rows={2}
              required
              value={b.body}
              onChange={(e) =>
                setBanners((prev) =>
                  prev.map((item, i) => (i === idx ? { ...item, body: e.target.value } : item)),
                )
              }
            />
          </div>
        ))}
      </section>

      <section className="glass-panel rounded-[24px] p-6 space-y-4">
        <div>
          <h2 className="m-0 font-display text-[26px]">Public contact details (optional)</h2>
          <p className="m-0 mt-1 text-[13px] text-[var(--ink-muted)]">
            Leave blank to keep public contact info hidden on the Contact page.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <InputField label="Email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
          <InputField label="Phone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
          <InputField label="Location" value={contactLocation} onChange={(e) => setContactLocation(e.target.value)} />
        </div>
      </section>

      {error && (
        <p role="alert" className="m-0 text-[14px] text-[var(--error)]">
          {error}
        </p>
      )}

      <div className="flex justify-end">
        <Button type="submit" busy={busy} busyLabel="Saving content…">
          Save storefront content
        </Button>
      </div>
    </form>
  );
}
