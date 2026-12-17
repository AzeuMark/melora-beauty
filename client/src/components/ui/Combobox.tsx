import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, AlertCircle } from 'lucide-react';

interface ComboboxProps {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  allowOther?: boolean;
  otherLabel?: string;
  error?: string;
  help?: string;
}

const OTHER_SENTINEL = '__OTHER__';

export function LocationCombobox({
  label,
  options,
  value,
  onChange,
  placeholder = 'Choose or search…',
  disabled = false,
  required = false,
  allowOther = true,
  otherLabel = 'Other (type manually)',
  error,
  help,
}: ComboboxProps) {
  const id = useId();
  const listId = `${id}-listbox`;
  const containerRef = useRef<HTMLDivElement>(null);

  const isPreset = options.some((o) => o === value);
  const [manualMode, setManualMode] = useState(Boolean(value && !isPreset));
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!value) {
      setManualMode(false);
    } else if (options.includes(value)) {
      setManualMode(false);
    }
  }, [value, options]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const filtered = options.filter((opt) => opt.toLowerCase().includes(query.trim().toLowerCase()));
  const displayed = allowOther ? [...filtered, OTHER_SENTINEL] : filtered;

  function chooseOption(opt: string) {
    if (opt === OTHER_SENTINEL) {
      setManualMode(true);
      onChange('');
      setOpen(false);
      setQuery('');
      return;
    }
    setManualMode(false);
    onChange(opt);
    setOpen(false);
    setQuery('');
  }

  return (
    <div ref={containerRef} className="relative flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-medium text-[var(--ink)]">
          {label}
          {required && <span className="text-[var(--wine)] ml-1">*</span>}
        </label>
        {manualMode && options.length > 0 && (
          <button
            type="button"
            className="text-[12px] text-[var(--wine)] underline underline-offset-4"
            onClick={() => {
              setManualMode(false);
              onChange('');
            }}
          >
            Choose from presets
          </button>
        )}
      </div>

      {manualMode ? (
        <input
          id={id}
          type="text"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`Type ${label.toLowerCase()}`}
          className={`min-h-[48px] w-full rounded-[12px] bg-[var(--paper)] px-4 text-[16px] text-[var(--ink)] border ${
            error ? 'border-[var(--error)]' : 'border-[var(--rule-strong)] focus:border-[var(--ink)]'
          }`}
        />
      ) : (
        <div className="relative">
          <button
            id={id}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-haspopup="listbox"
            disabled={disabled}
            onClick={() => {
              setOpen((o) => !o);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setOpen(true);
                setActiveIndex((i) => Math.min(displayed.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && open && displayed[activeIndex]) {
                e.preventDefault();
                chooseOption(displayed[activeIndex]!);
              } else if (e.key === 'Escape') {
                setOpen(false);
              }
            }}
            className={`flex min-h-[48px] w-full items-center justify-between gap-2 rounded-[12px] bg-[var(--paper)] px-4 text-left text-[15px] text-[var(--ink)] border cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
              error ? 'border-[var(--error)]' : 'border-[var(--rule-strong)] hover:border-[var(--ink)]'
            }`}
          >
            <span className={value ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)]/80'}>
              {value || placeholder}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[var(--ink-muted)] transition-transform duration-150 ${
                open ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {open && (
            <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 rounded-[12px] border border-[var(--rule-strong)] bg-[var(--paper)] p-2 shadow-lg">
              {options.length > 4 && (
                <input
                  type="search"
                  autoFocus
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setActiveIndex((i) => Math.min(displayed.length - 1, i + 1));
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setActiveIndex((i) => Math.max(0, i - 1));
                    } else if (e.key === 'Enter' && displayed[activeIndex]) {
                      e.preventDefault();
                      chooseOption(displayed[activeIndex]!);
                    } else if (e.key === 'Escape') {
                      setOpen(false);
                    }
                  }}
                  placeholder={`Filter ${label.toLowerCase()}…`}
                  aria-label={`Filter ${label}`}
                  className="mb-2 min-h-[40px] w-full rounded-[8px] border border-[var(--rule)] bg-[var(--ivory)] px-3 text-[15px] text-[var(--ink)]"
                />
              )}
              <ul id={listId} role="listbox" className="max-h-[220px] overflow-y-auto space-y-0.5">
                {displayed.map((opt, idx) => {
                  const isOther = opt === OTHER_SENTINEL;
                  const isSelected = !isOther && opt === value;
                  const isActive = idx === activeIndex;
                  return (
                    <li
                      key={opt}
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => chooseOption(opt)}
                      className={`flex min-h-[40px] cursor-pointer items-center justify-between rounded-[8px] px-3 py-2 text-[15px] ${
                        isActive ? 'bg-[var(--blush-soft)]' : ''
                      } ${isOther ? 'text-[var(--wine)] font-medium border-t border-[var(--rule)] mt-1 pt-2' : 'text-[var(--ink)]'}`}
                    >
                      <span>{isOther ? otherLabel : opt}</span>
                      {isSelected && <Check className="h-4 w-4 text-[var(--wine)]" aria-hidden="true" />}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      {help && !error && <p className="text-[12px] text-[var(--ink-muted)]">{help}</p>}
      {error && (
        <p role="alert" className="flex items-start gap-1.5 text-[13px] text-[var(--error)]">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
