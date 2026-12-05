import { Button } from "@buildx/ui/components/button";
import type { Metadata } from "next";
import Link from "next/link";
import { Section } from "@/components/site-chrome";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description:
    "BuildX is SVCE's student product showcase, run by GDG on Campus SVCE with support from CSM, SVCE.",
};

const pillars = [
  {
    title: "Build",
    body: "Students form teams, ship real products and document the journey — from idea to launch.",
  },
  {
    title: "Review",
    body: "Every submission is reviewed by the BuildX team against a published rubric before it goes public.",
  },
  {
    title: "Showcase",
    body: "Published projects live on a public showcase that recruiters, partners and juniors can browse.",
  },
  {
    title: "Recognise",
    body: "Verified certificates, badges and LinkedIn-ready credentials for every shipped product.",
  },
];

export default function AboutPage() {
  // TODO(web): replace with CMS-driven copy from content_pages (slug "about") once the admin CMS module lands.
  return (
    <Section
      id="about"
      eyebrow="About"
      title="Where SVCE students ship products"
      description={siteConfig.description}
    >
      <div className="grid gap-6 md:grid-cols-2">
        {pillars.map((p) => (
          <div key={p.title} className="bg-card shadow-card rounded-xl border p-6">
            <h3 className="text-lg font-semibold">{p.title}</h3>
            <p className="text-muted-foreground mt-2">{p.body}</p>
          </div>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <Button asChild>
          <a href={`${siteConfig.appUrl}/login`}>Submit your project</a>
        </Button>
        <Button asChild variant="outline">
          <Link href="/contact">Talk to the team</Link>
        </Button>
      </div>
    </Section>
  );
}
