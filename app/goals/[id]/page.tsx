"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ImportanceBadge, ImportanceSelect } from "@/components/importance";
import { UnitSelect } from "@/components/unit-select";
import { Sidebar, NAV, type View } from "@/components/sidebar";
import { ConfirmDelete } from "@/components/confirm-delete";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link2, Plus, Pencil } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";

// Contextual linking: small link button at top-left of an entity; opens inline picker.
function LinkControl({ fromType, fromId, goals, onDone }: {
  fromType: string; fromId: string; goals: { id: string; title: string }[]; onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [toId, setToId] = useState("");
  const [type, setType] = useState("related-to");
  if (!open) return (
    <button type="button" aria-label="Link" title="Link"
      onClick={() => setOpen(true)}
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-input bg-white text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900">
      <Link2 size={14} />
    </button>
  );
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Select value={toId || "__choose"} onValueChange={(v) => setToId(v === "__choose" ? "" : v)}>
        <SelectTrigger className="w-[180px]" aria-label="Link to goal"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="__choose">Link to goal…</SelectItem>
          {goals.filter((g) => g.id !== fromId).map((g) => <SelectItem key={g.id} value={g.id}>{g.title}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={type} onValueChange={setType}>
        <SelectTrigger className="w-[150px]" aria-label="Link type"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="related-to">related to</SelectItem>
          <SelectItem value="depends-on">depends on</SelectItem>
          <SelectItem value="blocks">blocks</SelectItem>
          <SelectItem value="contributes-to">contributes to</SelectItem>
          <SelectItem value="tracks">tracks</SelectItem>
        </SelectContent>
      </Select>
      <Button size="sm" disabled={!toId} onClick={async () => {
        await fetch("/api/relations", { method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ fromType, fromId, toType: "goal", toId, type }) });
        setOpen(false); onDone();
      }}>Link</Button>
      <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
    </span>
  );
}

type Metric = { importance?: string; id: string; name: string; unit: string; start: number; current: number; target: number; progress: number; logs: { at: string; value: number; note?: string }[]; via?: string };
type Goal = {
  id: string; title: string; why?: string; parentId?: string | null; status: string;
  primaryMetric: Metric | null; secondaryMetrics: Metric[];
  subgoals: { id: string; title: string }[];
  tasks: { id: string; title: string; done: boolean; importance?: string }[];
  attachments: { id: string; url: string; name: string }[];
  connections: { id: string; type: string; fromLabel: string; toLabel: string; note?: string }[];
  checkinCadence?: string | null; checkinDue?: boolean;
  area?: string | null; tags?: string[]; favorite?: boolean; deadline?: string | null; importance?: string; color?: string | null; years?: number[]; perpetual?: boolean; targetValue?: number | null; targetMetricId?: string | null; targetDirection?: string | null;
};

function Spark({ m }: { m: Metric }) {
  const pts = [{ value: m.start }, ...m.logs];
  if (pts.length < 2) return null;
  const vals = pts.map((x) => x.value);
  const lo = Math.min(...vals, m.target), hi = Math.max(...vals, m.target);
  const span = hi - lo || 1;
  const xy = pts.map((x, i) => `${(i / (pts.length - 1)) * 100},${36 - ((x.value - lo) / span) * 32}`).join(" ");
  const ty = 36 - ((m.target - lo) / span) * 32;
  return (
    <svg viewBox="0 0 100 40" style={{ width: "100%", height: 56 }} aria-label={`${m.name} trend`}>
      <line x1="0" x2="100" y1={ty} y2={ty} stroke="#999" strokeDasharray="3 3" strokeWidth="0.7" />
      <polyline points={xy} fill="none" stroke="#171717" strokeWidth="1.6" />
    </svg>
  );
}

const AREAS = ["Health", "Work", "Money", "Family", "Friends", "Learning", "Home", "Fun", "Spirit"];
const patch = (url: string, data: unknown) =>
  fetch(url, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });

