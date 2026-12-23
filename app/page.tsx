"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { RowActions } from "@/components/row-actions";
import { PlusMenu } from "@/components/plus-menu";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ImportanceBadge, ImportanceSelect } from "@/components/importance";
import { UnitSelect } from "@/components/unit-select";
import { Sidebar, NAV, type View } from "@/components/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Metric = { id: string; name: string; unit: string; start?: number; current: number; target: number; progress: number; logs?: { at: string; value: number }[] };
type Goal = {
  id: string; title: string; why?: string; parentId?: string | null; status: string;
  primaryMetric: Metric | null; secondaryMetrics: Metric[];
  subgoals: { id: string; title: string }[];
  tasks: { id: string; title: string; done: boolean }[];
  checkinDue?: boolean; checkinCadence?: string | null;
  area?: string | null; tags?: string[]; favorite?: boolean; deadline?: string | null; importance?: string; color?: string | null; years?: number[]; perpetual?: boolean; targetValue?: number | null; targetMetricId?: string | null; targetDirection?: string | null;
};
type Checkin = { id: string; goalId?: string | null; lookingFor?: string; found?: string; createdAt: string };
type Habit = { id: string; title: string; days: string[]; importance?: string };
type Task = { id: string; title: string; done: boolean; goalId?: string | null; importance?: string };
export function deadlineLabel(deadline?: string | null): string | null {
  if (!deadline) return null;
  const days = Math.round((new Date(deadline + "T12:00:00").getTime() - new Date(new Date().toISOString().slice(0, 10) + "T12:00:00").getTime()) / 86400000);
  if (days < 0) return `Overdue by ${-days}d (${deadline})`;
  if (days === 0) return `Due today (${deadline})`;
  if (days === 1) return `Due tomorrow (${deadline})`;
  return `Due in ${days}d (${deadline})`;
}
const AREAS = ["Health", "Work", "Money", "Family", "Friends", "Learning", "Home", "Fun", "Spirit"];

