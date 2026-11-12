import { useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/*
  OtpInput — a reusable component (Week 12): six single-digit boxes with
  auto-advance, arrow/backspace navigation and paste support
  (Week 6 — DOM events handled the React way).
*/

interface OtpInputProps {
  value: string;
  onChange: (code: string) => void;
  error?: boolean;
  disabled?: boolean;
}

export default function OtpInput({
  value,
  onChange,
  error = false,
  disabled = false,
}: OtpInputProps) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const reduceMotion = useReducedMotion();
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? '');

  function handleChange(index: number, raw: string) {
    const digit = raw.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = digit;
    onChange(next.join(''));
    if (digit && index < 5) inputsRef.current[index + 1]?.focus();
  }

  function handleKeyDown(index: number, event: React.KeyboardEvent) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
    if (event.key === 'ArrowLeft' && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
    if (event.key === 'ArrowRight' && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  }

  function handlePaste(event: React.ClipboardEvent) {
    const pasted = event.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, 6);
    if (pasted) {
      event.preventDefault();
      onChange(pasted);
      inputsRef.current[Math.min(pasted.length, 5)]?.focus();
    }
  }

  return (
    <motion.div
      className="flex gap-2"
      onPaste={handlePaste}
      animate={error && !reduceMotion ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
      transition={{ duration: 0.35 }}
      role="group"
      aria-label="Six digit verification code"
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el;
          }}
          value={digit}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          aria-label={`Digit ${index + 1} of 6`}
          className={`h-12 w-11 rounded-lg border bg-white text-center text-lg font-semibold text-ink transition-colors disabled:opacity-50 ${
            error
              ? 'border-status-red'
              : 'border-line focus:border-brand'
          }`}
        />
      ))}
    </motion.div>
  );
}
