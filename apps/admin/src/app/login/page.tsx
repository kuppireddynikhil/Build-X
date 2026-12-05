import { Button } from "@buildx/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@buildx/ui/components/card";
import type { Metadata } from "next";
import { env } from "@/env";

export const metadata: Metadata = { title: "Staff sign-in" };

/**
 * The admin console has no login form of its own: staff sign in through the portal
 * (one auth surface, one set of rate limits). The session cookie is scoped to .buildxsvce.me,
 * so the portal redirects straight back here. See docs/adr/0005-subdomains.md.
 */
export default async function AdminLoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next =
    typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//")
      ? sp.next
      : "/";
  const href = `${env.NEXT_PUBLIC_APP_URL}/login?next=${encodeURIComponent(`${env.NEXT_PUBLIC_ADMIN_URL}${next}`)}`;
  return (
    <main className="bg-muted/40 grid min-h-svh place-items-center px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">BuildX Admin</CardTitle>
          <CardDescription>
            Staff only. Sign in with your college account; you&apos;ll come straight back here.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <a href={href}>Continue to sign in</a>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
