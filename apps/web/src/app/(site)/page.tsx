import { buttonVariants } from "@buildx/ui/components/button";
import { cn } from "@buildx/ui/lib/utils";
import { compactNumber, formatDate } from "@buildx/utils";
import { ArrowRight, Hammer, Rocket, Search, Send } from "lucide-react";
import Link from "next/link";
import { ProjectCard } from "@/components/project-card";
import { Section } from "@/components/site-chrome";
import { getDepartments, getFeaturedProjects, getPublicStats, getUpcomingEvents } from "@/lib/data";
import { siteConfig } from "@/lib/site";

const STEPS = [
  {
    icon: Hammer,
    title: "Build",
    body: "Start solo or with your team. Ship something real — app, device, model or tool.",
  },
  {
    icon: Send,
    title: "Submit",
    body: "Add screenshots, a demo and your stack, then submit with your college account.",
  },
  {
    icon: Search,
    title: "Review",
    body: "Faculty and GDG reviewers score it against a transparent rubric within 72 hours.",
  },
  {
    icon: Rocket,
    title: "Showcase",
    body: "Approved projects go live with an SEO page, social card and verified certificates.",
  },
];

export default async function HomePage() {
  const [stats, featured, departments, events] = await Promise.all([
    getPublicStats(),
    getFeaturedProjects(),
    getDepartments(),
    getUpcomingEvents(),
  ]);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,color-mix(in_oklch,var(--accent-brand)_18%,transparent),transparent)]"
        />
        <div className="relative mx-auto max-w-7xl px-4 pt-24 pb-20 sm:px-6 sm:pt-32">
          <p className="bg-background text-muted-foreground mb-5 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs">
            <span className="bg-success size-1.5 rounded-full" aria-hidden />
            Powered by GDG on Campus SVCE · Backed by CSM, SVCE
          </p>
          <h1 className="sm:text-display max-w-4xl text-4xl font-semibold tracking-tight text-balance">
            The products SVCE students build,{" "}
            <span className="text-accent-brand">in one place.</span>
          </h1>
          <p className="text-muted-foreground mt-6 max-w-2xl text-lg text-pretty">
            Discover apps, devices and research built on campus — and the makers behind them. Submit
            yours, get reviewed by faculty and mentors, and earn a verified place on the showcase.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/explore" className={cn(buttonVariants({ size: "lg" }))}>
              Explore projects <ArrowRight />
            </Link>
            <a
              href={`${siteConfig.appUrl}/projects/new`}
              className={buttonVariants({ size: "lg", variant: "outline" })}
            >
              Submit yours
            </a>
          </div>
          <dl className="mt-16 grid max-w-xl grid-cols-3 gap-6">
            {[
              { label: "Projects", value: stats.projects },
              { label: "Makers", value: stats.makers },
              { label: "Departments", value: stats.departments },
            ].map((s) => (
              <div key={s.label}>
                <dt className="text-muted-foreground text-sm">{s.label}</dt>
                <dd className="text-3xl font-semibold tabular-nums">{compactNumber(s.value)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Featured */}
      <Section
        id="featured"
        eyebrow="Showcase"
        title="Featured projects"
        description="Hand-picked work from across departments."
      >
        {featured.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p, i) => (
              <ProjectCard key={p.id} project={p} priority={i < 3} />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">
            Projects will appear here as soon as they&apos;re published.
          </p>
        )}
        <Link href="/explore" className={cn(buttonVariants({ variant: "link" }), "mt-6 px-0")}>
          Browse all projects <ArrowRight />
        </Link>
      </Section>

      {/* How it works */}
      <div className="bg-muted/30 border-y">
        <Section id="how" eyebrow="How it works" title="From idea to showcase in four steps">
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="bg-card shadow-card rounded-xl border p-6">
                <s.icon className="text-accent-brand size-5" aria-hidden />
                <p className="text-muted-foreground mt-4 text-xs font-medium">Step {i + 1}</p>
                <h3 className="mt-1 font-semibold">{s.title}</h3>
                <p className="text-muted-foreground mt-2 text-sm">{s.body}</p>
              </li>
            ))}
          </ol>
        </Section>
      </div>

      {/* Departments */}
      <Section id="departments" eyebrow="Departments" title="Built across every department">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((d) => (
            <li key={d.code}>
              <Link
                href={`/explore?department=${d.code}`}
                className="hover:bg-accent flex items-center justify-between rounded-lg border px-4 py-3 text-sm transition-colors"
              >
                <span>{d.name}</span>
                <span className="text-muted-foreground font-mono text-xs">{d.code}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {/* Events */}
      {events.length ? (
        <div className="bg-muted/30 border-t">
          <Section id="events" eyebrow="Events" title="Upcoming on campus">
            <ul className="grid gap-4 md:grid-cols-3">
              {events.map((e) => (
                <li key={e.slug} className="bg-card shadow-card rounded-xl border p-5">
                  <p className="text-accent-brand text-xs font-medium tracking-wide uppercase">
                    {e.type.replace("_", " ")}
                  </p>
                  <h3 className="mt-2 font-semibold">
                    <Link href={`/events/${e.slug}`} className="hover:underline">
                      {e.title}
                    </Link>
                  </h3>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {formatDate(e.starts_at, "long")}
                    {e.venue ? ` · ${e.venue}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      ) : null}

      {/* Credibility band + final CTA */}
      <section className="bg-brand text-brand-foreground">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-4 py-20 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl space-y-3">
            <h2 className="text-headline font-semibold">
              Built something? Put it in front of the world.
            </h2>
            <p className="opacity-80">
              BuildX is run by GDG on Campus SVCE with the Centre for Students&apos; Mentorship
              (CSM), SVCE — so your work is reviewed by people who care about it.
            </p>
          </div>
          <a
            href={`${siteConfig.appUrl}/projects/new`}
            className={buttonVariants({ size: "lg", variant: "secondary" })}
          >
            Submit your project <ArrowRight />
          </a>
        </div>
      </section>
    </>
  );
}
