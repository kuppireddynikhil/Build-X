"use client";

import { Input } from "@buildx/ui/components/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@buildx/ui/components/select";
import { cn } from "@buildx/ui/lib/utils";
import { parseAsArrayOf, parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import * as React from "react";

/** Shareable filters: everything lives in the URL (?q=&department=CSE,IT&sort=). */
export function ExploreFilters({ departments }: { departments: { code: string; name: string }[] }) {
  const [state, setState] = useQueryStates(
    {
      q: parseAsString.withDefault(""),
      department: parseAsArrayOf(parseAsString).withDefault([]),
      sort: parseAsString.withDefault("newest"),
      page: parseAsInteger,
    },
    { shallow: false, history: "replace" },
  );
  const [q, setQ] = React.useState(state.q);

  React.useEffect(() => {
    const t = setTimeout(() => {
      if (q !== state.q) void setState({ q: q || null, page: null });
    }, 300);
    return () => clearTimeout(t);
  }, [q, state.q, setState]);

  const toggle = (code: string) => {
    const next = state.department.includes(code)
      ? state.department.filter((d) => d !== code)
      : [...state.department, code];
    void setState({ department: next.length ? next : null, page: null });
  };

  return (
    <div className="mb-8 flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search projects, problems, stacks…"
          aria-label="Search projects"
          className="sm:max-w-md"
        />
        <Select value={state.sort} onValueChange={(v) => void setState({ sort: v, page: null })}>
          <SelectTrigger className="sm:w-44" aria-label="Sort by">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest</SelectItem>
            <SelectItem value="trending">Trending</SelectItem>
            <SelectItem value="upvoted">Most upvoted</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div role="group" aria-label="Filter by department" className="flex flex-wrap gap-2">
        {departments.map((d) => {
          const active = state.department.includes(d.code);
          return (
            <button
              key={d.code}
              type="button"
              aria-pressed={active}
              title={d.name}
              onClick={() => toggle(d.code)}
              className={cn(
                "rounded-full border px-3 py-1 text-sm transition-colors",
                active ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent",
              )}
            >
              {d.code}
            </button>
          );
        })}
      </div>
    </div>
  );
}
