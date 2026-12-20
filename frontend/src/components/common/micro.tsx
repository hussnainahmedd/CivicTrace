import type { CSSProperties } from 'react';

/*
  Micro-interaction building blocks (2026-12-20). The motion itself
  lives in styles/index.css (.ct-arrow-relay / .ct-letter-roll) so it
  is shared by every page; these two tiny components only emit the
  markup those classes need. Both are decorative duplicates — the
  accessible name of the surrounding link/button never changes.
*/

/** Arrow relay: one arrow slides out right, its twin slides in left. */
export function ArrowRelay({ className = '' }: { className?: string }) {
  return (
    <span aria-hidden className={`ct-arrow-relay ${className}`}>
      <span>→</span>
      <span>→</span>
    </span>
  );
}

/**
 * Letter roll: each letter rolls upward in a stagger on hover/focus
 * of the surrounding link or button. A visually-hidden copy carries
 * the word for screen readers; the rolling letters are aria-hidden.
 */
export function LetterRoll({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden className={`ct-letter-roll ${className}`}>
        {text.split('').map((letter, i) => (
          <span
            key={i}
            className="ct-roll-letter"
            style={{ '--i': i } as CSSProperties}
          >
            <span className="ct-roll-stack">
              <span>{letter === ' ' ? ' ' : letter}</span>
              <span>{letter === ' ' ? ' ' : letter}</span>
            </span>
          </span>
        ))}
      </span>
    </>
  );
}
