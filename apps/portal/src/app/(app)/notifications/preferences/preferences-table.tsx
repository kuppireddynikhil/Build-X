"use client";

import { Checkbox } from "@buildx/ui/components/checkbox";
import { toast } from "@buildx/ui/components/sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@buildx/ui/components/table";
import { useAction } from "next-safe-action/hooks";
import { useState } from "react";
import { firstError } from "@/lib/action-errors";
import { updatePreferenceAction } from "../actions";

type Row = {
  key: string;
  label: string;
  description: string;
  locked: boolean;
  inApp: boolean;
  email: boolean;
  digest: boolean;
};
const CHANNELS = [
  { key: "inApp", label: "In-app" },
  { key: "email", label: "Email" },
  { key: "digest", label: "Weekly digest" },
] as const;

export function PreferencesTable({ rows: initial }: { rows: Row[] }) {
  const [rows, setRows] = useState(initial);
  const { execute } = useAction(updatePreferenceAction, {
    onError: ({ error }) => toast.error(firstError(error) ?? "Could not save."),
  });

  const toggle = (key: string, channel: (typeof CHANNELS)[number]["key"], value: boolean) => {
    const next = rows.map((r) => (r.key === key ? { ...r, [channel]: value } : r));
    setRows(next);
    const row = next.find((r) => r.key === key)!;
    execute({ eventType: key, inApp: row.inApp, email: row.email, digest: row.digest });
  };

  return (
    <div className="bg-card rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Notification</TableHead>
            {CHANNELS.map((c) => (
              <TableHead key={c.key} className="w-28 text-center">
                {c.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.key}>
              <TableCell>
                <p className="font-medium">{r.label}</p>
                <p className="text-muted-foreground text-xs">{r.description}</p>
              </TableCell>
              {CHANNELS.map((c) => (
                <TableCell key={c.key} className="text-center">
                  <Checkbox
                    aria-label={`${r.label}: ${c.label}`}
                    checked={r[c.key]}
                    disabled={r.locked}
                    onCheckedChange={(v) => toggle(r.key, c.key, v === true)}
                  />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
