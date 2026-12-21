"use client";
import { useState } from "react";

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
      <button type="button" className="ghost" onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  }
  return (
    <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
      <button
        type="button"
        onClick={async () => {
          setAsking(false);
          await onConfirm();
        }}
      >
        {confirmLabel}
      </button>
      <button type="button" className="ghost" onClick={() => setAsking(false)}>
        Cancel
      </button>
    </span>
  );
}
