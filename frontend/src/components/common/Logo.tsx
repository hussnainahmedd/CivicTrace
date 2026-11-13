import { useId } from 'react';

/*
  LogoMark — the CivicTrace logo (designed 2026-11-13, owner's
  direction). A location pin whose centre is not a dot but a bold
  check: the two ideas the whole platform stands on — "it happened
  HERE" and "the fix was VERIFIED". The check stays legible down to
  favicon size; the same artwork ships as public/favicon.svg.
*/

const PIN_PATH =
  'M24 2.8c-10.3 0-18 7.6-18 17.4 0 12.4 18 27.8 18 27.8s18-15.4 18-27.8c0-9.8-7.7-17.4-18-17.4z';

export default function LogoMark({
  size = 38,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `ct-lg-${uid}`;
  const clipId = `ct-lc-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={className}
      role="img"
      aria-label="CivicTrace logo"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0b9c92" />
          <stop offset="100%" stopColor="#06665f" />
        </linearGradient>
        <clipPath id={clipId}>
          <path d={PIN_PATH} />
        </clipPath>
      </defs>
      <path d={PIN_PATH} fill={`url(#${gradId})`} />
      <g clipPath={`url(#${clipId})`}>
        <ellipse cx="16.5" cy="9.5" rx="13" ry="8" fill="#ffffff" opacity="0.16" />
      </g>
      <path
        d="M17.2 19.9l4.6 4.6L31 15.3"
        fill="none"
        stroke="#ffffff"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
