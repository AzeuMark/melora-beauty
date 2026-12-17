import { useId } from 'react';
import { Check } from 'lucide-react';

interface CheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  error?: string;
}

export function CheckboxField({ label, checked, onChange, disabled, error }: CheckboxProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={id}
        className="inline-flex min-h-[44px] items-center gap-3 cursor-pointer select-none"
      >
        <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
          <input
            id={id}
            type="checkbox"
            checked={checked}
            disabled={disabled}
            onChange={(e) => onChange(e.target.checked)}
            className="peer absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none flex h-5 w-5 items-center justify-center rounded-[5px] border transition-colors peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--wine)] ${
              checked
                ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--ivory)]'
                : 'border-[var(--ink)] bg-[var(--paper)]'
            }`}
          >
            {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
          </span>
        </span>
        <span className="text-[15px] leading-snug text-[var(--ink)]">{label}</span>
      </label>
      {error && (
        <p role="alert" className="text-[13px] text-[var(--error)]">
          {error}
        </p>
      )}
    </div>
  );
}
