export const siteConfig = {
  name: "BuildX",
  tagline: "Products built by SVCE students",
  description:
    "BuildX showcases the products SVCE students build — from first hackathon prototypes to shipped apps. Powered by GDG on Campus SVCE and backed by CSM, SVCE.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://buildxsvce.me",
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "https://app.buildxsvce.me",
  nav: [
    { title: "Explore", href: "/explore" },
    { title: "Events", href: "/events" },
    { title: "Blog", href: "/blog" },
    { title: "Partners", href: "/partners" },
    { title: "About", href: "/about" },
  ],
  footer: [
    {
      title: "Showcase",
      links: [
        { title: "Explore projects", href: "/explore" },
        { title: "Events", href: "/events" },
        { title: "Verify a certificate", href: "/verify" },
      ],
    },
    {
      title: "Community",
      links: [
        { title: "About", href: "/about" },
        { title: "Partners", href: "/partners" },
        { title: "Blog", href: "/blog" },
        { title: "Contact", href: "/contact" },
      ],
    },
    {
      title: "Legal",
      links: [
        { title: "Privacy", href: "/legal/privacy" },
        { title: "Terms", href: "/legal/terms" },
        { title: "Code of Conduct", href: "/legal/code-of-conduct" },
        { title: "Cookies", href: "/legal/cookies" },
      ],
    },
  ],
} as const;
