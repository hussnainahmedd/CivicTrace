import Brand from './Brand';

/*
  PageLoading — the shell every page shows while the session is
  still restoring (AuthContext loading) or a lazy route chunk is
  still arriving. It is the same branded chrome as the page
  itself — header, spinner, one honest line — never a bare line
  of grey text on a white page, which reads as a blank screen.
  It carries no data and waits on no network call: it paints the
  moment the route mounts.
*/

export default function PageLoading({
  message = 'Loading your session…',
}: {
  message?: string;
}) {
  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line/70 bg-paper/85">
        <div className="mx-auto flex h-[68px] w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Brand />
          <div
            className="h-5 w-24 animate-pulse rounded bg-line/70"
            aria-hidden
          />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-col items-center px-5 py-24 sm:px-8">
        <span
          aria-hidden
          className="h-8 w-8 animate-spin rounded-full border-[3px] border-brand/20 border-t-brand"
        />
        <p className="mt-4 text-sm font-medium text-muted">{message}</p>
        <div className="mt-10 w-full space-y-3" aria-hidden>
          <div className="h-9 w-2/3 animate-pulse rounded-lg bg-line/70" />
          <div className="h-5 w-1/3 animate-pulse rounded-lg bg-line/60" />
          <div className="h-28 animate-pulse rounded-2xl bg-line/50" />
        </div>
      </main>
    </div>
  );
}
