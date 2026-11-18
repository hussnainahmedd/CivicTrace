import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { motion } from 'framer-motion';

/* Shared building blocks for the auth forms (reusable components, Week 12). */

export function inputClass(hasError: boolean): string {
  return `w-full rounded-lg border bg-white px-3.5 py-3 text-sm text-ink placeholder:text-muted/70 transition-colors disabled:opacity-50 ${
    hasError ? 'border-status-red' : 'border-line hover:border-muted/50 focus:border-brand'
  }`;
}

export function FieldError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <motion.p
      initial={{ opacity: 0, y: -2 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-1.5 text-xs font-medium text-status-red"
      role="alert"
    >
      {message}
    </motion.p>
  );
}

export function FieldLabel({
  htmlFor,
  children,
}: {
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-sm font-medium text-ink"
    >
      {children}
    </label>
  );
}

interface PrimaryButtonProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'
  > {
  loading?: boolean;
}

export function PrimaryButton({
  loading = false,
  children,
  disabled,
  ...rest
}: PrimaryButtonProps) {
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      disabled={disabled || loading}
      className="flex w-full items-center justify-center gap-2 rounded-full bg-brand px-4 py-3 text-sm font-semibold text-white shadow-[0_12px_24px_-10px_rgb(8_126_120/0.65)] transition-all hover:bg-brand-dark active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
      {...rest}
    >
      {loading && (
        <span
          aria-hidden
          className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
        />
      )}
      {children}
    </motion.button>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      className="rounded-lg border border-status-red/30 bg-status-red/5 px-3.5 py-2.5 text-sm text-status-red"
      role="alert"
    >
      {message}
    </div>
  );
}

export function FormInfo({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      className="rounded-lg border border-brand/30 bg-brand-tint px-3.5 py-2.5 text-sm text-brand-dark"
      role="status"
    >
      {message}
    </div>
  );
}
