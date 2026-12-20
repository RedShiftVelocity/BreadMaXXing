"use client";
import { useCallback, useEffect, useState } from "react";

type Metric = { id: string; name: string; unit: string; current: number; target: number; progress: number };
type Goal = {
  id: string; title: string; why?: string; parentId?: string | null; status: string;
  primaryMetric: Metric | null; secondaryMetrics: Metric[];
  subgoals: { id: string; title: string }[];
  checkinDue?: boolean; checkinCadence?: string | null;
  tasks: { id: string; title: string; done: boolean }[];
};
type Checkin = { id: string; lookingFor?: string; found?: string; createdAt: string };

export default function Home() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [form, setForm] = useState({ title: "", why: "", metricName: "", metricUnit: "", metricTarget: "100" });
  const [note, setNote] = useState("");
  const [storage, setStorage] = useState("");
  const [checkin, setCheckin] = useState({ lookingFor: "", found: "" });

  const load = useCallback(async () => {
    const [g, c] = await Promise.all([
      fetch("/api/goals").then((r) => r.json()),
      fetch("/api/checkins").then((r) => r.json()),
    ]);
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
    setNote("A new star is on the map. Bring it along, unfinished is fine.");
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
    setNote("Show & tell saved. Thanks for bringing it.");
    load();
  }

  const top = goals.filter((g) => !g.parentId);

  return (
    <main className="wrap">
      <p className="eyebrow">✦ BreadMaXXing · a note from your future self</p>
      <h1>Lets get this <span className="pop">bread</span>.</h1>
      <p className="sub">
        What are you working toward? Can we <em>please</em> see how it&apos;s going?
        Bring unfinished work — we can have a look together.
      </p>
      <p className="small">Signed in as admin@manishsinha.me (auth comes later){storage ? ` · storage: ${storage}` : ""} · <a href="/docs">API docs</a> · <a href="/api/export">export my data</a></p>
      {note && <p className="badge gold">{note}</p>}

      <h2>Your constellations</h2>
      <div className="grid">
        {top.map((g) => (
          <article className="card" key={g.id}>
            <h3><a href={`/goals/${g.id}`} style={{ color: "inherit", textDecoration: "none" }}>{g.title}</a></h3>
            {g.why && <p className="why">{g.why}</p>}
            {g.checkinDue && <span className="badge gold">✦ check-in due</span>}
            {g.primaryMetric && (
              <div className="metric">
                <div className="row">
                  <span className="name">★ {g.primaryMetric.name}</span>
                  <span className="val">{g.primaryMetric.current} / {g.primaryMetric.target} {g.primaryMetric.unit}</span>
                </div>
                <div className="bar"><i style={{ width: `${g.primaryMetric.progress}%` }} /></div>
                <span className="small">{g.primaryMetric.progress}% of the way there</span>
              </div>
            )}
            {g.secondaryMetrics.map((m) => (
              <div className="metric" key={m.id}>
                <div className="row">
                  <span className="name">✦ {m.name}</span>
                  <span className="val">{m.current} / {m.target} {m.unit}</span>
                </div>
                <div className="bar"><i style={{ width: `${m.progress}%` }} /></div>
              </div>
            ))}
            {g.subgoals.map((s) => <a className="badge" key={s.id} href={`/goals/${s.id}`}>↳ {s.title}</a>)}
            <p className="small"><a href={`/goals/${g.id}`}>Open this constellation →</a> log metrics, attach photos, draw connections</p>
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

      <h2>Bring a goal</h2>
      <form className="card" onSubmit={addGoal}>
        <label>What are you curious about?</label>
        <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="One sentence is plenty" />
        <label>Why does it matter? (optional)</label>
        <input value={form.why} onChange={(e) => setForm({ ...form, why: e.target.value })} />
        <label>Main metric — the one number that tells the story (optional)</label>
        <input value={form.metricName} onChange={(e) => setForm({ ...form, metricName: e.target.value })}
          placeholder="e.g. Happy users" />
        <label>Unit</label>
        <input value={form.metricUnit} onChange={(e) => setForm({ ...form, metricUnit: e.target.value })}
          placeholder="people, kg, chapters…" />
        <label>Target</label>
        <input type="number" value={form.metricTarget}
          onChange={(e) => setForm({ ...form, metricTarget: e.target.value })} />
        <p><button type="submit">✦ Add it to the sky</button></p>
        <p className="small">No metric yet? That&apos;s a fine place to start.</p>
      </form>

      <h2>Show &amp; tell</h2>
      <form className="card" onSubmit={addCheckin} style={{ marginBottom: 18 }}>
        <label>What were you looking for?</label>
        <input value={checkin.lookingFor} onChange={(e) => setCheckin({ ...checkin, lookingFor: e.target.value })} />
        <label>What did you find?</label>
        <textarea rows={2} value={checkin.found} onChange={(e) => setCheckin({ ...checkin, found: e.target.value })} />
        <p><button type="submit">Share it</button></p>
      </form>
      <div className="grid">
        {checkins.map((c) => (
          <article className="card" key={c.id}>
            <p className="eyebrow">Check-in</p>
            {c.lookingFor && <p><b>Looking for:</b> {c.lookingFor}</p>}
            {c.found && <p><b>Found:</b> {c.found}</p>}
            <p className="small">{new Date(c.createdAt).toLocaleString()}</p>
          </article>
        ))}
      </div>

      <footer>
        <p className="stars">✦ ✦ ✦</p>
        <p>It&apos;s TBD, but it&apos;s TBD together. · <a href="/api/openapi.json">OpenAPI</a> · <a href="/llms.txt">llms.txt</a></p>
      </footer>
    </main>
  );
}
