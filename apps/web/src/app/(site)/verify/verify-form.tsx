"use client";

import { Button } from "@buildx/ui/components/button";
import { Input } from "@buildx/ui/components/input";
import { Label } from "@buildx/ui/components/label";
import { useRouter } from "next/navigation";
import * as React from "react";

export function VerifyForm() {
  const router = useRouter();
  const [code, setCode] = React.useState("");
  return (
    <form
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        const c = code.trim().toUpperCase();
        if (c) router.push(`/verify/${encodeURIComponent(c)}`);
      }}
    >
      <div className="grid flex-1 gap-2">
        <Label htmlFor="cert-code">Certificate ID</Label>
        <Input
          id="cert-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="BX-2026-XXXXXX"
          autoComplete="off"
          required
        />
      </div>
      <Button type="submit">Verify</Button>
    </form>
  );
}
