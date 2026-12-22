"use client";
// Importance picker built on shadcn/ui Select.
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";

export type Importance = "low" | "medium" | "high";
export const importanceLabel = (i?: string | null) =>
  i === "high" ? "High" : i === "low" ? "Low" : "Medium";

export function ImportanceBadge({ value }: { value?: string | null }) {
  const v = value ?? "medium";
  if (v === "medium") return null;
  return <Badge variant={v === "high" ? "default" : v === "low" ? "secondary" : "outline"}>{importanceLabel(v)}</Badge>;
}

export function ImportanceSelect({
  value, onChange, label = "Importance", fullWidth = false,
}: {
  value?: string | null;
  onChange: (v: Importance) => void;
  label?: string;
  fullWidth?: boolean;
}) {
  const select = (
    <Select value={value ?? "medium"} onValueChange={(v) => onChange(v as Importance)}>
      <SelectTrigger className={fullWidth ? "w-full" : "w-[130px]"} aria-label={label || "Importance"}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="low">Low</SelectItem>
        <SelectItem value="medium">Medium</SelectItem>
        <SelectItem value="high">High</SelectItem>
      </SelectContent>
    </Select>
  );
  if (!label) return select;
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      {select}
    </div>
  );
}