export function Home({ initialView }: { initialView?: View } = {}) {
  const [view, setView] = useState<View>(initialView ?? "today");
  const [goals, setGoals] = useState<Goal[]>([]);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [vision, setVision] = useState("");
  const [editingVision, setEditingVision] = useState(false);
  const [storage, setStorage] = useState("");
  const [note, setNote] = useState("");
  const [form, setForm] = useState({ title: "", why: "", metricName: "", metricUnit: "", metricTarget: "", metricDirection: "at-or-above", area: "", deadline: "", importance: "medium" });
  const [addKind, setAddKind] = useState<null | "goal" | "task" | "habit" | "checkin">(null);
  const [visionDraft, setVisionDraft] = useState("");
  const importRef = useRef<HTMLInputElement>(null);
  const [checkin, setCheckin] = useState({ lookingFor: "", found: "", goalId: "" });
  const [habitTitle, setHabitTitle] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [query, setQuery] = useState("");
  const [openMetric, setOpenMetric] = useState<null | { m: Metric; goalTitle: string }>(null);
  const [metricLog, setMetricLog] = useState("");
  const [areaFilter, setAreaFilter] = useState("");
  const today = new Date().toISOString().slice(0, 10);

  const load = useCallback(async () => {
    const [g, c, v, h, t] = await Promise.all([
      fetch("/api/goals").then((r) => r.json()),
      fetch("/api/checkins").then((r) => r.json()),
      fetch("/api/vision").then((r) => r.json()),
      fetch("/api/habits").then((r) => r.json()),
      fetch("/api/tasks").then((r) => r.json()),
    ]);
    setGoals(g.goals ?? []); setStorage(g.storage ?? "");
    setCheckins(c.checkins ?? []); setVision(v.vision ?? "");
    setHabits(h.habits ?? []); setTasks(t.tasks ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const v = location.hash.replace("#", "") as View;
    if (NAV.some((n) => n.id === v)) setView(v);
  }, []);
  const go = (v: View) => { setView(v); location.hash = v; };

  const post = (url: string, data: unknown) =>
    fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });

  async function addGoal(e: React.FormEvent) {
    e.preventDefault();
    const r = await post("/api/goals", {
      title: form.title, why: form.why || undefined, deadline: form.deadline || null, importance: form.importance,
      // A metric has no goal of its own (UI-RULES.md #17): target stays 0 on
      // the metric; the objective number lives on the goal attachment below.
      primaryMetric: form.metricName
        ? { name: form.metricName, unit: form.metricUnit, start: 0, current: 0, target: 0 }
        : undefined,
    });
    const created = await r.json();
    if (form.metricName && form.metricTarget !== "" && created.id && created.primaryMetric?.id) {
      await fetch(`/api/goals/${created.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ targetMetricId: created.primaryMetric.id, targetValue: Number(form.metricTarget), targetDirection: form.metricDirection }) });
    }
    if (form.area && created.id) {
      await fetch(`/api/goals/${created.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ area: form.area }) });
    }
    setForm({ title: "", why: "", metricName: "", metricUnit: "", metricTarget: "", metricDirection: "at-or-above", area: "", deadline: "", importance: "medium" });
    setNote("Goal added."); load();
  }
  async function toggleTask(id: string, done: boolean) {
    await fetch("/api/tasks", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, done }) });
    load();
  }
  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    await post("/api/tasks", { title: taskTitle });
    setTaskTitle(""); load();
  }
  async function addCheckin(e: React.FormEvent) {
    e.preventDefault();
    await post("/api/checkins", { lookingFor: checkin.lookingFor, found: checkin.found, goalId: checkin.goalId || null });
    setCheckin({ lookingFor: "", found: "", goalId: "" });
    setNote("Check-in saved."); load();
  }
  async function saveVision() {
    await fetch("/api/vision", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ vision: visionDraft }) });
    setVision(visionDraft);
    setEditingVision(false); setNote("Vision saved.");
  }
  async function toggleHabit(id: string) {
    await fetch("/api/habits", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, day: today }) });
    load();
  }
  async function importFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const data = JSON.parse(await f.text());
    const r = await post("/api/import", data);
    const out = await r.json();
    setNote(r.ok ? `Imported ${out.added} new records.` : `Import failed: ${out.error}`);
    load();
  }

  const top = goals.filter((g) => !g.parentId && g.status !== "done");
  const dueGoals = top.filter((g) => g.checkinDue);
  const openTasks = tasks.filter((t) => !t.done);
  const goalTitle = (id?: string | null) => goals.find((g) => g.id === id)?.title;

  const goalCard = (g: Goal) => (
    <Card key={g.id} className="flex flex-col">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            {g.color && <span aria-hidden className="h-3.5 w-3.5 shrink-0 rounded-full border border-neutral-300" style={{ background: g.color }} />}
            <a href={`/manish/goals/${g.id}`} className="text-inherit no-underline hover:underline">{g.title}</a>
          </CardTitle>
          <ImportanceBadge value={g.importance} />
        </div>
        {g.why && <CardDescription>{g.why}</CardDescription>}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        {(g.checkinDue || g.favorite || g.area || deadlineLabel(g.deadline) || (g.tags ?? []).length > 0 || g.perpetual || (g.years ?? []).length > 0) && (
          <div className="flex flex-wrap gap-1.5">
            {g.checkinDue && <Badge>Check-in due</Badge>}
            {g.favorite && <Badge>♥ favorite</Badge>}
            {g.area && <Badge variant="outline">{g.area}</Badge>}
            {deadlineLabel(g.deadline) && <Badge>{deadlineLabel(g.deadline)}</Badge>}
            {(g.tags ?? []).map((t) => <Badge variant="outline" key={t}>#{t}</Badge>)}
          {g.perpetual && <Badge variant="secondary">Perpetual</Badge>}
          {(g.years ?? []).map((y) => <Badge variant="secondary" key={y}>{y}</Badge>)}
          </div>
        )}
        {[g.primaryMetric, ...g.secondaryMetrics].filter(Boolean).map((m) => {
          const metric = m as Metric;
          const objective = g.targetMetricId === metric.id && g.targetValue != null ? g.targetValue : (metric.target || null);
          const pct = objective != null && objective !== (metric.start ?? 0)
            ? Math.max(0, Math.min(100, Math.round(((metric.current - (metric.start ?? 0)) / (objective - (metric.start ?? 0))) * 100)))
            : metric.progress;
          return (
            <div className="flex flex-col gap-1.5" key={metric.id}>
              <div className="flex items-baseline justify-between gap-2.5">
                <span className="font-semibold">{metric.name}</span>
                <span className="whitespace-nowrap text-sm text-muted-foreground">
                  {objective != null ? `${metric.current} / ${objective} ${metric.unit}` : `${metric.current} ${metric.unit}`}
                </span>
              </div>
              {objective != null && <><Progress value={pct} /><span className="text-sm text-muted-foreground">{pct}% complete</span></>}
            </div>
          );
        })}
        {g.subgoals.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {g.subgoals.map((s) => (
              <Badge variant="outline" key={s.id}>
                <a href={`/manish/goals/${g.id}/subgoals/${s.id}`} className="text-inherit no-underline">↳ {s.title}</a>
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
      <CardFooter className="mt-auto"><a href={`/manish/goals/${g.id}`} className="text-sm">Open goal →</a></CardFooter>
    </Card>
  );

  const taskRow = (t: Task, withControls: boolean) => (
    <div key={t.id} className="flex min-h-11 items-center gap-2.5 py-2">
      <Checkbox checked={t.done} onCheckedChange={(c) => toggleTask(t.id, c === true)} aria-label={`Mark ${t.title} done`} />
      <span className={`flex-1 ${t.done ? "text-muted-foreground line-through" : ""}`}>
        {t.title}
        {t.goalId && goalTitle(t.goalId) ? <span className="text-sm text-muted-foreground"> · {goalTitle(t.goalId)}</span> : null}
        <> <ImportanceBadge value={t.importance} /></>
      </span>
      {withControls && (
        <RowActions title={t.title} importance={t.importance}
          onImportance={async (v) => { await fetch("/api/tasks", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: t.id, importance: v }) }); load(); }}
          onDelete={async () => { await fetch(`/api/tasks?id=${t.id}`, { method: "DELETE" }); load(); }} />
      )}
    </div>
  );

  const habitRow = (h: Habit, withControls: boolean) => (
    <div key={h.id} className="flex min-h-11 items-center gap-2.5 py-2">
      <Checkbox checked={h.days.includes(today)} onCheckedChange={() => toggleHabit(h.id)} aria-label={`Mark ${h.title} done today`} />
      <span className="flex-1">
        {h.title}{" "}
        <span className="text-sm text-muted-foreground">
          · {withControls ? `done ${h.days.length} days · ${h.days.includes(today) ? "done today" : "not yet today"}` : `${h.days.length} days total`}
        </span>
        <> <ImportanceBadge value={h.importance} /></>
      </span>
      {withControls && (
        <RowActions title={h.title} importance={h.importance}
          onImportance={async (v) => { await fetch("/api/habits", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: h.id, importance: v }) }); load(); }}
          onDelete={async () => { await fetch(`/api/habits?id=${h.id}`, { method: "DELETE" }); load(); }} />
      )}
    </div>
  );

  const viewHeader = (title: string) => (
    <div className="flex items-center gap-2.5">
      <h1>{title}</h1>
      <span className="pt-1">
        <PlusMenu items={[
          { label: "Add Goal", onSelect: () => setAddKind("goal") },
          { label: "Add Task", onSelect: () => setAddKind("task") },
          { label: "Add Habit", onSelect: () => setAddKind("habit") },
          { label: "Add Check-in", onSelect: () => setAddKind("checkin") },
        ]} />
      </span>
    </div>
  );

  return (
    <div className="shell">
      <Sidebar active={view} onNavigate={go} dueCount={dueGoals.length} />

      <main className="content">
        {note && <p className="mb-4"><Badge>{note}</Badge></p>}

        {view === "today" && (
          <>
            {viewHeader("Today")}
            <p className="sub">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>

            <h2>Check-ins due</h2>
            {dueGoals.length === 0
              ? <Card><CardContent className="pt-3.5"><p className="text-sm text-muted-foreground">No check-ins due. Set a cadence on a goal page to schedule them.</p></CardContent></Card>
              : <div className="grid">{dueGoals.map(goalCard)}</div>}

            <h2>Tasks</h2>
            <Card><CardContent className="divide-y pt-1">
              {openTasks.map((t) => taskRow(t, false))}
              {openTasks.length === 0 && <p className="py-1.5 text-sm text-muted-foreground">No open tasks.</p>}
            </CardContent></Card>

            <h2>Habits</h2>
            <Card><CardContent className="divide-y pt-1">
              {habits.map((h) => habitRow(h, false))}
              {habits.length === 0 && <p className="py-1.5 text-sm text-muted-foreground">No habits yet. Use + to add one.</p>}
            </CardContent></Card>

            <h2>Goals</h2>
            <div className="grid">{[...top].sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999")).map(goalCard)}</div>
          </>
        )}

        {view === "goals" && (
          <>
            {viewHeader("Goals")}
            {(() => {
              const all = top.flatMap((g) => [g.primaryMetric, ...g.secondaryMetrics].filter(Boolean).map((m) => ({ m: m as Metric, goal: g })));
              if (!all.length) return null;
              return (
                <div className="mb-3.5 flex gap-2 overflow-x-auto pb-1">
                  {all.map(({ m, goal: g }) => {
                    const vals = (m.logs ?? []).map((l) => l.value);
                    const lo = Math.min(...vals, m.current), hi = Math.max(...vals, m.current);
                    const span = hi - lo || 1;
                    const pts = vals.map((v, i) => `${vals.length === 1 ? 60 : (i / (vals.length - 1)) * 120},${34 - ((v - lo) / span) * 30}`).join(" ");
                    return (
                      <button key={m.id} type="button" onClick={() => setOpenMetric({ m, goalTitle: g.title })}
                        className="w-[160px] shrink-0 rounded-lg border bg-card p-2.5 text-left hover:bg-accent">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-xs font-semibold">{m.name}</span>
                          <span className="text-xs text-muted-foreground">{vals.length ? `${m.current} ${m.unit}` : "no value yet"}</span>
                        </span>
                        <svg viewBox="0 0 120 36" className="mt-1 h-9 w-full" aria-hidden>
                          {vals.length > 1
                            ? <polyline points={pts} fill="none" stroke="#a5b4fc" strokeWidth="2" />
                            : vals.length === 1
                              ? <circle cx="60" cy="18" r="3" fill="#a5b4fc" />
                              : <line x1="0" y1="18" x2="120" y2="18" stroke="#62666d" strokeDasharray="4 3" strokeWidth="1.5" />}
                        </svg>
                        <span className="text-xs text-muted-foreground">{g.title}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })()}
            <div className="my-3.5 flex flex-wrap gap-2">
              <Input className="min-w-[220px] flex-[2]" placeholder="Search goals, tags…" value={query} onChange={(e) => setQuery(e.target.value)} />
              <Select value={areaFilter || "__all"} onValueChange={(v) => setAreaFilter(v === "__all" ? "" : v)}>
                <SelectTrigger className="min-w-[180px] flex-1" aria-label="Life area filter"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all">All life areas</SelectItem>
                  {AREAS.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid">
              {top
                .filter((g) => !areaFilter || g.area === areaFilter)
                .filter((g) => !query || (g.title + " " + (g.why ?? "") + " " + (g.tags ?? []).join(" ")).toLowerCase().includes(query.toLowerCase()))
                .sort((a, b) => Number(b.favorite ?? false) - Number(a.favorite ?? false))
                .map(goalCard)}
            </div>

          </>
        )}

        {view === "tasks" && (
          <>
            {viewHeader("Tasks")}
            <Card><CardContent className="pt-1">
              <div className="divide-y">
                {tasks.map((t) => taskRow(t, true))}
                {tasks.length === 0 && <p className="py-1.5 text-sm text-muted-foreground">No tasks yet. Use + to add one.</p>}
              </div>
            </CardContent></Card>
          </>
        )}

        {view === "habits" && (
          <>
            {viewHeader("Habits")}
            <Card><CardContent className="pt-1">
              <div className="divide-y">
                {habits.map((h) => habitRow(h, true))}
                {habits.length === 0 && <p className="py-1.5 text-sm text-muted-foreground">No habits yet. Use + to add one.</p>}
              </div>
            </CardContent></Card>
          </>
        )}

        {view === "checkins" && (
          <>
            {viewHeader("Check-ins")}
            {checkins.length === 0 && <Card><CardContent className="pt-3.5"><p className="text-sm text-muted-foreground">No check-ins yet. Use + to add one.</p></CardContent></Card>}
            <div className="grid">
              {checkins.map((c) => (
                <Card key={c.id}>
                  <CardHeader>
                    <p className="eyebrow">{c.goalId && goalTitle(c.goalId) ? goalTitle(c.goalId) : "Check-in"}</p>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-2">
                    {c.lookingFor && <p><b>Worked on:</b> {c.lookingFor}</p>}
                    {c.found && <p><b>Update:</b> {c.found}</p>}
                    <p className="text-sm text-muted-foreground">{new Date(c.createdAt).toLocaleString()}</p>
                    <div><RowActions title={c.lookingFor || "this check-in"}
                      onDelete={async () => { await fetch(`/api/checkins?id=${c.id}`, { method: "DELETE" }); load(); }} /></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}

        {view === "vision" && (
          <>
            <h1>Vision</h1>
            <Card><CardContent className="flex flex-col items-start gap-3 pt-3.5">
              <p className="text-lg leading-normal">{vision || "No vision written yet."}</p>
              <button type="button" aria-label="Edit vision" title="Edit vision"
                onClick={() => { setVisionDraft(vision); setEditingVision(true); }}
                className="inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs text-muted-foreground hover:bg-accent hover:text-foreground">
                <Pencil size={13} /> Edit
              </button>
            </CardContent></Card>
            <h2>Life areas</h2>
            <div className="grid">
              {AREAS.map((a) => {
                const inArea = top.filter((g) => g.area === a);
                return (
                  <Card key={a}>
                    <CardHeader><CardTitle>{a}</CardTitle></CardHeader>
                    <CardContent className="flex flex-col gap-1">
                      {inArea.length === 0
                        ? <p className="text-sm text-muted-foreground">No goals in this area.</p>
                        : inArea.map((g) => <p key={g.id}><a href={`/manish/goals/${g.id}`}>{g.title}</a></p>)}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </>
        )}

        {view === "settings" && (
          <>
            <h1>Settings</h1>
            <Card><CardContent className="flex flex-col items-start gap-3 pt-3.5">
              <div className="flex flex-col gap-1">
                <p><b>Account:</b> admin@manishsinha.me <span className="text-sm text-muted-foreground">(sign-in comes later)</span></p>
                <p><b>Storage:</b> {storage ? storage[0].toUpperCase() + storage.slice(1) : "…"}</p>
              </div>
              <Button asChild><a href="/api/export" className="!text-white hover:no-underline">Export my data (JSON)</a></Button>
              <div>
                <Button variant="outline" type="button" onClick={() => importRef.current?.click()}>Import an export file</Button>
                <input ref={importRef} type="file" accept="application/json" className="hidden" aria-hidden="true" tabIndex={-1} onChange={importFile} />
              </div>
              <Separator />
              <p className="text-sm text-muted-foreground">
                API: <a href="/docs">docs</a> · <a href="/api/openapi.json">OpenAPI</a> · <a href="/llms.txt">llms.txt</a>
              </p>
            </CardContent></Card>
          </>
        )}

        <Dialog open={addKind !== null} onOpenChange={(o) => { if (!o) setAddKind(null); }}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogTitle>{addKind === "goal" ? "Add Goal" : addKind === "task" ? "Add Task" : addKind === "habit" ? "Add Habit" : "Add Check-in"}</DialogTitle>
            <DialogDescription>Fill this in and save.</DialogDescription>
            {addKind === "goal" && (
              <form onSubmit={async (e) => { await addGoal(e); setAddKind(null); }} className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label>Goal name</Label>
                  <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Run a 10K" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Why does it matter? (optional)</Label>
                  <Input value={form.why} onChange={(e) => setForm({ ...form, why: e.target.value })} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Life area</Label>
                  <Select value={form.area || "__none"} onValueChange={(v) => setForm({ ...form, area: v === "__none" ? "" : v })}>
                    <SelectTrigger aria-label="Life area"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none">None</SelectItem>
                      {AREAS.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Deadline (optional)</Label>
                  <Input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
                </div>
                <ImportanceSelect fullWidth value={form.importance} onChange={(v) => setForm({ ...form, importance: v })} />
                <div className="flex flex-col gap-1.5">
                  <Label>Metric (optional)</Label>
                  <Input value={form.metricName} onChange={(e) => setForm({ ...form, metricName: e.target.value })} placeholder="e.g. Happy users" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Unit</Label>
                  <UnitSelect value={form.metricUnit} onChange={(v) => setForm({ ...form, metricUnit: v })} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Objective number for this goal (optional)</Label>
                  <Input type="number" step="any" value={form.metricTarget} onChange={(e) => setForm({ ...form, metricTarget: e.target.value })} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Complete when metric is</Label>
                  <Select value={form.metricDirection} onValueChange={(v) => setForm({ ...form, metricDirection: v })}>
                    <SelectTrigger aria-label="Complete when metric is"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="at-or-above">at or above</SelectItem>
                      <SelectItem value="at-or-below">at or below</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col items-start gap-2 sm:col-span-2">
                  <Button type="submit">Add goal</Button>
                  <p className="text-sm text-muted-foreground">The metric itself has no goal; the objective number belongs to this goal. Leave it empty for no objective. You can add metrics, subgoals, tasks and photos on the goal page.</p>
                </div>
              </form>
            )}
            {addKind === "task" && (
              <form className="mt-3 flex flex-col gap-3" onSubmit={async (e) => { await addTask(e); setAddKind(null); }}>
                <div className="flex flex-col gap-1.5"><Label>Task name</Label>
                  <Input required autoFocus value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Task name" /></div>
                <Button type="submit">Add task</Button>
              </form>
            )}
            {addKind === "habit" && (
              <form className="mt-3 flex flex-col gap-3" onSubmit={async (e) => { e.preventDefault(); await post("/api/habits", { title: habitTitle }); setHabitTitle(""); setAddKind(null); load(); }}>
                <div className="flex flex-col gap-1.5"><Label>Habit name</Label>
                  <Input required autoFocus value={habitTitle} onChange={(e) => setHabitTitle(e.target.value)} placeholder="e.g. Evening walk" /></div>
                <Button type="submit">Add habit</Button>
              </form>
            )}
            {addKind === "checkin" && (
              <form className="mt-3 flex flex-col gap-3" onSubmit={async (e) => { await addCheckin(e); setAddKind(null); }}>
                <div className="flex flex-col gap-1.5">
                  <Label>Goal (optional)</Label>
                  <Select value={checkin.goalId || "__general"} onValueChange={(v) => setCheckin({ ...checkin, goalId: v === "__general" ? "" : v })}>
                    <SelectTrigger aria-label="Goal"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__general">General check-in</SelectItem>
                      {top.map((g) => <SelectItem key={g.id} value={g.id}>{g.title}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5"><Label>What did you work on?</Label>
                  <Input autoFocus value={checkin.lookingFor} onChange={(e) => setCheckin({ ...checkin, lookingFor: e.target.value })} /></div>
                <div className="flex flex-col gap-1.5"><Label>What happened? Progress, problems, notes</Label>
                  <Textarea rows={3} value={checkin.found} onChange={(e) => setCheckin({ ...checkin, found: e.target.value })} /></div>
                <Button type="submit">Save check-in</Button>
              </form>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={editingVision} onOpenChange={(o) => { if (!o) setEditingVision(false); }}>
          <DialogContent>
            <DialogTitle>Edit vision</DialogTitle>
            <DialogDescription>Where you want life to go.</DialogDescription>
            <form className="mt-3 flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); saveVision(); }}>
              <div className="flex flex-col gap-1.5">
                <Label>Your vision</Label>
                <Textarea rows={4} value={visionDraft} onChange={(e) => setVisionDraft(e.target.value)} autoFocus />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditingVision(false)}>Cancel</Button>
                <Button type="submit">Save vision</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
        <Dialog open={openMetric !== null} onOpenChange={(o) => { if (!o) setOpenMetric(null); }}>
          <DialogContent>
            <DialogTitle>{openMetric?.m.name}</DialogTitle>
            <DialogDescription>{openMetric?.goalTitle} · {openMetric?.m.logs?.length ? `${openMetric.m.current} ${openMetric.m.unit}` : "no value yet"}</DialogDescription>
            <form className="mt-3 flex flex-col gap-3" onSubmit={async (e) => {
              e.preventDefault();
              if (!openMetric || metricLog === "") return;
              await fetch(`/api/metrics/${openMetric.m.id}/logs`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ value: Number(metricLog) }) });
              setMetricLog(""); setOpenMetric(null); load();
            }}>
              <div className="flex flex-col gap-1.5"><Label>Log a new value</Label>
                <Input type="number" step="any" autoFocus value={metricLog} onChange={(e) => setMetricLog(e.target.value)} /></div>
              <Button type="submit">Log it</Button>
            </form>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}

export default Home;
