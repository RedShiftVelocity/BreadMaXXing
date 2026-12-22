"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";

// Two-step in-page delete confirmation. Replaces window.confirm(), which
// automated browsers auto-dismiss (so Delete silently did nothing) and which
// looks nothing like the rest of the UI.
export function ConfirmDelete({
  label = "Delete",
  confirmLabel = "Confirm delete",
  onConfirm,
}: {
  label?: string;
  confirmLabel?: string;
  onConfirm: () => void | Promise<void>;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Button type="button" variant="outline" onClick={() => setAsking(true)}>
        {label}
      </Button>
    );
  }
  return (
    <span className="inline-flex items-center gap-2">
      <Button
        type="button"
        onClick={async () => {
          setAsking(false);
          await onConfirm();
        }}
      >
        {confirmLabel}
      </Button>
      <Button type="button" variant="outline" onClick={() => setAsking(false)}>
        Cancel
      </Button>
    </span>
  );
}
