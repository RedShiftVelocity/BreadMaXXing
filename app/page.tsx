"use client";
import { useCallback, useEffect, useState } from "react";

type Metric = { id: string; name: string; unit: string; current: number; target: number; progress: number };
type Goal = {
  id: string; title: string; why?: string; parentId?: string | null; status: string;
  primaryMetric: Metric | null; secondaryMetrics: Metric[];
  subgoals: { id: string; title: string }[];
  checkinDue?: boolean; checkinCadence?: string | null;
  area?: string | null; tags?: string[]; favorite?: boolean;
  tasks: { id: string; title: string; done: boolean }[];
};
type Checkin = { id: string; lookingFor?: string; found?: string; createdAt: string };
type Habit = { id: string; title: string; days: string[] };
const AREAS = ["Health", "Work", "Money", "Family", "Friends", "Learning", "Home", "Fun", "Spirit"];

export default function Home() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [form, setForm] = useState({ title: "", why: "", metricName: "", metricUnit: "", metricTarget: "100" });
  const [note, setNote] = useState("");
  const [storage, setStorage] = useState("");
  const [checkin, setCheckin] = useState({ lookingFor: "", found: "" });
  const [vision, setVision] = useState("");
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitTitle, setHabitTitle] = useState("");
  const [query, setQuery] = useState("");
  const [areaFilter, setAreaFilter] = useState("");
  const today = new Date().toISOString().slice(0, 10);

  const load = useCallback(async () => {
    const [g, c, v, h] = await Promise.all([
      fetch("/api/goals").then((r) => r.json()),
      fetch("/api/checkins").then((r) => r.json()),
      fetch("/api/vision").then((r) => r.json()),
      fetch("/api/habits").then((r) => r.json()),
    ]);
    setVision(v.vision ?? "");
    setHabits(h.habits ?? []);
    setGoals(g.goals ?? []);
    setStorage(g.storage ?? "");
    setCheckins(c.checkins ?? []);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function addGoal(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/goals", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: form.title, why: form.why || undefined,
        primaryMetric: form.metricName
          ? { name: form.metricName, unit: form.metricUnit, start: 0, current: 0, target: Number(form.metricTarget) }
          : undefined,
      }),
    });
    setForm({ title: "", why: "", metricName: "", metricUnit: "", metricTarget: "100" });
    setNote("Goal added.");
    load();
  }

  async function toggleTask(id: string, done: boolean) {
    await fetch("/api/tasks", {
      method: "PATCH", headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, done }),
    });
    load();
  }

  async function addCheckin(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/checkins", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(checkin) });
    setCheckin({ lookingFor: "", found: "" });
    setNote("Check-in saved.");
    load();
  }

  async function saveVision() {
    await fetch("/api/vision", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ vision }) });
    setNote("Vision saved.");
  }
  async function addHabit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/habits", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: habitTitle }) });
    setHabitTitle(""); load();
  }
  async function toggleHabit(id: string) {
    await fetch("/api/habits", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, day: today }) });
    load();
  }
  async function importFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const data = JSON.parse(await f.text());
    const r = await fetch("/api/import", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
    const out = await r.json();
    setNote(r.ok ? `Imported ${out.added} new records.` : `Import failed: ${out.error}`);
    load();
  }

  const top = goals.filter((g) => !g.parentId && g.status !== "done")
    .filter((g) => !areaFilter || g.area === areaFilter)
    .filter((g) => !query || (g.title + " " + (g.why ?? "") + " " + (g.tags ?? []).join(" ")).toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => Number(b.favorite ?? false) - Number(a.favorite ?? false));

  return (
    <main className="wrap">
      <p className="eyebrow">BreadMaXXing · Goal planner</p>
      <h1>Your goals</h1>
      <p className="sub">Set goals, track one primary metric plus secondary metrics, add subgoals and tasks, attach photos, and check in regularly.</p>
      <p className="small">Signed in as admin@manishsinha.me (auth comes later){storage ? ` · storage: ${storage}` : ""} · <a href="/docs">API docs</a> · <a href="/api/export">export my data</a></p>
      {note && <p className="badge gold">{note}</p>}

      <h2>Vision</h2>
      <div className="card">
        <textarea rows={2} value={vision} onChange={(e) => setVision(e.target.value)} />
        <p><button className="ghost" onClick={saveVision}>Save vision</button></p>
      </div>

      <h2>Goals</h2>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        <input style={{ flex: 2 }} placeholder="Search goals, tags…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select style={{ flex: 1 }} value={areaFilter} onChange={(e) => setAreaFilter(e.target.value)}>
          <option value="">All life areas</option>
          {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>
      <div className="grid">
        {top.map((g) => (
          <article className="card" key={g.id}>
            <h3><a href={`/goals/${g.id}`} style={{ color: "inherit", textDecoration: "none" }}>{g.title}</a></h3>
            {g.why && <p className="why">{g.why}</p>}
            {g.checkinDue && <span className="badge gold">Check-in due</span>}
            {g.favorite && <span className="badge gold">♥ favorite</span>}
            {g.area && <span className="badge">{g.area}</span>}
            {(g.tags ?? []).map((t) => <span className="badge" key={t}>#{t}</span>)}
            {g.primaryMetric && (
              <div className="metric">
                <div className="row">
                  <span className="name">{g.primaryMetric.name} (primary)</span>
                  <span className="val">{g.primaryMetric.current} / {g.primaryMetric.target} {g.primaryMetric.unit}</span>
                </div>
                <div className="bar"><i style={{ width: `${g.primaryMetric.progress}%` }} /></div>
                <span className="small">{g.primaryMetric.progress}% complete</span>
              </div>
            )}
            {g.secondaryMetrics.map((m) => (
              <div className="metric" key={m.id}>
                <div className="row">
                  <span className="name">{m.name} (secondary)</span>
                  <span className="val">{m.current} / {m.target} {m.unit}</span>
                </div>
                <div className="bar"><i style={{ width: `${m.progress}%` }} /></div>
              </div>
            ))}
            {g.subgoals.map((s) => <a className="badge" key={s.id} href={`/goals/${s.id}`}>↳ {s.title}</a>)}
            <p className="small"><a href={`/goals/${g.id}`}>Open goal →</a> log metrics, attach photos, link other goals</p>
            {g.tasks.map((t) => (
              <label className={`task ${t.done ? "done" : ""}`} key={t.id}>
                <input type="checkbox" checked={t.done} style={{ width: "auto" }}
                  onChange={(e) => toggleTask(t.id, e.target.checked)} />
                <span>{t.title}</span>
              </label>
            ))}
          </article>
        ))}
      </div>

      <h2>Daily habits</h2>
      <div className="card">
        {habits.map((h) => (
          <label className="task" key={h.id}>
            <input type="checkbox" style={{ width: "auto" }} checked={h.days.includes(today)} onChange={() => toggleHabit(h.id)} />
            <span>{h.title} <span className="small">· {h.days.length} days total</span></span>
          </label>
        ))}
        {habits.length === 0 && <p className="small">No habits yet. Small and daily beats big and rare.</p>}
        <form onSubmit={addHabit} style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <input required value={habitTitle} onChange={(e) => setHabitTitle(e.target.value)} placeholder="A small daily thing…" />
          <button type="submit">Add habit</button>
        </form>
      </div>

      <h2>Add a goal</h2>
      <form className="card" onSubmit={addGoal}>
        <label>Goal name</label>
        <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="e.g. Run a 10K" />
        <label>Why does it matter? (optional)</label>
        <input value={form.why} onChange={(e) => setForm({ ...form, why: e.target.value })} />
        <label>Primary metric (optional)</label>
        <input value={form.metricName} onChange={(e) => setForm({ ...form, metricName: e.target.value })}
          placeholder="e.g. Happy users" />
        <label>Unit</label>
        <input value={form.metricUnit} onChange={(e) => setForm({ ...form, metricUnit: e.target.value })}
          placeholder="people, kg, chapters…" />
        <label>Target</label>
        <input type="number" value={form.metricTarget}
          onChange={(e) => setForm({ ...form, metricTarget: e.target.value })} />
        <p><button type="submit">Add goal</button></p>
        <p className="small">You can add a metric later.</p>
      </form>

      <h2>Check-ins</h2>
      <form className="card" onSubmit={addCheckin} style={{ marginBottom: 18 }}>
        <label>What did you work on?</label>
        <input value={checkin.lookingFor} onChange={(e) => setCheckin({ ...checkin, lookingFor: e.target.value })} />
        <label>What happened? Progress, problems, notes</label>
        <textarea rows={2} value={checkin.found} onChange={(e) => setCheckin({ ...checkin, found: e.target.value })} />
        <p><button type="submit">Save check-in</button></p>
      </form>
      <div className="grid">
        {checkins.map((c) => (
          <article className="card" key={c.id}>
            <p className="eyebrow">Check-in</p>
            {c.lookingFor && <p><b>Worked on:</b> {c.lookingFor}</p>}
            {c.found && <p><b>Update:</b> {c.found}</p>}
            <p className="small">{new Date(c.createdAt).toLocaleString()}</p>
          </article>
        ))}
      </div>

      <footer>
        
        <p>BreadMaXXing · <a href="/api/openapi.json">OpenAPI</a> · <a href="/llms.txt">llms.txt</a></p>
        <label>Import an export file</label>
        <input type="file" accept="application/json" onChange={importFile} style={{ maxWidth: 360 }} />
      </footer>
    </main>
  );
}
