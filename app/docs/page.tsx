import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";

export default function Docs() {
  const rows: [string, string][] = [
    ["GET /api/goals", "Goals with primary + secondary metrics, subgoals, tasks"],
    ["POST /api/goals", "{title, why?, parentId?, primaryMetric, secondaryMetrics[]}"],
    ["POST /api/metrics", "{goalId, role: primary|secondary, name, unit, start, current, target}"],
    ["POST /api/metrics/{id}/logs", "{value, note?} — log progress"],
    ["POST /api/tasks", "{title, goalId?, tracksMetricId?}"],
    ["PATCH /api/tasks", "{id, done}"],
    ["POST /api/checkins", "{goalId?, lookingFor?, found?} — check-in"],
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
      <Card><CardContent className="pt-2">
        <div className="divide-y">
          {rows.map(([k, v]) => (
            <div key={k} className="flex flex-col gap-1 py-3">
              <code className="w-fit">{k}</code>
              <span className="text-sm text-muted-foreground">{v}</span>
            </div>
          ))}
        </div>
      </CardContent></Card>
      <Separator className="my-5" />
      <p className="text-sm text-muted-foreground">Auth later; default user admin@manishsinha.me for now.
        Scoped agent tokens + approval modes are next.</p>
      <p className="mt-3"><Button variant="outline" asChild><a href="/" className="no-underline hover:no-underline">← Back to goals</a></Button></p>
    </main>
  );
}
