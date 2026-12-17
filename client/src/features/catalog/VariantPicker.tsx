import { Check } from 'lucide-react';
import type { ProductVariant } from '../../lib/api';
import { LOW_STOCK_THRESHOLD } from '../../lib/money';

interface VariantPickerProps {
  variants: ProductVariant[];
  selectedSku: string | null;
  onSelect: (variant: ProductVariant) => void;
  error?: string;
}

export function VariantPicker({ variants, selectedSku, onSelect, error }: VariantPickerProps) {
  const selected = variants.find((v) => v.sku === selectedSku) ?? null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[13px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
          {variants.length > 1 ? 'Select shade / finish' : 'Option'}
        </span>
        <span aria-live="polite" className="text-[14px] font-medium text-[var(--ink)]">
          {selected ? (
            <>
              {selected.label}
              {' · '}
              {selected.stock === 0 ? (
                <span className="text-[var(--error)]">Sold out</span>
              ) : selected.stock <= LOW_STOCK_THRESHOLD ? (
                <span className="text-[var(--wine)]">Low stock ({selected.stock} left)</span>
              ) : (
                <span className="text-[var(--success)]">{selected.stock} in stock</span>
              )}
            </>
          ) : (
            <span className="text-[var(--ink-muted)]">Choose an option</span>
          )}
        </span>
      </div>

      <div role="radiogroup" aria-label="Product shade or finish" className="flex flex-wrap gap-2.5">
        {variants.map((variant) => {
          const isSelected = variant.sku === selectedSku;
          const isSoldOut = variant.stock <= 0;

          return (
            <button
              key={variant.sku}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={`${variant.label}${isSoldOut ? ', Sold out' : `, ${variant.stock} in stock`}`}
              onClick={() => onSelect(variant)}
              className={`inline-flex min-h-[44px] items-center gap-2.5 rounded-full border px-3.5 py-2 text-[14px] transition-all cursor-pointer ${
                isSelected
                  ? 'border-[var(--ink)] bg-[var(--blush-soft)] shadow-[0_0_0_2px_var(--ink)]'
                  : 'border-[var(--rule-strong)] bg-[var(--paper)] hover:border-[var(--ink)]'
              } ${isSoldOut ? 'opacity-75' : ''}`}
            >
              {variant.hex && (
                <span
                  aria-hidden="true"
                  className="relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-black/15"
                  style={{ backgroundColor: variant.hex }}
                >
                  {isSoldOut && (
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="h-[2px] w-7 -rotate-45 bg-[var(--paper)] shadow-sm" />
                    </span>
                  )}
                  {isSelected && !isSoldOut && (
                    <Check className="h-3.5 w-3.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] stroke-[3]" />
                  )}
                </span>
              )}
              <span className="text-[var(--ink)] font-medium">{variant.label}</span>
              {isSoldOut && (
                <span className="text-[11px] uppercase tracking-wider text-[var(--error)] font-semibold">
                  Sold out
                </span>
              )}
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="text-[13px] text-[var(--error)] font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
