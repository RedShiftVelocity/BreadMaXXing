export default function Docs() {
  const rows: [string, string][] = [
    ["GET /api/goals", "Goals with primary + secondary metrics, subgoals, tasks"],
    ["POST /api/goals", "{title, why?, parentId?, primaryMetric, secondaryMetrics[]}"],
    ["POST /api/metrics", "{goalId, role: primary|secondary, name, unit, start, current, target}"],
    ["POST /api/metrics/{id}/logs", "{value, note?} — log progress"],
    ["POST /api/tasks", "{title, goalId?, tracksMetricId?}"],
    ["PATCH /api/tasks", "{id, done}"],
    ["POST /api/checkins", "{goalId?, lookingFor?, found?} — show & tell"],
    ["POST /api/relations", "{fromType, fromId, toType, toId, type}"],
    ["GET /api/connections?type=task&id=…", "Everything an entity connects to"],
    ["POST /api/upload", "Multipart attachment → Vercel Blob"],
  ];
  return (
    <main className="wrap">
      <p className="eyebrow">✦ For AI agents, with love</p>
      <h1>The BreadMaXXing API</h1>
      <p className="sub">Everything the app can do, an agent can do here — on the user&apos;s behalf.
        Machine-readable: <a href="/api/openapi.json">OpenAPI</a> · <a href="/llms.txt">llms.txt</a></p>
      <div className="card">
        {rows.map(([k, v]) => (
          <p key={k}><code>{k}</code><br /><span className="small">{v}</span></p>
        ))}
      </div>
      <p className="small">Auth later; default user admin@manishsinha.me for now.
        Scoped agent tokens + approval modes are next.</p>
      <p><a href="/">← Back to the sky</a></p>
    </main>
  );
}
