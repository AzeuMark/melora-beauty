import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { apiRequest, ApiClientError } from '../../lib/api';
import { formatDateManila } from '../../lib/money';
import { Button } from '../../components/ui/Button';
import { ErrorState, Skeleton, StatusPill } from '../../components/ui/Feedback';
import { useToastStore } from '../../stores/useToastStore';

interface InquiryRow {
  id: string;
  reference: string;
  name: string;
  email: string;
  message: string;
  status: 'open' | 'resolved';
  version: number;
  createdAt: string;
}

interface ReviewRow {
  id: string;
  productSlug: string;
  authorName: string;
  rating: number;
  text: string;
  status: 'pending' | 'approved' | 'rejected';
  version: number;
  createdAt: string;
}

interface AuditRow {
  id: string;
  action: string;
  target: string;
  reason: string | null;
  changes: Record<string, unknown> | null;
  createdAt: string;
}

export function AdminInboxReviewsAudit({ tab }: { tab: 'inquiries' | 'reviews' | 'audit' }) {
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [busyId, setBusyId] = useState<string | null>(null);

  const inquiriesQ = useQuery({
    queryKey: ['admin', 'inquiries'],
    queryFn: async () => (await apiRequest<InquiryRow[]>('/admin/inquiries?limit=50')).data,
    enabled: tab === 'inquiries',
  });

  const reviewsQ = useQuery({
    queryKey: ['admin', 'reviews'],
    queryFn: async () => (await apiRequest<ReviewRow[]>('/admin/reviews?limit=50')).data,
    enabled: tab === 'reviews',
  });

  const auditQ = useQuery({
    queryKey: ['admin', 'audit'],
    queryFn: async () => (await apiRequest<AuditRow[]>('/admin/audit?limit=40')).data,
    enabled: tab === 'audit',
  });

  if (tab === 'inquiries') {
    const rows = inquiriesQ.data ?? [];
    return (
      <div className="space-y-6">
        <div className="glass-panel rounded-[24px] p-6 sm:p-7">
          <span className="label-eyebrow text-[var(--wine)]">Customer care</span>
          <h1 className="m-0 mt-1 text-[34px] sm:text-[42px]">Inquiry inbox</h1>
          <p className="m-0 mt-1 text-[14px] text-[var(--ink-muted)]">
            Review incoming customer questions and track resolution status.
          </p>
        </div>

        {inquiriesQ.isError ? (
          <ErrorState onRetry={() => void inquiriesQ.refetch()} />
        ) : inquiriesQ.isLoading ? (
          <Skeleton className="h-48 w-full rounded-[24px]" />
        ) : rows.length === 0 ? (
          <div className="glass-panel rounded-[24px] p-10 text-center text-[var(--ink-muted)]">
            No customer inquiries yet.
          </div>
        ) : (
          <div className="space-y-4">
            {rows.map((inq) => (
              <div key={inq.id} className="glass-panel rounded-[22px] p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--rule)] pb-3">
                  <div>
                    <span className="font-mono text-[13px] font-semibold text-[var(--wine)]">
                      {inq.reference}
                    </span>
                    <p className="m-0 mt-0.5 text-[13px] text-[var(--ink-muted)]">
                      <strong className="text-[var(--ink)]">{inq.name}</strong> ({inq.email}) ·{' '}
                      {formatDateManila(inq.createdAt)}
                    </p>
                  </div>
                  <StatusPill status={inq.status} />
                </div>
                <p className="m-0 text-[15px] leading-relaxed text-[var(--ink)]">{inq.message}</p>
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    variant="secondary"
                    busy={busyId === inq.id}
                    onClick={async () => {
                      setBusyId(inq.id);
                      try {
                        const nextStatus = inq.status === 'open' ? 'resolved' : 'open';
                        await apiRequest(`/admin/inquiries/${inq.id}`, {
                          method: 'PATCH',
                          body: { status: nextStatus, version: inq.version },
                        });
                        await Promise.all([
                          qc.invalidateQueries({ queryKey: ['admin', 'inquiries'] }),
                          qc.invalidateQueries({ queryKey: ['admin', 'metrics-badges'] }),
                        ]);
                        pushToast({ tone: 'success', message: `Inquiry ${inq.reference} marked ${nextStatus}.` });
                      } catch (err) {
                        pushToast({
                          tone: 'error',
                          message: err instanceof ApiClientError ? err.message : 'Update failed.',
                        });
                      } finally {
                        setBusyId(null);
                      }
                    }}
                  >
                    {inq.status === 'open' ? 'Mark resolved' : 'Reopen'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (tab === 'reviews') {
    const rows = reviewsQ.data ?? [];
    return (
      <div className="space-y-6">
        <div className="glass-panel rounded-[24px] p-6 sm:p-7">
          <span className="label-eyebrow text-[var(--wine)]">Community feedback</span>
          <h1 className="m-0 mt-1 text-[34px] sm:text-[42px]">Review moderation</h1>
          <p className="m-0 mt-1 text-[14px] text-[var(--ink-muted)]">
            Approve verified product reviews to publish them on storefront product pages.
          </p>
        </div>

        {reviewsQ.isError ? (
          <ErrorState onRetry={() => void reviewsQ.refetch()} />
        ) : reviewsQ.isLoading ? (
          <Skeleton className="h-48 w-full rounded-[24px]" />
        ) : rows.length === 0 ? (
          <div className="glass-panel rounded-[24px] p-10 text-center text-[var(--ink-muted)]">
            No submitted reviews yet.
          </div>
        ) : (
          <div className="space-y-4">
            {rows.map((rev) => (
              <div key={rev.id} className="glass-panel rounded-[22px] p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--rule)] pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-semibold text-[var(--ink)]">{rev.productSlug}</span>
                      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`h-3.5 w-3.5 ${
                              n <= rev.rating
                                ? 'fill-[var(--gold)] text-[var(--gold)]'
                                : 'text-[var(--rule-strong)]'
                            }`}
                          />
                        ))}
                      </span>
                      <span className="text-[12px] font-semibold text-[var(--wine)]">{rev.rating}/5</span>
                    </div>
                    <p className="m-0 mt-0.5 text-[13px] text-[var(--ink-muted)]">
                      by {rev.authorName} · {formatDateManila(rev.createdAt)}
                    </p>
                  </div>
                  <StatusPill status={rev.status} />
                </div>
                <p className="m-0 text-[15px] leading-relaxed text-[var(--ink)]">{rev.text}</p>
                <div className="flex flex-wrap justify-end gap-2">
                  {rev.status !== 'approved' && (
                    <Button
                      size="sm"
                      busy={busyId === rev.id}
                      onClick={async () => {
                        setBusyId(rev.id);
                        try {
                          await apiRequest(`/admin/reviews/${rev.id}`, {
                            method: 'PATCH',
                            body: { status: 'approved', version: rev.version },
                          });
                          await Promise.all([
                            qc.invalidateQueries({ queryKey: ['admin', 'reviews'] }),
                            qc.invalidateQueries({ queryKey: ['admin', 'metrics-badges'] }),
                            qc.invalidateQueries({ queryKey: ['product-reviews'] }),
                          ]);
                          pushToast({ tone: 'success', message: 'Review approved and published.' });
                        } finally {
                          setBusyId(null);
                        }
                      }}
                    >
                      Approve
                    </Button>
                  )}
                  {rev.status !== 'rejected' && (
                    <Button
                      size="sm"
                      variant="danger"
                      busy={busyId === rev.id}
                      onClick={async () => {
                        setBusyId(rev.id);
                        try {
                          await apiRequest(`/admin/reviews/${rev.id}`, {
                            method: 'PATCH',
                            body: { status: 'rejected', version: rev.version },
                          });
                          await Promise.all([
                            qc.invalidateQueries({ queryKey: ['admin', 'reviews'] }),
                            qc.invalidateQueries({ queryKey: ['admin', 'metrics-badges'] }),
                            qc.invalidateQueries({ queryKey: ['product-reviews'] }),
                          ]);
                          pushToast({ message: 'Review rejected.' });
                        } finally {
                          setBusyId(null);
                        }
                      }}
                    >
                      Reject
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const entries = auditQ.data ?? [];
  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-[24px] p-6 sm:p-7">
        <span className="label-eyebrow text-[var(--wine)]">Activity log</span>
        <h1 className="m-0 mt-1 text-[34px] sm:text-[42px]">Audit history</h1>
        <p className="m-0 mt-1 text-[14px] text-[var(--ink-muted)]">
          Append-only record of administrator actions across orders, inventory, and store settings.
        </p>
      </div>

      {auditQ.isError ? (
        <ErrorState onRetry={() => void auditQ.refetch()} />
      ) : auditQ.isLoading ? (
        <Skeleton className="h-48 w-full rounded-[24px]" />
      ) : entries.length === 0 ? (
        <div className="glass-panel rounded-[24px] p-10 text-center text-[var(--ink-muted)]">
          No administrator changes recorded yet.
        </div>
      ) : (
        <div className="glass-panel rounded-[24px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[var(--rule)] bg-[var(--ivory)]/80 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  <th className="px-5 py-3.5">Action</th>
                  <th className="px-4 py-3.5">Target</th>
                  <th className="px-4 py-3.5">Reason</th>
                  <th className="px-5 py-3.5 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)]">
                {entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[var(--blush-soft)]/35 transition-colors">
                    <td className="px-5 py-3.5 font-mono text-[12px] font-semibold text-[var(--wine)] whitespace-nowrap">
                      {entry.action}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[12px] text-[var(--ink)]">{entry.target}</td>
                    <td className="px-4 py-3.5 text-[var(--ink-muted)]">{entry.reason ?? '—'}</td>
                    <td className="px-5 py-3.5 text-right text-[var(--ink-muted)] whitespace-nowrap">
                      {formatDateManila(entry.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
