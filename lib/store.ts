// BreadMaXXing data layer.
// MVP: in-memory store seeded with sample data so the app builds and runs
// anywhere. When DATABASE_URL (Neon) is provisioned, swap the functions
// below for SQL against db/schema.sql — the API routes do not change.
// Auth later: every record belongs to the hardcoded default user for now.

export const DEFAULT_USER = "admin@manishsinha.me";

export type EntityType = "goal" | "subgoal" | "metric" | "task" | "checkin" | "attachment";
export type RelationType =
  | "part-of" | "depends-on" | "blocks" | "related-to"
  | "tracks" | "contributes-to" | "attached-to";

export interface Metric {
  id: string; goalId: string; role: "primary" | "secondary";
  name: string; unit: string; start: number; current: number; target: number;
  logs: { at: string; value: number; note?: string }[];
}
export interface Goal {
  id: string; owner: string; title: string; why?: string;
  parentId?: string | null; status: "active" | "tbd" | "done";
  createdAt: string;
}
export interface Task {
  id: string; owner: string; title: string; goalId?: string | null;
  done: boolean; createdAt: string;
}
export interface Checkin {
  id: string; owner: string; goalId?: string | null;
  lookingFor?: string; found?: string; createdAt: string;
}
export interface Relation {
  id: string; fromType: EntityType; fromId: string;
  toType: EntityType; toId: string; type: RelationType; note?: string;
}
export interface Attachment {
  id: string; owner: string; entityType: EntityType; entityId: string;
  url: string; name: string; createdAt: string;
}

interface DB {
  goals: Goal[]; metrics: Metric[]; tasks: Task[];
  checkins: Checkin[]; relations: Relation[]; attachments: Attachment[];
}

const now = () => new Date().toISOString();
const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 10)}`;

function seed(): DB {
  const g1: Goal = { id: "goal_bread", owner: DEFAULT_USER, title: "Get this bread", why: "Build BreadMaXXing into something people love.", status: "active", createdAt: now() };
  const g2: Goal = { id: "goal_health", owner: DEFAULT_USER, title: "Feel strong and light", why: "Energy for everything else.", status: "active", createdAt: now() };
  const sg1: Goal = { id: "goal_mvp", owner: DEFAULT_USER, title: "Ship the MVP", parentId: g1.id, status: "active", createdAt: now() };
  return {
    goals: [g1, g2, sg1],
    metrics: [
      { id: "metric_users", goalId: g1.id, role: "primary", name: "Happy users", unit: "people", start: 0, current: 1, target: 100, logs: [{ at: now(), value: 1, note: "First user: me." }] },
      { id: "metric_stars", goalId: g1.id, role: "secondary", name: "GitHub stars", unit: "stars", start: 0, current: 0, target: 50, logs: [] },
      { id: "metric_weight", goalId: g2.id, role: "primary", name: "Weight", unit: "kg", start: 76, current: 74.5, target: 70, logs: [{ at: now(), value: 74.5 }] },
      { id: "metric_sleep", goalId: g2.id, role: "secondary", name: "Sleep", unit: "hrs", start: 6.5, current: 7, target: 8, logs: [] },
    ],
    tasks: [
      { id: "task_scaffold", owner: DEFAULT_USER, title: "Scaffold the app and deploy", goalId: sg1.id, done: false, createdAt: now() },
      { id: "task_walk", owner: DEFAULT_USER, title: "Evening walk, look at the sky", goalId: g2.id, done: false, createdAt: now() },
    ],
    checkins: [
      { id: "checkin_1", owner: DEFAULT_USER, goalId: g1.id, lookingFor: "A name and a home for this idea", found: "BreadMaXXing, on Vercel. Lets get this bread.", createdAt: now() },
    ],
    relations: [
      { id: "rel_1", fromType: "subgoal", fromId: sg1.id, toType: "goal", toId: g1.id, type: "part-of" },
      { id: "rel_2", fromType: "task", fromId: "task_scaffold", toType: "metric", toId: "metric_users", type: "tracks" },
      { id: "rel_3", fromType: "goal", fromId: g2.id, toType: "goal", toId: g1.id, type: "related-to", note: "Energy feeds the work." },
    ],
    attachments: [],
  };
}

// Survive hot reloads / warm serverless instances.
const g = globalThis as unknown as { __breadDB?: DB };
export const db: DB = g.__breadDB ?? (g.__breadDB = seed());

export const progress = (m: Metric) => {
  const span = m.target - m.start;
  if (span === 0) return m.current >= m.target ? 100 : 0;
  return Math.max(0, Math.min(100, Math.round(((m.current - m.start) / span) * 100)));
};

export function goalView(goal: Goal) {
  const metrics = db.metrics.filter((m) => m.goalId === goal.id);
  const primary = metrics.find((m) => m.role === "primary") ?? null;
  return {
    ...goal,
    primaryMetric: primary ? { ...primary, progress: progress(primary) } : null,
    secondaryMetrics: metrics.filter((m) => m.role === "secondary").map((m) => ({ ...m, progress: progress(m) })),
    subgoals: db.goals.filter((x) => x.parentId === goal.id).map((x) => ({ id: x.id, title: x.title, status: x.status })),
    tasks: db.tasks.filter((t) => t.goalId === goal.id),
  };
}

export function connections(type: EntityType, id: string) {
  const rels = db.relations.filter(
    (r) => (r.fromType === type && r.fromId === id) || (r.toType === type && r.toId === id)
  );
  const label = (t: EntityType, i: string) => {
    if (t === "goal" || t === "subgoal") return db.goals.find((x) => x.id === i)?.title ?? i;
    if (t === "metric") return db.metrics.find((x) => x.id === i)?.name ?? i;
    if (t === "task") return db.tasks.find((x) => x.id === i)?.title ?? i;
    return i;
  };
  return rels.map((r) => ({
    ...r,
    fromLabel: label(r.fromType, r.fromId),
    toLabel: label(r.toType, r.toId),
  }));
}

export const newId = uid;
export const stamp = now;
