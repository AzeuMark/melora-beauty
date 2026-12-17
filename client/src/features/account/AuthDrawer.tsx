import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Eye, EyeOff, Lock } from 'lucide-react';
import { Drawer } from '../../components/ui/Dialog';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Field';
import { MeloraMonogram } from '../../components/brand/MeloraLogo';
import { LUXURY_EASE } from '../../components/ui/MotionPrimitives';
import { apiRequest, ApiClientError, setCsrfToken, type SessionResponse } from '../../lib/api';
import { isSafeInternalReturnTo } from '../../lib/validation';
import { useShopStore } from '../../stores/useShopStore';
import { useToastStore } from '../../stores/useToastStore';

export function AuthDrawer() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const mode = useShopStore((s) => s.authDrawerMode);
  const authReturnTo = useShopStore((s) => s.authReturnTo);
  const openAuthDrawer = useShopStore((s) => s.openAuthDrawer);
  const closeAuthDrawer = useShopStore((s) => s.closeAuthDrawer);
  const pushToast = useToastStore((s) => s.push);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  useEffect(() => {
    setError(null);
    setFields({});
    setShowPassword(false);
  }, [mode]);

  const isOpen = mode !== null;
  const activeMode = mode ?? 'login';

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFields({});
    setBusy(true);
    try {
      const res = await apiRequest<SessionResponse>('/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      setCsrfToken(res.data.csrfToken);
      qc.setQueryData(['session'], res.data);

      const user = res.data.user;
      const target = authReturnTo ? isSafeInternalReturnTo(authReturnTo) : null;
      setPassword('');
      closeAuthDrawer();
      pushToast({
        tone: 'success',
        message: user ? `Welcome back, ${user.name}.` : 'Signed in successfully.',
      });

      if (user?.role === 'admin') {
        navigate('/admin');
      } else if (target && target !== '/') {
        navigate(target);
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFields({});
    setBusy(true);
    try {
      const res = await apiRequest<SessionResponse>('/auth/register', {
        method: 'POST',
        body: { name: name.trim(), email: email.trim(), password },
      });
      setCsrfToken(res.data.csrfToken);
      qc.setQueryData(['session'], res.data);

      const user = res.data.user;
      const target = authReturnTo ? isSafeInternalReturnTo(authReturnTo) : null;
      setName('');
      setPassword('');
      closeAuthDrawer();
      pushToast({
        tone: 'success',
        message: user ? `Welcome to MÉLORA Beauty, ${user.name}.` : 'Account created.',
      });

      if (target && target !== '/') {
        navigate(target);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else {
        setError('Unable to create account right now.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Drawer
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) closeAuthDrawer();
      }}
      title={activeMode === 'login' ? 'Sign in' : 'Create account'}
      side="right"
    >
      <div className="flex h-full flex-col justify-between gap-6">
        <div className="space-y-6">
          {/* Editorial brand header */}
          <div className="flex items-center gap-3.5 rounded-[18px] border border-[var(--rule)] bg-[var(--ivory)] p-4">
            <MeloraMonogram size={46} />
            <div>
              <span className="label-eyebrow text-[var(--wine)]">MÉLORA Beauty</span>
              <p className="m-0 mt-0.5 text-[13px] leading-snug text-[var(--ink-muted)]">
                {activeMode === 'login'
                  ? 'Access your saved orders, receipts, and reviews.'
                  : 'Join for effortless order history and product reviews.'}
              </p>
            </div>
          </div>

          {/* Segmented Pill Switcher */}
          <div
            role="tablist"
            aria-label="Account access mode"
            className="grid grid-cols-2 gap-1 rounded-full border border-[var(--rule)] bg-[var(--ivory)] p-1"
          >
            {(
              [
                { id: 'login', label: 'Sign in' },
                { id: 'register', label: 'Create account' },
              ] as const
            ).map((tab) => {
              const selected = activeMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => openAuthDrawer(tab.id, authReturnTo ?? undefined)}
                  className={`relative min-h-[42px] rounded-full text-[14px] font-medium transition-colors cursor-pointer ${
                    selected ? 'text-[var(--ivory)]' : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="authDrawerTabPill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="btn-primary-contrast absolute inset-0 rounded-full bg-[var(--ink)]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Animated Form Panel */}
          <AnimatePresence mode="wait">
            {activeMode === 'login' ? (
              <motion.form
                key="drawer-login"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={{ duration: 0.24, ease: LUXURY_EASE }}
                onSubmit={(e) => void handleLogin(e)}
                className="space-y-4"
              >
                <InputField
                  label="Email or username"
                  type="text"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com or admin"
                />

                <div className="relative">
                  <InputField
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2.5 top-[33px] flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--blush-soft)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-[12px] border border-[var(--error)] bg-[var(--error-bg)] p-3.5 text-[13px] text-[var(--error)]"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <Button type="submit" className="w-full" busy={busy} busyLabel="Signing in…">
                  Sign in
                </Button>
              </motion.form>
            ) : (
              <motion.form
                key="drawer-register"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.24, ease: LUXURY_EASE }}
                onSubmit={(e) => void handleRegister(e)}
                className="space-y-4"
              >
                <InputField
                  label="Full name"
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  error={fields.name}
                />
                <InputField
                  label="Email address"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  error={fields.email}
                />
                <div className="relative">
                  <InputField
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={4}
                    maxLength={128}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 4 characters"
                    help="Use 4 to 128 characters."
                    error={fields.password}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2.5 top-[33px] flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--blush-soft)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-[12px] border border-[var(--error)] bg-[var(--error-bg)] p-3.5 text-[13px] text-[var(--error)]"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <Button type="submit" className="w-full" busy={busy} busyLabel="Creating account…">
                  Create account
                </Button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        {/* Clean footer reassurance inside drawer */}
        <div className="border-t border-[var(--rule)] pt-4 flex items-center gap-2 text-[12px] text-[var(--ink-muted)]">
          <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--gold)]" aria-hidden="true" />
          <span>Your bag stays preserved whether you browse as a guest or sign in.</span>
        </div>
      </div>
    </Drawer>
  );
}