const post = (url: string, data: unknown) =>
  fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });

export default function GoalPage() {
  const { id } = useParams<{ id: string }>();
  const [goal, setGoal] = useState<Goal | null>(null);
  const [allGoals, setAllGoals] = useState<{ id: string; title: string }[]>([]);
  const [note, setNote] = useState("");
  const [logVals, setLogVals] = useState<Record<string, string>>({});
  const [sec, setSec] = useState({ name: "", unit: "", target: "" });
  const [taskTitle, setTaskTitle] = useState("");
  const [subTitle, setSubTitle] = useState("");
  const [addKind, setAddKind] = useState<null | "subgoal" | "task" | "metric" | "checkin">(null);
  const [confirmAction, setConfirmAction] = useState<null | "done" | "delete" | "edit-save">(null);
  const [editField, setEditField] = useState<string | null>(null);
  const [logMetricId, setLogMetricId] = useState<string | null>(null);
  const [metricConfirm, setMetricConfirm] = useState<null | { kind: string; id: string; name: string }>(null);
  const [checkin, setCheckin] = useState({ lookingFor: "", found: "" });
  const [link, setLink] = useState({ toId: "", type: "related-to" });
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: "", why: "" });

  const load = useCallback(async () => {
    const [g, all] = await Promise.all([
      fetch(`/api/goals/${id}`).then((r) => r.json()),
      fetch("/api/goals").then((r) => r.json()),
    ]);
    setGoal(g.id ? g : null);
    setAllGoals((all.goals ?? []).filter((x: { id: string }) => x.id !== id));
  }, [id]);
  useEffect(() => { load(); }, [load]);

  if (!goal) return <main className="wrap"><p className="text-sm text-muted-foreground">Loading goal… <a href="/#goals">Back to goals</a></p></main>;

  const metrics = [goal.primaryMetric, ...goal.secondaryMetrics].filter(Boolean) as Metric[];

  async function logMetric(m: Metric) {
    const v = Number(logVals[m.id]);
    if (Number.isNaN(v)) return;
    await post(`/api/metrics/${m.id}/logs`, { value: v });
    setNote(`Logged ${v} ${m.unit} for ${m.name}. Nice work showing up.`);
    load();
  }
  async function addSecondary(e: React.FormEvent) {
    e.preventDefault();
    const created = await (await post("/api/metrics", { goalId: goal!.id, role: "secondary", name: sec.name, unit: sec.unit, start: 0, current: 0, target: 0 })).json().catch(() => null);
    if (sec.target !== "" && created?.id) {
      await patch(`/api/goals/${goal!.id}`, { targetMetricId: created.id, targetValue: Number(sec.target), targetDirection: goal!.targetDirection || "at-or-below" });
    }
    setSec({ name: "", unit: "", target: "" }); setNote("Secondary metric added."); load();
  }
  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    await post("/api/tasks", { title: taskTitle, goalId: goal!.id });
    setTaskTitle(""); load();
  }
  async function toggleTask(tid: string, done: boolean) {
    await fetch("/api/tasks", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: tid, done }) });
    load();
  }
  async function addSubgoal(e: React.FormEvent) {
    e.preventDefault();
    await post("/api/goals", { title: subTitle, parentId: goal!.id });
    setSubTitle(""); setNote("Subgoal added."); load();
  }
  async function addCheckin(e: React.FormEvent) {
    e.preventDefault();
    await post("/api/checkins", { goalId: goal!.id, ...checkin });
    setCheckin({ lookingFor: "", found: "" }); setNote("Check-in saved."); load();
  }
  async function addLink(e: React.FormEvent) {
    e.preventDefault();
    if (!link.toId) return;
    await post("/api/relations", { fromType: "goal", fromId: goal!.id, toType: "goal", toId: link.toId, type: link.type });
    setNote("Goals linked."); load();
  }
  async function attach(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.set("file", file); form.set("entityType", "goal"); form.set("entityId", goal!.id);
    const r = await fetch("/api/upload", { method: "POST", body: form });
    const data = await r.json();
    setNote(r.ok ? "Photo attached." : `Attach failed: ${data.error ?? r.status}`);
    load();
  }

  return (
    <div className="shell">
      <Sidebar active="goals" />
      <main className="content">
        <p className="eyebrow">{goal.parentId ? "Subgoal" : "Goal"} · <a href="/#goals">back to goals</a></p>
        <div className="flex items-start gap-2.5">
          <span className="pt-1.5"><LinkControl fromType="goal" fromId={goal.id} goals={allGoals} onDone={() => { setNote("Linked."); load(); }} /></span>
          <h1>{goal.title}</h1>
          <span className="pt-1.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" aria-label="Add" title="Add"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-input bg-white text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900">
                  <Plus size={14} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {!goal.parentId && <DropdownMenuItem onSelect={() => setAddKind("subgoal")}>Add Subgoal</DropdownMenuItem>}
                <DropdownMenuItem onSelect={() => setAddKind("task")}>Add Task</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setAddKind("metric")}>Add Metric</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setAddKind("checkin")}>Add Check-in</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </span>
        </div>
        {goal.connections.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {goal.connections.map((c) => <Badge key={c.id} variant="outline">{c.type}: {c.fromLabel} → {c.toLabel}</Badge>)}
          </div>
        )}
        {goal.why && <p className="sub">{goal.why}</p>}
        {(() => {
          const tm = metrics.find((m) => m.id === goal.targetMetricId);
          if (!tm || goal.targetValue == null) return null;
          const done = tm.logs.length > 0 && ((goal.targetDirection || "at-or-below") === "at-or-below" ? tm.current <= goal.targetValue : tm.current >= goal.targetValue);
          return <p className="mb-3"><Badge variant={done ? "default" : "secondary"}>{done ? "Completed" : "In progress"}: {tm.name} {tm.current} {tm.unit}, target {(goal.targetDirection || "at-or-below") === "at-or-below" ? "≤" : "≥"} {goal.targetValue} {tm.unit}</Badge></p>;
        })()}
        {note && <p className="mb-4"><Badge>{note}</Badge></p>}
        <div className="flex flex-wrap items-center gap-2.5">
          {goal.checkinDue && <Badge>Check-in due</Badge>}
          <span className="text-sm text-muted-foreground">Check in: <span className="font-medium text-neutral-900">{goal.checkinCadence || "whenever"}</span></span>
          <button type="button" aria-label="Edit check-in cadence" title="Edit check-in cadence" onClick={() => setEditField("cadence")}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900"><Pencil size={13} /></button>
        </div>

        <Card className="mt-3.5"><CardContent className="flex flex-col gap-4 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="outline">Actions</Button></DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem onSelect={() => { setEditForm({ title: goal.title, why: goal.why ?? "" }); setEditing(!editing); }}>Edit</DropdownMenuItem>
                <DropdownMenuItem onSelect={async () => { await patch(`/api/goals/${goal.id}`, { favorite: !goal.favorite }); load(); }}>
                  {goal.favorite ? "Unfavorite" : "Favorite"}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setConfirmAction("done")}>{goal.status === "done" ? "Reopen" : "Mark Done"}</DropdownMenuItem>
                <DropdownMenuItem className="text-red-600" onSelect={() => setConfirmAction("delete")}>Delete</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <Separator />
          <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {([
              ["Life area", goal.area || "—", "area"],
              ["Importance", (goal.importance || "medium").replace(/^./, (c) => c.toUpperCase()), "importance"],
              ["Deadline", goal.deadline || "—", "deadline"],
              ["Color", goal.color || "—", "color"],
              ["Applies for years", [goal.perpetual ? "Perpetual" : null, ...(goal.years ?? []).map(String)].filter(Boolean).join(", ") || "—", "years"],
              ["Goal target", goal.targetValue != null ? `${(goal.targetDirection || "at-or-below") === "at-or-below" ? "≤" : "≥"} ${goal.targetValue}${metrics.find((m) => m.id === goal.targetMetricId) ? ` (${metrics.find((m) => m.id === goal.targetMetricId)!.name})` : ""}` : "—", "target"],
              ["Tags", (goal.tags ?? []).join(", ") || "—", "tags"],
            ] as [string, string, string][]).map(([label, value, field]) => (
              <div key={field} className="flex items-center justify-between gap-3 border-b border-neutral-100 pb-2">
                <div className="flex items-baseline gap-3">
                  <dt className="w-36 shrink-0 text-sm text-muted-foreground">{label}</dt>
                  <dd className="flex items-center gap-2 text-sm font-medium">
                    {field === "color" && goal.color && <span aria-hidden className="h-3.5 w-3.5 rounded-full border border-neutral-300" style={{ background: goal.color }} />}
                    {value}
                  </dd>
                </div>
                <button type="button" aria-label={`Edit ${label}`} title={`Edit ${label}`} onClick={() => setEditField(field)}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900">
                  <Pencil size={13} />
                </button>
              </div>
            ))}
          </dl>
        </CardContent></Card>

        <Dialog open={editField !== null} onOpenChange={(o) => { if (!o) setEditField(null); }}>
          <DialogContent>
            <DialogTitle>Edit {editField === "area" ? "Life area" : editField === "years" ? "Applies for years" : editField === "target" ? "Goal target" : editField ? editField[0].toUpperCase() + editField.slice(1) : ""}</DialogTitle>
            <DialogDescription>Changes save as you pick.</DialogDescription>
            <div className="mt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label>Life area</Label>
              <Select value={goal.area || "__none"} onValueChange={async (v) => { await patch(`/api/goals/${goal.id}`, { area: v === "__none" ? null : v }); load(); }}>
                <SelectTrigger aria-label="Life area"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Life area…</SelectItem>
                  {AREAS.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <ImportanceSelect fullWidth value={goal.importance} onChange={async (v) => { await patch(`/api/goals/${goal.id}`, { importance: v }); setNote(`Importance set to ${v}.`); load(); }} />
            <div className="flex flex-col gap-1.5">
              <Label>Deadline</Label>
              <Input type="date" value={goal.deadline ?? ""}
                onChange={async (e) => { await patch(`/api/goals/${goal.id}`, { deadline: e.target.value || null }); setNote(e.target.value ? `Deadline set to ${e.target.value}.` : "Deadline removed."); load(); }} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Color</Label>
              <div className="flex items-center gap-1.5" role="group" aria-label="Goal color">
                {[["Red","#ef4444"],["Orange","#f97316"],["Yellow","#eab308"],["Green","#22c55e"],["Blue","#3b82f6"],["Purple","#a855f7"],["Pink","#ec4899"],["White","#ffffff"],["Black","#171717"]].map(([name, hex]) => (
                  <button key={hex} type="button" title={name} aria-label={`Color ${name}`}
                    onClick={async () => { await patch(`/api/goals/${goal.id}`, { color: hex }); setNote(`Color set to ${name}.`); load(); }}
                    className="h-7 w-7 shrink-0 rounded-full border"
                    style={{ background: hex, borderColor: goal.color === hex ? "#171717" : "#d4d4d4", borderWidth: goal.color === hex ? 2 : 1 }} />
                ))}
                <input type="color" aria-label="Custom color" value={goal.color ?? "#ffffff"}
                  onChange={async (e) => { await patch(`/api/goals/${goal.id}`, { color: e.target.value }); load(); }}
                  className="h-7 w-9 shrink-0 cursor-pointer rounded border border-input bg-transparent p-0.5" />
              </div>
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label>Applies for years</Label>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Applies for years">
                {[2025,2026,2027,2028,2029,2030,2031].map((y) => {
                  const on = (goal.years ?? []).includes(y);
                  return (
                    <button key={y} type="button" aria-pressed={on}
                      onClick={async () => {
                        const years = on ? (goal.years ?? []).filter((v) => v !== y) : [...(goal.years ?? []), y].sort();
                        await patch(`/api/goals/${goal.id}`, { years }); setNote(`Years: ${years.join(", ") || "none"}.`); load();
                      }}
                      className={on ? "h-8 rounded-md bg-neutral-900 px-3 text-sm font-medium text-white" : "h-8 rounded-md border border-input bg-white px-3 text-sm hover:bg-neutral-50"}>
                      {y}
                    </button>
                  );
                })}
                <button type="button" aria-pressed={Boolean(goal.perpetual)}
                  onClick={async () => { await patch(`/api/goals/${goal.id}`, { perpetual: !goal.perpetual }); setNote(goal.perpetual ? "Perpetual off." : "Perpetual goal."); load(); }}
                  className={goal.perpetual ? "h-8 rounded-md bg-neutral-900 px-3 text-sm font-medium text-white" : "h-8 rounded-md border border-input bg-white px-3 text-sm hover:bg-neutral-50"}>
                  Perpetual
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Goal target metric</Label>
              <Select value={goal.targetMetricId || "__none"} onValueChange={async (v) => { await patch(`/api/goals/${goal.id}`, { targetMetricId: v === "__none" ? null : v }); load(); }}>
                <SelectTrigger aria-label="Goal target metric"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">No target metric</SelectItem>
                  {metrics.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Complete when metric is</Label>
              <Select value={goal.targetDirection || "at-or-below"} onValueChange={async (v) => { await patch(`/api/goals/${goal.id}`, { targetDirection: v }); load(); }}>
                <SelectTrigger aria-label="Complete when metric is"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="at-or-below">at or below</SelectItem>
                  <SelectItem value="at-or-above">at or above</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Goal target value</Label>
              <Input type="number" step="any" placeholder="e.g. 155" defaultValue={goal.targetValue ?? ""}
                onBlur={async (e) => { await patch(`/api/goals/${goal.id}`, { targetValue: e.target.value === "" ? null : Number(e.target.value) }); setNote("Goal target saved."); load(); }} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Tags</Label>
              <Input placeholder="tags, comma separated" defaultValue={(goal.tags ?? []).join(", ")}
                onBlur={async (e) => { await patch(`/api/goals/${goal.id}`, { tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) }); load(); }} />
            </div>
          </div>
            </div>
            {editField === "cadence" && (
              <div className="mt-4 flex flex-col gap-1.5">
                <Label>Check in</Label>
                <Select value={goal.checkinCadence || "__whenever"} onValueChange={async (v) => {
                  const cadence = v === "__whenever" ? null : v;
                  await patch(`/api/goals/${goal.id}`, { checkinCadence: cadence });
                  setNote(cadence ? `Check-ins set to ${cadence}.` : "Check-ins off for this goal."); load();
                }}>
                  <SelectTrigger aria-label="Check-in cadence"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__whenever">whenever</SelectItem>
                    <SelectItem value="daily">daily</SelectItem>
                    <SelectItem value="weekly">weekly</SelectItem>
                    <SelectItem value="monthly">monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="mt-4 flex justify-end"><Button onClick={() => setEditField(null)}>Done</Button></div>
          </DialogContent>
        </Dialog>

        {editing && (
          <Card className="mt-3.5"><CardContent className="pt-5">
            <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); setConfirmAction("edit-save"); }}>
              <div className="flex flex-col gap-1.5">
                <Label>Goal name</Label>
                <Input required value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Why it matters</Label>
                <Input value={editForm.why} onChange={(e) => setEditForm({ ...editForm, why: e.target.value })} />
              </div>
              <div className="flex gap-2">
                <Button type="submit">Save</Button>
                <Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent></Card>
        )}

        <h2>Metrics</h2>
        <div className="grid">
          {metrics.map((m, i) => (
            <Card key={m.id} className="flex flex-col">
              <CardContent className="flex flex-1 flex-col gap-3 pt-5">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2.5">
                    <span className="flex items-center gap-2">
                      <LinkControl fromType="metric" fromId={m.id} goals={allGoals} onDone={() => { setNote("Linked."); load(); }} />
                      <span className="font-semibold">{m.name} {m.via ? `(via ${m.via})` : i === 0 && goal.primaryMetric ? "(primary)" : "(secondary)"}</span></span>
                    <span className="whitespace-nowrap text-sm text-muted-foreground">{m.logs.length ? `${m.current} ${m.unit}` : "no value yet"}</span>
                  </div>
                  <Progress value={m.progress} />
                  {m.target ? <span className="text-sm text-muted-foreground">{m.progress}% complete</span> : null}
                </div>
                <Spark m={m} />
                {m.logs.length > 0 && <p className="text-sm text-muted-foreground">Trend</p>}
                {m.logs.slice(-3).map((l, j) => (
                  <p className="text-sm text-muted-foreground" key={j}>{new Date(l.at).toLocaleDateString()} — {l.value} {m.unit}{l.note ? ` · ${l.note}` : ""}</p>
                ))}
                <div className="mt-auto">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="outline" size="sm">Actions</Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      <DropdownMenuItem onSelect={() => setLogMetricId(m.id)}>Log value</DropdownMenuItem>
                      {!(i === 0 && goal.primaryMetric) && <DropdownMenuItem onSelect={() => setMetricConfirm({ kind: "primary", id: m.id, name: m.name })}>Make primary</DropdownMenuItem>}
                      <DropdownMenuItem onSelect={() => setMetricConfirm({ kind: "importance", id: m.id, name: m.name })}>Importance: {(m.importance || "medium")}</DropdownMenuItem>
                      <DropdownMenuItem className="text-red-600" onSelect={() => setMetricConfirm({ kind: "delete", id: m.id, name: m.name })}>Delete metric</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <h2>Tasks</h2>
        <Card><CardContent className="pt-2">
          <div className="divide-y">
            {goal.tasks.map((t) => (
              <div key={t.id} className="flex min-h-11 items-center gap-2.5 py-2">
                <Checkbox checked={t.done} onCheckedChange={(c) => toggleTask(t.id, c === true)} aria-label={`Mark ${t.title} done`} />
                <span className={`flex-1 ${t.done ? "text-muted-foreground line-through" : ""}`}>{t.title}</span>
                <ImportanceSelect value={t.importance} label="" onChange={async (v) => { await patch("/api/tasks", { id: t.id, importance: v }); load(); }} />
                <Button variant="ghost" size="icon" type="button" aria-label="Delete task" onClick={async () => { await fetch(`/api/tasks?id=${t.id}`, { method: "DELETE" }); load(); }}>✕</Button>
              </div>
            ))}
            {goal.tasks.length === 0 && <p className="py-3 text-sm text-muted-foreground">No tasks yet.</p>}
          </div>
        </CardContent></Card>

        {!goal.parentId && <><h2>Subgoals</h2>
        <Card><CardContent className="flex flex-col gap-3 pt-5">
          {goal.subgoals.length > 0
            ? <div className="flex flex-col gap-2">{goal.subgoals.map((s) => (
                <div key={s.id} className="flex items-center gap-2">
                  <LinkControl fromType="goal" fromId={s.id} goals={allGoals} onDone={() => { setNote("Linked."); load(); }} />
                  <a href={`/goals/${s.id}`} className="font-medium text-inherit no-underline hover:underline">↳ {s.title}</a>
                </div>
              ))}</div>
            : <p className="text-sm text-muted-foreground">No subgoals yet.</p>}
        </CardContent></Card></>}

        <h2>Photos &amp; attachments</h2>
        <Card><CardContent className="flex flex-col gap-4 pt-5">
          {goal.attachments.length > 0 ? (
            <div className="grid">
              {goal.attachments.map((a) => (
                <div key={a.id} className="flex flex-col items-start gap-2">
                  <a href={a.url} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={a.url} alt={a.name} className="w-full rounded-md" />
                    <span className="text-sm text-muted-foreground">{a.name}</span>
                  </a>
                  <Button variant="outline" size="sm" onClick={async () => { await fetch(`/api/attachments?id=${a.id}`, { method: "DELETE" }); load(); }}>Remove</Button>
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-muted-foreground">No attachments yet.</p>}
          <div className="flex w-full max-w-sm flex-col gap-1.5">
            <Label>Attach a photo or file (25 MB max)</Label>
            <Input type="file" onChange={attach} />
          </div>
        </CardContent></Card>



        <Dialog open={addKind !== null} onOpenChange={(o) => { if (!o) setAddKind(null); }}>
          <DialogContent>
            <DialogTitle>{addKind === "subgoal" ? "Add Subgoal" : addKind === "task" ? "Add Task" : addKind === "checkin" ? "Add Check-in" : "Add Metric"}</DialogTitle>
            <DialogDescription>Added under {goal.title}.</DialogDescription>
            {addKind === "subgoal" && (
              <form className="mt-4 flex flex-col gap-4" onSubmit={async (e) => { await addSubgoal(e); setAddKind(null); }}>
                <div className="flex flex-col gap-1.5"><Label>Subgoal name</Label>
                  <Input required autoFocus value={subTitle} onChange={(e) => setSubTitle(e.target.value)} placeholder="Subgoal name" /></div>
                <Button type="submit">Add subgoal</Button>
              </form>
            )}
            {addKind === "task" && (
              <form className="mt-4 flex flex-col gap-4" onSubmit={async (e) => { await addTask(e); setAddKind(null); }}>
                <div className="flex flex-col gap-1.5"><Label>Task name</Label>
                  <Input required autoFocus value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Task name" /></div>
                <Button type="submit">Add task</Button>
              </form>
            )}
            {addKind === "checkin" && (
              <form className="mt-4 flex flex-col gap-4" onSubmit={async (e) => { await addCheckin(e); setAddKind(null); }}>
                <div className="flex flex-col gap-1.5"><Label>What did you work on?</Label>
                  <Input autoFocus value={checkin.lookingFor} onChange={(e) => setCheckin({ ...checkin, lookingFor: e.target.value })} /></div>
                <div className="flex flex-col gap-1.5"><Label>What happened? Progress, problems, notes</Label>
                  <Textarea rows={3} value={checkin.found} onChange={(e) => setCheckin({ ...checkin, found: e.target.value })} /></div>
                <Button type="submit">Save check-in</Button>
              </form>
            )}
            {addKind === "metric" && (
              <form className="mt-4 flex flex-col gap-4" onSubmit={async (e) => { await addSecondary(e); setAddKind(null); }}>
                <div className="flex flex-col gap-1.5"><Label>Name</Label>
                  <Input required autoFocus value={sec.name} onChange={(e) => setSec({ ...sec, name: e.target.value })} placeholder="e.g. Weight" /></div>
                <div className="flex flex-col gap-1.5"><Label>Unit</Label>
                  <UnitSelect value={sec.unit} onChange={(v) => setSec({ ...sec, unit: v })} /></div>
                <div className="flex flex-col gap-1.5"><Label>Objective number for this goal (metric itself has no goal)</Label>
                  <Input type="number" step="any" value={sec.target} onChange={(e) => setSec({ ...sec, target: e.target.value })} /></div>
                <Button type="submit">Add metric</Button>
              </form>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={confirmAction !== null} onOpenChange={(o) => { if (!o) setConfirmAction(null); }}>
          <DialogContent>
            <DialogTitle>
              {confirmAction === "delete" ? `Delete "${goal.title}"?` :
               confirmAction === "done" ? (goal.status === "done" ? `Reopen "${goal.title}"?` : `Mark "${goal.title}" done?`) :
               `Save changes to "${goal.title}"?`}
            </DialogTitle>
            <DialogDescription>
              {confirmAction === "delete" ? "This deletes the goal and everything under it. This cannot be undone." :
               confirmAction === "done" ? "You can change this later from Actions." : "The goal name and why will be updated."}
            </DialogDescription>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmAction(null)}>Cancel</Button>
              <Button variant={confirmAction === "delete" ? "destructive" : "default"} onClick={async () => {
                if (confirmAction === "delete") { await fetch(`/api/goals/${goal.id}`, { method: "DELETE" }); location.href = "/"; return; }
                if (confirmAction === "done") {
                  await patch(`/api/goals/${goal.id}`, { status: goal.status === "done" ? "active" : "done" });
                  setNote(goal.status === "done" ? "Goal reopened." : "Goal marked done.");
                }
                if (confirmAction === "edit-save") {
                  await patch(`/api/goals/${goal.id}`, { title: editForm.title, why: editForm.why });
                  setEditing(false); setNote("Goal updated.");
                }
                setConfirmAction(null); load();
              }}>{confirmAction === "delete" ? "Yes, delete" : "Confirm"}</Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={logMetricId !== null} onOpenChange={(o) => { if (!o) setLogMetricId(null); }}>
          <DialogContent>
            <DialogTitle>Log value</DialogTitle>
            <DialogDescription>{metrics.find((m) => m.id === logMetricId)?.name}</DialogDescription>
            <form className="mt-4 flex flex-col gap-4" onSubmit={async (e) => {
              e.preventDefault();
              const m = metrics.find((x) => x.id === logMetricId); if (m) await logMetric(m);
              setLogMetricId(null);
            }}>
              <div className="flex flex-col gap-1.5"><Label>New value</Label>
                <Input type="number" step="any" autoFocus value={logMetricId ? (logVals[logMetricId] ?? "") : ""}
                  onChange={(e) => logMetricId && setLogVals({ ...logVals, [logMetricId]: e.target.value })} /></div>
              <Button type="submit">Log it</Button>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={metricConfirm !== null} onOpenChange={(o) => { if (!o) setMetricConfirm(null); }}>
          <DialogContent>
            <DialogTitle>{metricConfirm?.kind === "delete" ? `Delete "${metricConfirm?.name}"?` : metricConfirm?.kind === "primary" ? `Make "${metricConfirm?.name}" primary?` : `Importance for "${metricConfirm?.name}"`}</DialogTitle>
            <DialogDescription>Confirm to continue.</DialogDescription>
            {metricConfirm?.kind === "importance" ? (
              <div className="mt-4 flex gap-2">
                {["low", "medium", "high"].map((v) => (
                  <Button key={v} variant="outline" onClick={async () => { await patch("/api/metrics", { id: metricConfirm.id, importance: v }); setMetricConfirm(null); load(); }}>
                    {v[0].toUpperCase() + v.slice(1)}
                  </Button>
                ))}
              </div>
            ) : (
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setMetricConfirm(null)}>Cancel</Button>
                <Button variant={metricConfirm?.kind === "delete" ? "destructive" : "default"} onClick={async () => {
                  if (!metricConfirm) return;
                  if (metricConfirm.kind === "delete") await fetch(`/api/metrics?id=${metricConfirm.id}`, { method: "DELETE" });
                  if (metricConfirm.kind === "primary") await patch("/api/metrics", { id: metricConfirm.id, promote: true });
                  setMetricConfirm(null); load();
                }}>Confirm</Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <footer><p>BreadMaXXing</p></footer>
      </main>
    </div>
  );
}
