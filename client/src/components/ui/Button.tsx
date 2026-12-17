import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
  size?: 'md' | 'sm' | 'icon';
  busy?: boolean;
  busyLabel?: string;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      busy = false,
      busyLabel,
      disabled,
      className = '',
      children,
      type = 'button',
      ...rest
    },
    ref,
  ) => {
    const isDisabled = disabled || busy;

    const base =
      'inline-flex items-center justify-center gap-2 font-medium transition-all duration-[160ms] select-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 active:translate-y-px';

    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary:
        'btn-primary-contrast rounded-full bg-[var(--ink)] text-[var(--ivory)] hover:bg-[var(--wine)] border border-transparent',
      secondary:
        'rounded-full bg-transparent text-[var(--ink)] border border-[var(--rule-strong)] hover:bg-[var(--paper)] hover:border-[var(--ink)]',
      quiet:
        'rounded-full bg-transparent text-[var(--wine)] underline underline-offset-4 hover:text-[var(--ink)] px-2',
      danger:
        'rounded-full bg-[var(--error)] text-white hover:opacity-90 border border-transparent',
    };

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      md: 'min-h-[48px] px-7 text-[15px]',
      sm: 'min-h-[40px] px-5 text-[14px]',
      icon: 'min-h-[44px] min-w-[44px] p-0 rounded-full',
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={busy || undefined}
        className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
        {...rest}
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
        <span className="inline-flex items-center justify-center gap-2 whitespace-nowrap">
          {busy && busyLabel ? busyLabel : children}
        </span>
      </button>
    );
  },
);

Button.displayName = 'Button';
