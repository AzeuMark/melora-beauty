import { Moon, Sun } from 'lucide-react';
import { useThemeStore } from '../../stores/useThemeStore';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`glass-pill flex h-11 w-11 items-center justify-center rounded-full text-[var(--ink)] hover:border-[var(--ink)] transition-transform duration-150 active:scale-95 cursor-pointer ${className}`}
    >
      {isDark ? (
        <Sun className="h-[18px] w-[18px] text-[var(--gold)]" aria-hidden="true" />
      ) : (
        <Moon className="h-[18px] w-[18px] text-[var(--wine)]" aria-hidden="true" />
      )}
    </button>
  );
}
