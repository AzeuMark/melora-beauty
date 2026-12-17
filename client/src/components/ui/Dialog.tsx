import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import React from 'react';

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
  hideTitle?: boolean;
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  maxWidthClass = 'max-w-[880px]',
  hideTitle = false,
}: ModalProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#271510]/55 backdrop-blur-[2px] animate-fade" />
        <DialogPrimitive.Content
          className={`fixed left-1/2 top-1/2 z-50 w-[min(94vw,880px)] ${maxWidthClass} max-h-[90dvh] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[20px] bg-[var(--ivory)] text-[var(--ink)] shadow-2xl border border-[var(--rule)] focus:outline-none`}
        >
          <div
            className={`flex items-start justify-between gap-4 px-6 pt-6 ${
              hideTitle ? 'pb-0' : 'pb-4 border-b border-[var(--rule)]'
            }`}
          >
            <div className={hideTitle ? 'sr-only' : ''}>
              <DialogPrimitive.Title className="font-display text-[28px] leading-tight text-[var(--ink)]">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="mt-1 text-[14px] text-[var(--ink-muted)]">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label="Close dialog"
              className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--rule-strong)] bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--blush-soft)] cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>
          <div className="p-6">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  side?: 'right' | 'left';
  children: React.ReactNode;
}

export function Drawer({ open, onOpenChange, title, side = 'right', children }: DrawerProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#271510]/50 animate-fade" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className={`fixed top-0 bottom-0 z-50 flex w-[min(440px,100vw)] flex-col bg-[var(--paper)] text-[var(--ink)] shadow-2xl focus:outline-none ${
            side === 'right'
              ? 'right-0 animate-drawer-right border-l border-[var(--rule)]'
              : 'left-0 animate-drawer-left border-r border-[var(--rule)]'
          }`}
        >
          <div className="flex items-center justify-between border-b border-[var(--rule)] px-6 py-4">
            <DialogPrimitive.Title className="font-display text-[26px] text-[var(--ink)]">
              {title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Close
              aria-label={`Close ${title.toLowerCase()}`}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--rule-strong)] bg-[var(--ivory)] text-[var(--ink)] hover:bg-[var(--blush-soft)] cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
