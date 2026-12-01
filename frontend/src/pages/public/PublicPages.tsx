import { useEffect, type ReactNode } from 'react';
import {
  AiSection,
  Bento,
  ConsoleSection,
  CtaBand,
  Departments,
  Faq,
  LiveFeed,
  Roles,
  Serif,
  SiteFooter,
  SiteHeader,
  StorySection,
} from './LandingPage';

/*
  Public pages — split out of the single-page landing on the
  owner's direction (2026-12-01). The home page stays the front
  door (live-map hero + overview); each topic below is its own
  routed page, reusing the exact Lumen-port sections so the design
  language stays one system across the whole public site.
*/

function PublicPageShell({
  eyebrow,
  title,
  titleText,
  intro,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  titleText: string;
  intro: string;
  children: ReactNode;
}) {
  useEffect(() => {
    document.title = `${titleText} · CivicTrace`;
  }, [titleText]);

  return (
    <div className="min-h-screen overflow-x-clip bg-paper">
      <div className="grain-overlay" aria-hidden />
      <SiteHeader />
      <main>
        <section className="mx-auto w-full max-w-6xl px-5 pb-2 pt-32 sm:px-8 sm:pt-36">
          <p className="eyebrow flex items-center gap-2.5 text-brand">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />
            {eyebrow}
          </p>
          <h1 className="mt-3 max-w-3xl text-balance text-5xl font-extrabold leading-[1.02] tracking-tight text-ink sm:text-6xl">
            {title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
            {intro}
          </p>
        </section>
        {children}
        <CtaBand />
      </main>
      <SiteFooter />
    </div>
  );
}

export function HowItWorksPage() {
  return (
    <PublicPageShell
      eyebrow="How it works"
      title={
        <>
          A report you can <Serif>follow.</Serif>
        </>
      }
      titleText="How it works"
      intro="CivicTrace turns a photo and a map pin into a public timeline: the citizen files it, the department works it in the open, and the citizen verifies the fix."
    >
      <StorySection />
    </PublicPageShell>
  );
}

export function PlatformPage() {
  return (
    <PublicPageShell
      eyebrow="Platform"
      title={
        <>
          The platform behind the <Serif>timeline.</Serif>
        </>
      }
      titleText="Platform"
      intro="A live Islamabad map, department routing, AI suggestions with confidence shown, and a recorded history nobody can quietly edit."
    >
      <Bento />
      <LiveFeed />
      <Roles />
    </PublicPageShell>
  );
}

export function ConsolePage() {
  return (
    <PublicPageShell
      eyebrow="Console"
      title={
        <>
          Built for <Serif>department work.</Serif>
        </>
      }
      titleText="Console"
      intro="Officers work from a queue scoped to their own department. AI suggestions wait there as evidence — the officer decides what happens next."
    >
      <ConsoleSection />
    </PublicPageShell>
  );
}

export function DepartmentsPage() {
  return (
    <PublicPageShell
      eyebrow="Departments"
      title={
        <>
          Who fixes <Serif>what.</Serif>
        </>
      }
      titleText="Departments"
      intro="Every report is routed to the department responsible for it. These ten proposed departments share one public queue for this demonstration platform."
    >
      <Departments />
    </PublicPageShell>
  );
}

export function AiPage() {
  return (
    <PublicPageShell
      eyebrow="The AI"
      title={
        <>
          AI suggests. <Serif>Officers decide.</Serif>
        </>
      }
      titleText="The AI"
      intro="Two models were genuinely trained for CivicTrace. They read the citizen's photo and suggest a category with the confidence shown — never a silent verdict."
    >
      <AiSection />
    </PublicPageShell>
  );
}

export function FaqPage() {
  return (
    <PublicPageShell
      eyebrow="FAQ"
      title={
        <>
          Questions, answered <Serif>straight.</Serif>
        </>
      }
      titleText="FAQ"
      intro="What CivicTrace is, what happens after a report is filed, who sees what, and where the honest limits are."
    >
      <Faq />
    </PublicPageShell>
  );
}
