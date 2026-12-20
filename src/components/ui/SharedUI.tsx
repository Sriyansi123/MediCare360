import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';
import type { ToastMessage } from '../../types/healthcare';

export function DisclaimerNote({ children, variant = 'calm' }: { children: React.ReactNode; variant?: 'calm' | 'urgent' }) {
  const isUrgent = variant === 'urgent';
  return (
    <div
      role="note"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed ${
        isUrgent
          ? 'border-[#eccaca] bg-[var(--color-status-alert-bg)] text-[#6d2222]'
          : 'border-[#d3e2ec] bg-[var(--color-sky-tint)] text-[#1f4d69]'
      }`}
    >
      {isUrgent ? (
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <div>{children}</div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-line-strong)] bg-[var(--color-canvas)] px-6 py-10 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-sage-tint)] text-[var(--color-teal-primary)]">
        {icon}
      </div>
      <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--color-ink-muted)]">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center justify-center rounded-lg bg-[var(--color-teal-primary)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--color-teal-hover)] whitespace-nowrap shrink-0"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function SignInNotice({
  title = 'Sign in to save personal records',
  description = 'You can browse all guides, directories, and AI tools right away. Sign in with Google to store and sync your private health records securely.',
  onSignIn,
}: {
  title?: string;
  description?: string;
  onSignIn: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-[var(--color-line)] bg-[var(--color-sage-tint)] p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-0.5">
        <p className="font-display text-sm font-semibold text-[var(--color-ink)]">{title}</p>
        <p className="text-sm text-[var(--color-ink-muted)]">{description}</p>
      </div>
      <button
        type="button"
        onClick={onSignIn}
        className="inline-flex items-center justify-center rounded-lg bg-[var(--color-teal-primary)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--color-teal-hover)] whitespace-nowrap shrink-0"
      >
        Sign in with Google
      </button>
    </div>
  );
}

export function ClinicalImage({
  src,
  alt,
  className = '',
  fallbackIcon,
  fallbackLabel,
  lowBandwidth = false,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackIcon?: React.ReactNode;
  fallbackLabel?: string;
  lowBandwidth?: boolean;
}) {
  const [failed, setFailed] = React.useState(false);

  if (lowBandwidth || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-[var(--color-sage-tint)] text-[var(--color-teal-primary)] ${className}`}
        role="img"
        aria-label={alt}
      >
        {fallbackIcon}
        {fallbackLabel && <span className="text-xs font-medium text-[var(--color-ink-muted)]">{fallbackLabel}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-[var(--color-line)] pb-5 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl space-y-1.5">
        {eyebrow && <p className="text-xs font-medium text-[var(--color-teal-primary)]">{eyebrow}</p>}
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--color-ink)] sm:text-3xl">
          {title}
        </h1>
        {description && <p className="text-sm leading-relaxed text-[var(--color-ink-muted)] sm:text-base">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div
      className="fixed right-4 bottom-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? AlertCircle : AlertTriangle;
        const tone =
          toast.type === 'success'
            ? 'border-[#cfe5da] bg-white text-[var(--color-status-ok)]'
            : toast.type === 'error'
              ? 'border-[#eccaca] bg-white text-[var(--color-status-alert)]'
              : 'border-[var(--color-line-strong)] bg-white text-[var(--color-teal-primary)]';
        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-sm ${tone}`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p className="flex-1 text-sm text-[var(--color-ink)]">{toast.text}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss message"
              className="text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--color-canvas)] p-6">
          <div className="hairline-card max-w-md p-6 text-center">
            <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">
              Something went wrong
            </h2>
            <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
              Please reload the page to return to MediCare360 safely.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-[var(--color-teal-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--color-teal-hover)]"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
