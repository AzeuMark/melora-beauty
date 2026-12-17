import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Tag } from 'lucide-react';
import { apiRequest, ApiClientError } from '../../lib/api';
import { formatPhp } from '../../lib/money';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Field';
import { CheckboxField } from '../../components/ui/Checkbox';
import { Modal } from '../../components/ui/Dialog';
import { ErrorState, Skeleton, StatusPill } from '../../components/ui/Feedback';
import { useToastStore } from '../../stores/useToastStore';

interface VoucherRow {
  code: string;
  kind: 'percent' | 'fixed';
  value: number;
  minCentavos: number;
  capCentavos: number;
  active: boolean;
  version: number;
}

export function AdminVouchers() {
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<VoucherRow | null>(null);
  const [code, setCode] = useState('');
  const [kind, setKind] = useState<'percent' | 'fixed'>('fixed');
  const [value, setValue] = useState('50');
  const [minPesos, setMinPesos] = useState('500');
  const [capPesos, setCapPesos] = useState('50');
  const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: vouchers = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'vouchers'],
    queryFn: async () => (await apiRequest<VoucherRow[]>('/admin/vouchers')).data,
  });

  function openCreate() {
    setEditing(null);
    setCreating(true);
    setCode('');
    setKind('fixed');
    setValue('50');
    setMinPesos('500');
    setCapPesos('50');
    setActive(true);
    setError(null);
  }

  function openEdit(v: VoucherRow) {
    setCreating(false);
    setEditing(v);
    setCode(v.code);
    setKind(v.kind);
    setValue(v.kind === 'percent' ? String(v.value) : String(v.value / 100));
    setMinPesos(String(v.minCentavos / 100));
    setCapPesos(String(v.capCentavos / 100));
    setActive(v.active);
    setError(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const parsedValue = kind === 'percent' ? Math.round(Number(value)) : Math.round(Number(value) * 100);
    const minCentavos = Math.round(Number(minPesos) * 100);
    const capCentavos = Math.round(Number(capPesos) * 100);

    try {
      if (creating) {
        await apiRequest('/admin/vouchers', {
          method: 'POST',
          body: { code: code.trim().toUpperCase(), kind, value: parsedValue, minCentavos, capCentavos, active },
        });
        pushToast({ tone: 'success', message: `Voucher ${code.toUpperCase()} created.` });
      } else if (editing) {
        await apiRequest(`/admin/vouchers/${encodeURIComponent(editing.code)}`, {
          method: 'PATCH',
          body: { kind, value: parsedValue, minCentavos, capCentavos, active, version: editing.version },
        });
        pushToast({ tone: 'success', message: `Voucher ${editing.code} updated.` });
      }
      await qc.invalidateQueries({ queryKey: ['admin', 'vouchers'] });
      setCreating(false);
      setEditing(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save voucher.');
    } finally {
      setBusy(false);
    }
  }

  const sampleSub = 120000;
  const minC = Math.round((Number(minPesos) || 0) * 100);
  const capC = Math.round((Number(capPesos) || 0) * 100);
  const rawDisc =
    kind === 'percent' ? Math.floor((sampleSub * (Number(value) || 0)) / 100) : Math.round((Number(value) || 0) * 100);
  const previewDisc = sampleSub >= minC ? Math.min(rawDisc, capC, sampleSub) : 0;

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-[24px] p-6 sm:p-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="label-eyebrow text-[var(--wine)]">Promotions</span>
          <h1 className="m-0 mt-1 text-[34px] sm:text-[42px]">Vouchers</h1>
          <p className="m-0 mt-1 text-[14px] text-[var(--ink-muted)]">
            Manage store promo codes, minimum spend thresholds, and discount caps.
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New voucher
        </Button>
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : isLoading ? (
        <Skeleton className="h-48 w-full rounded-[24px]" />
      ) : (
        <div className="glass-panel rounded-[24px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-[var(--rule)] bg-[var(--ivory)]/80 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  <th className="px-5 py-3.5">Code</th>
                  <th className="px-4 py-3.5">Discount</th>
                  <th className="px-4 py-3.5">Minimum</th>
                  <th className="px-4 py-3.5">Cap</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)]">
                {vouchers.map((v) => (
                  <tr key={v.code} className="hover:bg-[var(--blush-soft)]/35 transition-colors">
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rule-strong)] bg-[var(--ivory)] px-3 py-1 font-mono text-[13px] font-semibold text-[var(--wine)]">
                        <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                        {v.code}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-medium text-[var(--ink)]">
                      {v.kind === 'percent' ? `${v.value}% off` : `${formatPhp(v.value)} off`}
                    </td>
                    <td className="px-4 py-4 tabular-nums text-[var(--ink-muted)]">
                      {formatPhp(v.minCentavos)}
                    </td>
                    <td className="px-4 py-4 tabular-nums text-[var(--ink-muted)]">
                      {formatPhp(v.capCentavos)}
                    </td>
                    <td className="px-4 py-4">
                      <StatusPill status={v.active ? 'active' : 'archived'} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Button size="sm" variant="secondary" onClick={() => openEdit(v)}>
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
        title={creating ? 'New voucher' : `Edit ${editing?.code ?? ''}`}
        maxWidthClass="max-w-[500px]"
      >
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <InputField label="Code" required disabled={!creating} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ROSE15" />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="v-kind" className="text-[13px] font-medium">
              Discount type
            </label>
            <select
              id="v-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value as 'percent' | 'fixed')}
              className="min-h-[48px] rounded-[12px] border border-[var(--rule-strong)] bg-[var(--paper)] px-3 text-[15px]"
            >
              <option value="fixed">Fixed PHP amount</option>
              <option value="percent">Percentage (1–100%)</option>
            </select>
          </div>
          <InputField
            label={kind === 'percent' ? 'Percent value (1–100)' : 'Fixed discount (PHP)'}
            type="number"
            min={1}
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Min subtotal (PHP)" type="number" min={0} required value={minPesos} onChange={(e) => setMinPesos(e.target.value)} />
            <InputField label="Max cap (PHP)" type="number" min={1} required value={capPesos} onChange={(e) => setCapPesos(e.target.value)} />
          </div>

          <div className="rounded-[14px] bg-[var(--ivory)] border border-[var(--rule)] p-3.5 text-[13px]">
            Sample on a <strong>₱1,200</strong> bag:{' '}
            {sampleSub >= minC
              ? `Saves ${formatPhp(previewDisc)} → ${formatPhp(sampleSub - previewDisc)} before shipping.`
              : `Below minimum (${formatPhp(minC)}).`}
          </div>

          <CheckboxField label="Active" checked={active} onChange={setActive} />
          {error && <p role="alert" className="m-0 text-[13px] text-[var(--error)]">{error}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => { setCreating(false); setEditing(null); }}>Cancel</Button>
            <Button type="submit" busy={busy} busyLabel="Saving…">Save voucher</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
