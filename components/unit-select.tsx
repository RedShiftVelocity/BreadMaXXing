"use client";
export const UNITS = ["%", "kg", "lb", "hours", "minutes", "km", "miles", "steps", "$", "pages"];
export function UnitSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Unit">
      <option value="">None</option>
      {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
    </select>
  );
}
