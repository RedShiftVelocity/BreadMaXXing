"use client";
// The + button (UI-RULES.md #4/#5): all creation lives under this dropdown,
// next to the view title; each item opens a modal dialog. No inline add forms.
import { Plus } from "lucide-react";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

export function PlusMenu({ items }: { items: { label: string; onSelect: () => void }[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label="Add" title="Add"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-input bg-white text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900">
          <Plus size={14} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {items.map((item) => (
          <DropdownMenuItem key={item.label} onSelect={item.onSelect}>{item.label}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
