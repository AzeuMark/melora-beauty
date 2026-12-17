import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { useId } from 'react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectFieldProps {
  label: string;
  value: string;
  onValueChange: (val: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  className?: string;
}

export function SelectField({
  label,
  value,
  onValueChange,
  options,
  placeholder = 'Select an option',
  disabled = false,
  error,
  className = '',
}: SelectFieldProps) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-[13px] font-medium text-[var(--ink)]">
        {label}
      </label>
      <SelectPrimitive.Root value={value} onValueChange={onValueChange} disabled={disabled}>
        <SelectPrimitive.Trigger
          id={id}
          aria-label={label}
          className={`group flex min-h-[48px] w-full items-center justify-between gap-2 rounded-[12px] bg-[var(--paper)] px-4 text-left text-[15px] text-[var(--ink)] border cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
            error ? 'border-[var(--error)]' : 'border-[var(--rule-strong)] hover:border-[var(--ink)]'
          }`}
        >
          <SelectPrimitive.Value placeholder={placeholder} />
          <SelectPrimitive.Icon>
            <ChevronDown
              className="h-4 w-4 text-[var(--ink-muted)] transition-transform duration-150 group-data-[state=open]:rotate-180"
              aria-hidden="true"
            />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={6}
            className="z-50 max-h-[280px] w-[var(--radix-select-trigger-width)] overflow-y-auto rounded-[12px] border border-[var(--rule-strong)] bg-[var(--paper)] p-1.5 shadow-lg"
          >
            <SelectPrimitive.Viewport>
              {options.map((opt) => (
                <SelectPrimitive.Item
                  key={opt.value}
                  value={opt.value}
                  disabled={opt.disabled}
                  className="relative flex min-h-[40px] cursor-pointer select-none items-center justify-between rounded-[8px] px-3 py-2 text-[15px] text-[var(--ink)] outline-none data-[highlighted]:bg-[var(--blush-soft)] data-[disabled]:opacity-45 data-[disabled]:cursor-not-allowed"
                >
                  <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator>
                    <Check className="h-4 w-4 text-[var(--wine)]" aria-hidden="true" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
      {error && (
        <p role="alert" className="text-[13px] text-[var(--error)]">
          {error}
        </p>
      )}
    </div>
  );
}
