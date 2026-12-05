import { buttonVariants } from "@buildx/ui/components/button";
import { cn } from "@buildx/ui/lib/utils";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { siteConfig } from "@/lib/site";
import { MobileNav } from "./mobile-nav";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("flex items-center gap-2 font-semibold tracking-tight", className)}
      aria-label="BuildX home"
    >
      <span className="bg-brand text-brand-foreground flex size-7 items-center justify-center rounded-md text-sm font-bold">
        B
      </span>
      <span className="text-lg">
        Build<span className="text-accent-brand">X</span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="bg-background/80 sticky top-0 z-30 border-b backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Logo />
        <nav
          aria-label="Primary"
          className="text-muted-foreground hidden items-center gap-6 text-sm md:flex"
        >
          {siteConfig.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="hover:text-foreground transition-colors"
            >
              {item.title}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <a
            href={`${siteConfig.appUrl}/login`}
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "hidden sm:inline-flex",
            )}
          >
            Sign in
          </a>
          <a href={`${siteConfig.appUrl}/projects/new`} className={buttonVariants({ size: "sm" })}>
            Submit a project
          </a>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}

async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function SiteFooter() {
  const year = await currentYear();
  return (
    <footer className="bg-muted/30 border-t">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.5fr_repeat(3,1fr)]">
        <div className="space-y-3">
          <Logo />
          <p className="text-muted-foreground max-w-xs text-sm">{siteConfig.description}</p>
        </div>
        {siteConfig.footer.map((col) => (
          <div key={col.title} className="space-y-3">
            <h2 className="text-sm font-semibold">{col.title}</h2>
            <ul className="text-muted-foreground space-y-2 text-sm">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-foreground">
                    {l.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t">
        <div className="text-muted-foreground mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {year} BuildX · Sri Venkateswara College of Engineering</p>
          <p>Powered by GDG on Campus SVCE · Backed by CSM, SVCE</p>
        </div>
      </div>
    </footer>
  );
}

export function Section({
  eyebrow,
  title,
  description,
  children,
  className,
  id,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={cn("mx-auto max-w-7xl px-4 py-20 sm:px-6", className)}
      aria-labelledby={id ? `${id}-title` : undefined}
    >
      <div className="mb-10 max-w-2xl space-y-3">
        {eyebrow ? (
          <p className="text-accent-brand text-sm font-semibold tracking-wide uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h2 id={id ? `${id}-title` : undefined} className="text-headline font-semibold">
          {title}
        </h2>
        {description ? <p className="text-muted-foreground text-lg">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
