import LogoMark from './Logo';
import { LetterRoll } from './micro';

/*
  Brand — the CivicTrace lockup: the pin-and-check logo mark plus
  the CIVICTRACE wordmark (TRACE in brand teal) and the small-caps
  location line. Shared by the public pages (landing header/footer);
  the login page keeps its own animated variant. `light` renders
  for dark surfaces.
*/
export default function Brand({
  light = false,
  tagline = true,
}: {
  light?: boolean;
  /** Hide the "Islamabad · Civic Intelligence" line (tight spaces, e.g. the admin sidebar). */
  tagline?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <LogoMark size={38} className="shrink-0" />
      <div>
        <p
          className={`text-lg font-extrabold tracking-tight ${
            light ? 'text-white' : 'text-ink'
          }`}
        >
          <LetterRoll text="CIVIC" />
          <span className="text-brand">
            <LetterRoll text="TRACE" />
          </span>
        </p>
        {tagline && (
          <p className={`eyebrow ${light ? 'text-white/60' : 'text-muted'}`}>
            Islamabad · Civic Intelligence
          </p>
        )}
      </div>
    </div>
  );
}
