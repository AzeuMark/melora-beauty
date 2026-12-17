import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';

interface StepperProps {
  value: number;
  min?: number;
  max: number;
  onChange: (next: number) => void;
  label?: string;
  disabled?: boolean;
}

export function QuantityStepper({
  value,
  min = 1,
  max,
  onChange,
  label = 'Quantity',
  disabled = false,
}: StepperProps) {
  const [announcement, setAnnouncement] = useState('');
  const clampedMax = Math.max(min, max);

  function update(next: number) {
    if (next <= min) {
      onChange(min);
      setAnnouncement(`${label} set to minimum ${min}.`);
    } else if (next >= clampedMax) {
      onChange(clampedMax);
      setAnnouncement(`${label} set to maximum ${clampedMax}.`);
    } else {
      onChange(next);
      setAnnouncement(`${label} set to ${next}.`);
    }
  }

  return (
    <div className="inline-flex flex-col">
      <div
        role="group"
        aria-label={label}
        className="inline-flex h-[44px] items-center rounded-full border border-[var(--rule-strong)] bg-[var(--paper)] overflow-hidden"
      >
        <button
          type="button"
          disabled={disabled || value <= min}
          aria-label={`Decrease ${label.toLowerCase()}`}
          onClick={() => update(value - 1)}
          className="flex h-full w-11 items-center justify-center text-[var(--ink)] hover:bg-[var(--blush-soft)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <input
          type="number"
          inputMode="numeric"
          aria-label={label}
          min={min}
          max={clampedMax}
          value={value}
          disabled={disabled}
          onChange={(e) => {
            const parsed = Number.parseInt(e.target.value, 10);
            if (!Number.isNaN(parsed)) update(parsed);
          }}
          className="w-11 bg-transparent text-center text-[15px] font-medium text-[var(--ink)] tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button
          type="button"
          disabled={disabled || value >= clampedMax}
          aria-label={`Increase ${label.toLowerCase()}`}
          onClick={() => update(value + 1)}
          className="flex h-full w-11 items-center justify-center text-[var(--ink)] hover:bg-[var(--blush-soft)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
