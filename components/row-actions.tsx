"use client";
// Entity Actions dropdown (UI-RULES.md #7/#8): actions live in a dropdown,
// and every action except Favorite gets a confirmation dialog. Used for
// task/habit/check-in rows and attachments so no row shows inline edit
// widgets or a bare delete button.
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { importanceLabel, type Importance } from "@/components/importance";

export function RowActions({
  title,
  importance,
  onImportance,
  onDelete,
  deleteLabel = "Delete",
}: {
  title: string;
  importance?: string | null;
  onImportance?: (v: Importance) => void | Promise<void>;
  onDelete: () => void | Promise<void>;
  deleteLabel?: string;
}) {
  const [dialog, setDialog] = useState<null | "importance" | "delete">(null);
  const [picked, setPicked] = useState<Importance>("medium");
  const current = (importance ?? "medium") as Importance;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" type="button" aria-label={`Actions for ${title}`}>Actions</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {onImportance && (
            <DropdownMenuItem onSelect={() => { setPicked(current); setDialog("importance"); }}>
              Importance: {importanceLabel(current)}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem className="text-red-600" onSelect={() => setDialog("delete")}>
            {deleteLabel}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={dialog === "importance"} onOpenChange={(o) => { if (!o) setDialog(null); }}>
        <DialogContent>
          <DialogTitle>Importance for &ldquo;{title}&rdquo;</DialogTitle>
          <DialogDescription>Pick a level, then confirm the change.</DialogDescription>
          <div className="mt-4 flex gap-2" role="group" aria-label="Importance">
            {(["low", "medium", "high"] as Importance[]).map((v) => (
              <Button key={v} type="button" variant={picked === v ? "default" : "outline"}
                aria-pressed={picked === v} onClick={() => setPicked(v)}>
                {importanceLabel(v)}
              </Button>
            ))}
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDialog(null)}>Cancel</Button>
            <Button disabled={picked === current} onClick={async () => {
              await onImportance?.(picked);
              setDialog(null);
            }}>Confirm</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "delete"} onOpenChange={(o) => { if (!o) setDialog(null); }}>
        <DialogContent>
          <DialogTitle>{deleteLabel} &ldquo;{title}&rdquo;?</DialogTitle>
          <DialogDescription>This cannot be undone.</DialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDialog(null)}>Cancel</Button>
            <Button variant="destructive" onClick={async () => {
              await onDelete();
              setDialog(null);
            }}>Yes, {deleteLabel.toLowerCase()}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
