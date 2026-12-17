import React, { useId } from 'react';
import { AlertCircle } from 'lucide-react';

interface BaseFieldProps {
  label: string;
  help?: string;
  error?: string;
  required?: boolean;
  id?: string;
  className?: string;
}

export interface InputFieldProps
  extends BaseFieldProps,
    Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> {}

export const InputField = React.forwardRef<HTMLInputElement, InputFieldProps>(
  ({ label, help, error, required, id, className = '', ...rest }, ref) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    const helpId = `${inputId}-help`;
    const errId = `${inputId}-err`;
    const describedBy = [help ? helpId : null, error ? errId : null].filter(Boolean).join(' ') || undefined;

    return (
      <div className={`flex flex-col gap-1.5 ${className}`}>
        <label htmlFor={inputId} className="text-[13px] font-medium text-[var(--ink)]">
          {label}
          {required && (
            <span className="text-[var(--wine)] ml-1" aria-hidden="true">
              *
            </span>
          )}
        </label>
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`min-h-[48px] w-full rounded-[12px] bg-[var(--paper)] px-4 text-[16px] text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70 border transition-colors ${
            error
              ? 'border-[var(--error)] focus:border-[var(--error)]'
              : 'border-[var(--rule-strong)] focus:border-[var(--ink)]'
          }`}
          {...rest}
        />
        {help && !error && (
          <p id={helpId} className="text-[13px] text-[var(--ink-muted)]">
            {help}
          </p>
        )}
        {error && (
          <p id={errId} role="alert" className="flex items-start gap-1.5 text-[13px] text-[var(--error)]">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  },
);
InputField.displayName = 'InputField';

export interface TextareaFieldProps
  extends BaseFieldProps,
    Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'className'> {}

export const TextareaField = React.forwardRef<HTMLTextAreaElement, TextareaFieldProps>(
  ({ label, help, error, required, id, className = '', rows = 4, ...rest }, ref) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    const helpId = `${inputId}-help`;
    const errId = `${inputId}-err`;
    const describedBy = [help ? helpId : null, error ? errId : null].filter(Boolean).join(' ') || undefined;

    return (
      <div className={`flex flex-col gap-1.5 ${className}`}>
        <label htmlFor={inputId} className="text-[13px] font-medium text-[var(--ink)]">
          {label}
          {required && (
            <span className="text-[var(--wine)] ml-1" aria-hidden="true">
              *
            </span>
          )}
        </label>
        <textarea
          ref={ref}
          id={inputId}
          rows={rows}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`w-full rounded-[12px] bg-[var(--paper)] px-4 py-3 text-[16px] text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70 border transition-colors ${
            error
              ? 'border-[var(--error)] focus:border-[var(--error)]'
              : 'border-[var(--rule-strong)] focus:border-[var(--ink)]'
          }`}
          {...rest}
        />
        {help && !error && (
          <p id={helpId} className="text-[13px] text-[var(--ink-muted)]">
            {help}
          </p>
        )}
        {error && (
          <p id={errId} role="alert" className="flex items-start gap-1.5 text-[13px] text-[var(--error)]">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  },
);
TextareaField.displayName = 'TextareaField';
