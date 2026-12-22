"use client";
import { useCallback, useEffect, useState } from "react";
import { ImportanceBadge, ImportanceSelect } from "@/components/importance";
import { UnitSelect } from "@/components/unit-select";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

type Metric = { id: string; name: string; unit: string; current: number; target: number; progress: number };
type Goal = {
  id: string; title: string; why?: string; parentId?: string | null; status: string;
  primaryMetric: Metric | null; secondaryMetrics: Metric[];
  subgoals: { id: string; title: string }[];
  tasks: { id: string; title: string; done: boolean }[];
  checkinDue?: boolean; checkinCadence?: string | null;
  area?: string | null; tags?: string[]; favorite?: boolean; deadline?: string | null; importance?: string;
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
type View = "today" | "goals" | "tasks" | "habits" | "checkins" | "vision" | "settings";
const NAV: { id: View; label: string; icon: string }[] = [
  { id: "today", label: "Today", icon: "◐" },
  { id: "goals", label: "Goals", icon: "◎" },
  { id: "tasks", label: "Tasks", icon: "☑" },
  { id: "habits", label: "Habits", icon: "↻" },
  { id: "checkins", label: "Check-ins", icon: "✎" },
  { id: "vision", label: "Vision", icon: "◉" },
  { id: "settings", label: "Settings", icon: "⚙" },
];

export default function Home() {
  const [view, setView] = useState<View>("today");
  const [goals, setGoals] = useState<Goal[]>([]);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [vision, setVision] = useState("");
  const [editingVision, setEditingVision] = useState(false);
  const [storage, setStorage] = useState("");
  const [note, setNote] = useState("");
  const [form, setForm] = useState({ title: "", why: "", metricName: "", metricUnit: "", metricTarget: "100", area: "", deadline: "", importance: "medium" });
  const [checkin, setCheckin] = useState({ lookingFor: "", found: "", goalId: "" });
  const [habitTitle, setHabitTitle] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [query, setQuery] = useState("");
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
      primaryMetric: form.metricName
        ? { name: form.metricName, unit: form.metricUnit, start: 0, current: 0, target: Number(form.metricTarget) }
        : undefined,
    });
    const created = await r.json();
    if (form.area && created.id) {
      await fetch(`/api/goals/${created.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ area: form.area }) });
    }
    setForm({ title: "", why: "", metricName: "", metricUnit: "", metricTarget: "100", area: "", deadline: "", importance: "medium" });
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
    await fetch("/api/vision", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ vision }) });
    setEditingVision(false); setNote("Vision saved.");
  }
  async function toggleHabit(id: string) {
    await fetch("/api/habits", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, day: today }) });
    load();
  }
  async function importFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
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
          <CardTitle><a href={`/goals/${g.id}`} style={{ color: "inherit", textDecoration: "none" }}>{g.title}</a></CardTitle>
          <ImportanceBadge value={g.importance} />
        </div>
        {g.why && <CardDescription>{g.why}</CardDescription>}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
      {(g.checkinDue || g.favorite || g.area || deadlineLabel(g.deadline) || (g.tags ?? []).length > 0) && (
        <div className="flex flex-wrap gap-1.5">
          {g.checkinDue && <Badge>Check-in due</Badge>}
          {g.favorite && <Badge>♥ favorite</Badge>}
          {g.area && <Badge variant="outline">{g.area}</Badge>}
          {deadlineLabel(g.deadline) && <Badge>{deadlineLabel(g.deadline)}</Badge>}
          {(g.tags ?? []).map((t) => <Badge variant="outline" key={t}>#{t}</Badge>)}
        </div>
      )}
      {g.primaryMetric && (
        <div className="metric">
          <div className="row">
            <span className="name">{g.primaryMetric.name} (primary)</span>
            <span className="val">{g.primaryMetric.current} / {g.primaryMetric.target} {g.primaryMetric.unit}</span>
          </div>
          <Progress value={g.primaryMetric.progress} />
          <span className="small">{g.primaryMetric.progress}% complete</span>
        </div>
      )}
      {g.secondaryMetrics.map((m) => (
        <div className="metric" key={m.id}>
          <div className="row">
            <span className="name">{m.name} (secondary)</span>
            <span className="val">{m.current} / {m.target} {m.unit}</span>
          </div>
          <Progress value={m.progress} />
        </div>
      ))}
      {g.subgoals.length > 0 && <div className="flex flex-wrap gap-1.5">{g.subgoals.map((s) => <a className="badge" key={s.id} href={`/goals/${s.id}`}>↳ {s.title}</a>)}</div>}
      </CardContent>
      <CardFooter className="mt-auto"><a href={`/goals/${g.id}`} className="text-sm">Open goal →</a></CardFooter>
    </Card>
  );

  const checkinForm = (
    <form className="card" onSubmit={addCheckin} style={{ marginBottom: 18 }}>
      <label>Goal (optional)</label>
      <select value={checkin.goalId} onChange={(e) => setCheckin({ ...checkin, goalId: e.target.value })}>
        <option value="">General check-in</option>
        {top.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
      </select>
      <label>What did you work on?</label>
      <input value={checkin.lookingFor} onChange={(e) => setCheckin({ ...checkin, lookingFor: e.target.value })} />
      <label>What happened? Progress, problems, notes</label>
      <textarea rows={2} value={checkin.found} onChange={(e) => setCheckin({ ...checkin, found: e.target.value })} />
      <p><Button type="submit">Save check-in</Button></p>
    </form>
  );

  return (
    <div className="shell">
      <aside className="sidebar">
        <nav>
          {NAV.map((n) => (
            <button key={n.id} className={`navitem ${view === n.id ? "active" : ""}`} onClick={() => go(n.id)}>
              <span className="navicon">{n.icon}</span> {n.label}
              {n.id === "today" && dueGoals.length > 0 && <span className="badge gold" style={{ marginLeft: "auto" }}>{dueGoals.length} due</span>}
            </button>
          ))}
        </nav>
        <div className="sidefoot">
          <p className="small">admin@manishsinha.me</p>
          <p className="small">Storage: {storage || "…"}</p>
        </div>
      </aside>

      <main className="content">
        {note && <p className="badge gold">{note}</p>}

        {view === "today" && (
          <>
            <h1>Today</h1>
            <p className="sub">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>

            <h2>Check-ins due</h2>
            {dueGoals.length === 0
              ? <p className="small">No check-ins due. Set a cadence on a goal page to schedule them.</p>
              : <div className="grid">{dueGoals.map(goalCard)}</div>}

            <h2>Tasks</h2>
            <div className="card">
              {openTasks.map((t) => (
                <label className="task" key={t.id}>
                  <input type="checkbox" style={{ width: "auto" }} checked={t.done} onChange={(e) => toggleTask(t.id, e.target.checked)} />
                  <span>{t.title}{t.goalId && goalTitle(t.goalId) ? <span className="small"> · {goalTitle(t.goalId)}</span> : null} <ImportanceBadge value={t.importance} /></span>
                </label>
              ))}
              {openTasks.length === 0 && <p className="small">No open tasks.</p>}
            </div>

            <h2>Habits</h2>
            <div className="card">
              {habits.map((h) => (
                <label className="task" key={h.id}>
                  <input type="checkbox" style={{ width: "auto" }} checked={h.days.includes(today)} onChange={() => toggleHabit(h.id)} />
                  <span>{h.title} <span className="small">· {h.days.length} days total</span> <ImportanceBadge value={h.importance} /></span>
                </label>
              ))}
              {habits.length === 0 && <p className="small">No habits yet. Add one in Habits.</p>}
            </div>

            <h2>Goals</h2>
            <div className="grid">{[...top].sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999")).map(goalCard)}</div>
          </>
        )}

        {view === "goals" && (
          <>
            <h1>Goals</h1>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "14px 0" }}>
              <input style={{ flex: 2 }} placeholder="Search goals, tags…" value={query} onChange={(e) => setQuery(e.target.value)} />
              <select style={{ flex: 1 }} value={areaFilter} onChange={(e) => setAreaFilter(e.target.value)}>
                <option value="">All life areas</option>
                {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div className="grid">
              {top
                .filter((g) => !areaFilter || g.area === areaFilter)
                .filter((g) => !query || (g.title + " " + (g.why ?? "") + " " + (g.tags ?? []).join(" ")).toLowerCase().includes(query.toLowerCase()))
                .sort((a, b) => Number(b.favorite ?? false) - Number(a.favorite ?? false))
                .map(goalCard)}
            </div>

            <h2>Add a goal</h2>
            <form className="card" onSubmit={addGoal}>
              <label>Goal name</label>
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Run a 10K" />
              <label>Why does it matter? (optional)</label>
              <input value={form.why} onChange={(e) => setForm({ ...form, why: e.target.value })} />
              <label>Life area</label>
              <select value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })}>
                <option value="">None</option>
                {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
              <label>Deadline (optional)</label>
              <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
              <p style={{ marginTop: 12 }}><ImportanceSelect value={form.importance} onChange={(v) => setForm({ ...form, importance: v })} /></p>
              <label>Primary metric (optional)</label>
              <input value={form.metricName} onChange={(e) => setForm({ ...form, metricName: e.target.value })} placeholder="e.g. Happy users" />
              <label>Unit</label>
              <UnitSelect value={form.metricUnit} onChange={(v) => setForm({ ...form, metricUnit: v })} />
              <label>Target</label>
              <input type="number" value={form.metricTarget} onChange={(e) => setForm({ ...form, metricTarget: e.target.value })} />
              <p><Button type="submit">Add goal</Button></p>
              <p className="small">You can add secondary metrics, subgoals, tasks and photos on the goal page.</p>
            </form>
          </>
        )}

        {view === "tasks" && (
          <>
            <h1>Tasks</h1>
            <div className="card">
              {tasks.map((t) => (
                <label className={`task ${t.done ? "done" : ""}`} key={t.id}>
                  <input type="checkbox" style={{ width: "auto" }} checked={t.done} onChange={(e) => toggleTask(t.id, e.target.checked)} />
                  <span style={{ flex: 1 }}>{t.title}{t.goalId && goalTitle(t.goalId) ? <span className="small"> · {goalTitle(t.goalId)}</span> : null}</span>
                  <ImportanceSelect value={t.importance} label="" onChange={async (v) => { await fetch("/api/tasks", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: t.id, importance: v }) }); load(); }} />
                  <button className="ghost" type="button" aria-label="Delete task" style={{ minHeight: 32, padding: "2px 12px" }} onClick={async (e) => { e.preventDefault(); await fetch(`/api/tasks?id=${t.id}`, { method: "DELETE" }); load(); }}>✕</button>
                </label>
              ))}
              {tasks.length === 0 && <p className="small">No tasks yet.</p>}
              <form onSubmit={addTask} style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <input required value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Task name" />
                <Button type="submit">Add task</Button>
              </form>
            </div>
          </>
        )}

        {view === "habits" && (
          <>
            <h1>Habits</h1>
            <div className="card">
              {habits.map((h) => (
                <label className="task" key={h.id}>
                  <input type="checkbox" style={{ width: "auto" }} checked={h.days.includes(today)} onChange={() => toggleHabit(h.id)} />
                  <span style={{ flex: 1 }}>{h.title} <span className="small">· done {h.days.length} days · {h.days.includes(today) ? "done today" : "not yet today"}</span></span>
                  <ImportanceSelect value={h.importance} label="" onChange={async (v) => { await fetch("/api/habits", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: h.id, importance: v }) }); load(); }} />
                  <button className="ghost" type="button" aria-label="Delete habit" style={{ minHeight: 32, padding: "2px 12px" }} onClick={async (e) => { e.preventDefault(); await fetch(`/api/habits?id=${h.id}`, { method: "DELETE" }); load(); }}>✕</button>
                </label>
              ))}
              {habits.length === 0 && <p className="small">No habits yet.</p>}
              <form onSubmit={async (e) => { e.preventDefault(); await post("/api/habits", { title: habitTitle }); setHabitTitle(""); load(); }}
                style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <input required value={habitTitle} onChange={(e) => setHabitTitle(e.target.value)} placeholder="e.g. Evening walk" />
                <Button type="submit">Add habit</Button>
              </form>
            </div>
          </>
        )}

        {view === "checkins" && (
          <>
            <h1>Check-ins</h1>
            {checkinForm}
            <div className="grid">
              {checkins.map((c) => (
                <article className="card" key={c.id}>
                  <p className="eyebrow">{c.goalId && goalTitle(c.goalId) ? goalTitle(c.goalId) : "Check-in"}</p>
                  {c.lookingFor && <p><b>Worked on:</b> {c.lookingFor}</p>}
                  {c.found && <p><b>Update:</b> {c.found}</p>}
                  <p className="small">{new Date(c.createdAt).toLocaleString()}</p>
                  <p><button className="ghost" type="button" aria-label="Delete check-in" onClick={async () => { await fetch(`/api/checkins?id=${c.id}`, { method: "DELETE" }); load(); }}>Delete check-in</button></p>
                </article>
              ))}
            </div>
          </>
        )}

        {view === "vision" && (
          <>
            <h1>Vision</h1>
            <div className="card">
              {!editingVision ? (
                <>
                  <p style={{ fontSize: 18, lineHeight: 1.5, margin: "4px 0" }}>{vision || "No vision written yet."}</p>
                  <p>
                    <button className="ghost" onClick={() => setEditingVision(true)} aria-label="Edit vision" title="Edit vision">✎ Edit</button>
                  </p>
                </>
              ) : (
                <>
                  <label>Your vision — where you want life to go</label>
                  <textarea rows={4} value={vision} onChange={(e) => setVision(e.target.value)} autoFocus />
                  <p style={{ display: "flex", gap: 8 }}>
                    <button onClick={saveVision}>Save vision</button>
                    <button className="ghost" onClick={() => { setEditingVision(false); load(); }}>Cancel</button>
                  </p>
                </>
              )}
            </div>
            <h2>Life areas</h2>
            <div className="grid">
              {AREAS.map((a) => {
                const inArea = top.filter((g) => g.area === a);
                return (
                  <article className="card" key={a}>
                    <h3>{a}</h3>
                    {inArea.length === 0
                      ? <p className="small">No goals in this area.</p>
                      : inArea.map((g) => <p key={g.id} style={{ margin: "4px 0" }}><a href={`/goals/${g.id}`}>{g.title}</a></p>)}
                  </article>
                );
              })}
            </div>
          </>
        )}

        {view === "settings" && (
          <>
            <h1>Settings</h1>
            <div className="card">
              <p><b>Account:</b> admin@manishsinha.me <span className="small">(sign-in comes later)</span></p>
              <p><b>Storage:</b> {storage}</p>
              <p><a className="btn" href="/api/export">Export my data (JSON)</a></p>
              <label>Import an export file</label>
              <input type="file" accept="application/json" onChange={importFile} style={{ maxWidth: 360 }} />
              <p className="small" style={{ marginTop: 16 }}>
                API: <a href="/docs">docs</a> · <a href="/api/openapi.json">OpenAPI</a> · <a href="/llms.txt">llms.txt</a>
              </p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
