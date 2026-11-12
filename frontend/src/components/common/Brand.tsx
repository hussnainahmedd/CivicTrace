/*
  Brand — the CivicTrace wordmark: teal pin tile + CIVICTRACE with the
  TRACE half in brand teal, and the small-caps location line under it.
  Shared by the public pages (landing header/footer); the login page
  keeps its own animated variant. `light` renders for dark surfaces.
*/
export default function Brand({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand">
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
          <path
            fill="#ffffff"
            d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z"
          />
        </svg>
      </div>
      <div>
        <p
          className={`text-lg font-extrabold tracking-tight ${
            light ? 'text-white' : 'text-ink'
          }`}
        >
          CIVIC<span className="text-brand">TRACE</span>
        </p>
        <p className={`eyebrow ${light ? 'text-white/60' : 'text-muted'}`}>
          Islamabad · Civic Intelligence
        </p>
      </div>
    </div>
  );
}
