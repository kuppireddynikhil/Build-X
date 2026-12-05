"use client";

import { Button } from "@buildx/ui/components/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@buildx/ui/components/dialog";
import { Menu } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { siteConfig } from "@/lib/site";

export function MobileNav() {
  const [open, setOpen] = React.useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-72 p-6">
        <SheetTitle>Menu</SheetTitle>
        <nav aria-label="Mobile" className="mt-4 flex flex-col gap-3">
          {siteConfig.nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="text-base"
            >
              {item.title}
            </Link>
          ))}
          <a href={`${siteConfig.appUrl}/login`} className="text-base">
            Sign in
          </a>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
