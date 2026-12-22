"use client";
// Importance picker built on @ui-sdk (vercel-labs/ui) Select behavior.
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@ui-sdk/react/select";
import { Badge } from "@/components/ui/badge";

export type Importance = "low" | "medium" | "high";
export const importanceLabel = (i?: string | null) =>
  i === "high" ? "High" : i === "low" ? "Low" : "Medium";

export function ImportanceBadge({ value }: { value?: string | null }) {
  const v = value ?? "medium";
  if (v === "medium") return null;
  return <Badge variant={v === "high" ? "default" : v === "low" ? "secondary" : "outline"}>{importanceLabel(v)}</Badge>;
}

export function ImportanceSelect({
  value, onChange, label = "Importance",
}: {
  value?: string | null;
  onChange: (v: Importance) => void;
  label?: string;
}) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <span className="small" style={{ fontWeight: 500, color: "#444" }}>{label}</span>
      <Select
        value={value ?? "medium"}
        onValueChange={(v) => { if (v) onChange(v as Importance); }}
      >
        <SelectTrigger className="imp-trigger" aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="imp-content">
          <SelectItem value="low">Low</SelectItem>
          <SelectItem value="medium">Medium</SelectItem>
          <SelectItem value="high">High</SelectItem>
        </SelectContent>
      </Select>
    </span>
  );
}
