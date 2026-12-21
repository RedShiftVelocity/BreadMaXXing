"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ImportanceBadge, ImportanceSelect } from "@/components/importance";

type Metric = { importance?: string; id: string; name: string; unit: string; start: number; current: number; target: number; progress: number; logs: { at: string; value: number; note?: string }[] };
type Goal = {
  id: string; title: string; why?: string; parentId?: string | null; status: string;
  primaryMetric: Metric | null; secondaryMetrics: Metric[];
  subgoals: { id: string; title: string }[];
  tasks: { id: string; title: string; done: boolean; importance?: string }[];
  attachments: { id: string; url: string; name: string }[];
  connections: { id: string; type: string; fromLabel: string; toLabel: string; note?: string }[];
  checkinCadence?: string | null; checkinDue?: boolean;
  area?: string | null; tags?: string[]; favorite?: boolean; deadline?: string | null; importance?: string;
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
  const [sec, setSec] = useState({ name: "", unit: "", target: "100" });
  const [taskTitle, setTaskTitle] = useState("");
  const [subTitle, setSubTitle] = useState("");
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

  if (!goal) return <main className="wrap"><p className="small">Loading goal… <a href="/#goals">Back to goals</a></p></main>;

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
    await post("/api/metrics", { goalId: goal!.id, role: "secondary", name: sec.name, unit: sec.unit, start: 0, current: 0, target: Number(sec.target) });
    setSec({ name: "", unit: "", target: "100" }); setNote("Secondary metric added."); load();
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
      <aside className="sidebar">
        <p className="brand">BreadMaXXing</p>
        <p className="small" style={{ marginTop: 0 }}>Goal planner</p>
        <nav>
          {[["today", "◐", "Today"], ["goals", "◎", "Goals"], ["tasks", "☑", "Tasks"], ["habits", "↻", "Habits"], ["checkins", "✎", "Check-ins"], ["vision", "◉", "Vision"], ["settings", "⚙", "Settings"]].map(([v, icon, label]) => (
            <a key={v} href={`/#${v}`} className={`navitem ${v === "goals" ? "active" : ""}`} style={{ textDecoration: "none" }}>
              <span className="navicon">{icon}</span> {label}
            </a>
          ))}
        </nav>
      </aside>
    <main className="content">
      <p className="eyebrow">{goal.parentId ? "Subgoal" : "Goal"} · <a href="/#goals">back to goals</a></p>
      <h1>{goal.title}</h1>
      {goal.why && <p className="sub">{goal.why}</p>}
      {note && <p className="badge gold">{note}</p>}
      <p>
        {goal.checkinDue && <span className="badge gold">Check-in due</span>}{" "}
        <label style={{ display: "inline" }}>Check in </label>
        <select value={goal.checkinCadence ?? ""} style={{ width: "auto", display: "inline-block" }}
          onChange={async (e) => {
            await fetch(`/api/goals/${goal.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ checkinCadence: e.target.value || null }) });
            setNote(e.target.value ? `Check-ins set to ${e.target.value}.` : "Check-ins off for this goal.");
            load();
          }}>
          <option value="">whenever</option>
          <option value="daily">daily</option>
          <option value="weekly">weekly</option>
          <option value="monthly">monthly</option>
        </select>
      </p>

      <div className="card" style={{ marginTop: 14 }}>
        <div className="actionbar">
          <button className="ghost" onClick={async () => { await patch(`/api/goals/${goal.id}`, { favorite: !goal.favorite }); load(); }}>
            {goal.favorite ? "♥ Favorited" : "♡ Favorite"}
          </button>
          <button className="ghost" onClick={() => { setEditForm({ title: goal.title, why: goal.why ?? "" }); setEditing(!editing); }}>Edit</button>
          <button className="ghost" onClick={async () => {
            await patch(`/api/goals/${goal.id}`, { status: goal.status === "done" ? "active" : "done" });
            setNote(goal.status === "done" ? "Goal reopened." : "Goal marked done."); load();
          }}>{goal.status === "done" ? "Reopen" : "Mark done"}</button>
          <button className="ghost" onClick={async () => {
            if (!confirm(`Delete "${goal.title}" and its metrics? This cannot be undone.`)) return;
            await fetch(`/api/goals/${goal.id}`, { method: "DELETE" });
            location.href = "/";
          }}>Delete</button>
        </div>
        <div className="fieldgrid">
          <span className="field"><span className="small" style={{ fontWeight: 500, color: "#444" }}>Life area</span>
          <select value={goal.area ?? ""} style={{ width: "auto" }} onChange={async (e) => { await patch(`/api/goals/${goal.id}`, { area: e.target.value || null }); load(); }}>
            <option value="">Life area…</option>
            {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
          </select></span>
          <ImportanceSelect value={goal.importance} onChange={async (v) => { await patch(`/api/goals/${goal.id}`, { importance: v }); setNote(`Importance set to ${v}.`); load(); }} />
          <span className="field"><span className="small" style={{ fontWeight: 500, color: "#444" }}>Deadline</span>
          <input type="date" value={goal.deadline ?? ""}
            onChange={async (e) => { await patch(`/api/goals/${goal.id}`, { deadline: e.target.value || null }); setNote(e.target.value ? `Deadline set to ${e.target.value}.` : "Deadline removed."); load(); }} /></span>
          <span className="field field-wide"><span className="small" style={{ fontWeight: 500, color: "#444" }}>Tags</span>
          <input className="tagsinput" placeholder="tags, comma separated" defaultValue={(goal.tags ?? []).join(", ")}
            onBlur={async (e) => { await patch(`/api/goals/${goal.id}`, { tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) }); load(); }} /></span>
        </div>
      </div>

      {editing && (
        <form className="card" style={{ marginTop: 14 }} onSubmit={async (e) => {
          e.preventDefault();
          await patch(`/api/goals/${goal.id}`, { title: editForm.title, why: editForm.why });
          setEditing(false); setNote("Goal updated."); load();
        }}>
          <label>Goal name</label>
          <input required value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
          <label>Why it matters</label>
          <input value={editForm.why} onChange={(e) => setEditForm({ ...editForm, why: e.target.value })} />
          <p style={{ display: "flex", gap: 8 }}>
            <button type="submit">Save</button>
            <button type="button" className="ghost" onClick={() => setEditing(false)}>Cancel</button>
          </p>
        </form>
      )}

      <h2>Metrics</h2>
      <div className="grid">
        {metrics.map((m, i) => (
          <article className="card" key={m.id}>
            <div className="metric">
              <div className="row">
                <span className="name">{m.name} {i === 0 && goal.primaryMetric ? "(primary)" : "(secondary)"}</span>
                <span className="val">{m.current} / {m.target} {m.unit}</span>
              </div>
              <div className="bar"><i style={{ width: `${m.progress}%` }} /></div>
              <span className="small">{m.progress}% complete · started at {m.start}</span> <ImportanceBadge value={m.importance} />
            </div>
            <Spark m={m} />
            <p className="small" style={{ margin: "2px 0" }}>Trend — dashed line is the target ({m.target} {m.unit})</p>
            {m.logs.slice(-3).map((l, j) => (
              <p className="small" key={j}>{new Date(l.at).toLocaleDateString()} — {l.value} {m.unit}{l.note ? ` · ${l.note}` : ""}</p>
            ))}
            <label>Log a new value</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input type="number" step="any" value={logVals[m.id] ?? ""}
                onChange={(e) => setLogVals({ ...logVals, [m.id]: e.target.value })} placeholder={String(m.current)} />
              <button onClick={() => logMetric(m)}>Log it</button>
            </div>
            <p style={{ display: "flex", gap: 8 }}>
              {!(i === 0 && goal.primaryMetric) && (
                <button className="ghost" onClick={async () => { await patch("/api/metrics", { id: m.id, promote: true }); setNote(`${m.name} is now the primary metric.`); load(); }}>Make primary</button>
              )}
              <ImportanceSelect value={m.importance} label="" onChange={async (v) => { await patch("/api/metrics", { id: m.id, importance: v }); load(); }} />
              <button className="ghost" onClick={async () => {
                if (!confirm(`Delete metric "${m.name}"?`)) return;
                await fetch(`/api/metrics?id=${m.id}`, { method: "DELETE" }); load();
              }}>Delete metric</button>
            </p>
          </article>
        ))}
        <form className="card" onSubmit={addSecondary}>
          <h3>Add a secondary metric</h3>
          <label>Name</label>
          <input required value={sec.name} onChange={(e) => setSec({ ...sec, name: e.target.value })} placeholder="e.g. Sleep" />
          <label>Unit</label>
          <input value={sec.unit} onChange={(e) => setSec({ ...sec, unit: e.target.value })} placeholder="hrs, kg, chapters…" />
          <label>Target</label>
          <input type="number" step="any" value={sec.target} onChange={(e) => setSec({ ...sec, target: e.target.value })} />
          <p><button type="submit">Add metric</button></p>
          <p className="small">Only the primary metric counts toward goal progress.</p>
        </form>
      </div>

      <h2>Tasks</h2>
      <div className="card">
        {goal.tasks.map((t) => (
          <label className={`task ${t.done ? "done" : ""}`} key={t.id}>
            <input type="checkbox" checked={t.done} style={{ width: "auto" }} onChange={(e) => toggleTask(t.id, e.target.checked)} />
            <span style={{ flex: 1 }}>{t.title} <ImportanceBadge value={t.importance} /></span>
            <ImportanceSelect value={t.importance} label="" onChange={async (v) => { await patch("/api/tasks", { id: t.id, importance: v }); load(); }} />
            <button className="ghost" type="button" aria-label="Delete task" style={{ minHeight: 32, padding: "2px 12px" }} onClick={async (e) => { e.preventDefault(); await fetch(`/api/tasks?id=${t.id}`, { method: "DELETE" }); load(); }}>✕</button>
          </label>
        ))}
        {goal.tasks.length === 0 && <p className="small">No tasks yet.</p>}
        <form onSubmit={addTask} style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <input required value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Task name" />
          <button type="submit">Add</button>
        </form>
      </div>

      <h2>Subgoals</h2>
      <div className="card">
        {goal.subgoals.map((s) => <p key={s.id} style={{ margin: "6px 0" }}><a className="badge" href={`/goals/${s.id}`}>↳ {s.title}</a></p>)}
        {goal.subgoals.length === 0 && <p className="small">No subgoals yet.</p>}
        <form onSubmit={addSubgoal} style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <input required value={subTitle} onChange={(e) => setSubTitle(e.target.value)} placeholder="Subgoal name" />
          <button type="submit">Add subgoal</button>
        </form>
      </div>

      <h2>Photos &amp; attachments</h2>
      <div className="card">
        <div className="grid">
          {goal.attachments.map((a) => (
            <div key={a.id}>
            <a href={a.url} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.url} alt={a.name} style={{ width: "100%", borderRadius: 14 }} />
              <span className="small">{a.name}</span>
            </a>
            <button className="ghost" onClick={async () => { await fetch(`/api/attachments?id=${a.id}`, { method: "DELETE" }); load(); }}>Remove</button>
            </div>
          ))}
        </div>
        {goal.attachments.length === 0 && <p className="small">No attachments yet.</p>}
        <label>Attach a photo or file (25 MB max)</label>
        <input type="file" onChange={attach} />
      </div>

      <h2>Linked goals</h2>
      <div className="card">
        {goal.connections.map((c) => (
          <p key={c.id}><span className="badge">{c.type}</span> {c.fromLabel} → {c.toLabel}{c.note ? <span className="small"> · {c.note}</span> : null}</p>
        ))}
        {goal.connections.length === 0 && <p className="small">No linked goals yet.</p>}
        <form onSubmit={addLink}>
          <label>Link this goal to another</label>
          <div className="actionbar">
            <select value={link.toId} onChange={(e) => setLink({ ...link, toId: e.target.value })} style={{ flex: 2 }}>
              <option value="">Choose a goal…</option>
              {allGoals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
            </select>
            <select value={link.type} onChange={(e) => setLink({ ...link, type: e.target.value })} style={{ flex: 1 }}>
              <option value="related-to">related to</option>
              <option value="depends-on">depends on</option>
              <option value="blocks">blocks</option>
              <option value="contributes-to">contributes to</option>
            </select>
            <button type="submit">Link goals</button>
          </div>
        </form>
      </div>

      <h2>Check-ins</h2>
      <form className="card" onSubmit={addCheckin}>
        <label>What did you work on?</label>
        <input value={checkin.lookingFor} onChange={(e) => setCheckin({ ...checkin, lookingFor: e.target.value })} />
        <label>What happened? Progress, problems, notes</label>
        <textarea rows={3} value={checkin.found} onChange={(e) => setCheckin({ ...checkin, found: e.target.value })} />
        <p><button type="submit">Save check-in</button></p>
        <p className="small">Short updates are fine.</p>
      </form>

      <footer><p>BreadMaXXing</p></footer>
    </main>
    </div>
  );
}
