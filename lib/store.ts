// BreadMaXXing data layer.
// Neon Postgres when DATABASE_URL exists (production/preview), in-memory
// seeded store otherwise (local dev without credentials). Same interface
// either way; API routes just await these functions.
// Auth later: every record belongs to the hardcoded default user for now.
import { neon } from "@neondatabase/serverless";

export const DEFAULT_USER = "admin@manishsinha.me";
export const usingNeon = () => Boolean(process.env.DATABASE_URL);

export type EntityType = "goal" | "subgoal" | "metric" | "task" | "checkin" | "attachment";
export type Importance = "low" | "medium" | "high";
export type RelationType =
  | "part-of" | "depends-on" | "blocks" | "related-to"
  | "tracks" | "contributes-to" | "attached-to";

export interface MetricLog { at: string; value: number; note?: string }
export interface Metric {
  id: string; goalId: string; role: "primary" | "secondary";
  name: string; unit: string; start: number; current: number; target: number;
  logs: MetricLog[]; importance?: Importance;
}
export interface Goal {
  id: string; owner: string; title: string; why?: string;
  parentId?: string | null; status: "active" | "tbd" | "done"; createdAt: string;
  checkinCadence?: "daily" | "weekly" | "monthly" | null;
  area?: string | null; tags?: string[]; favorite?: boolean;
  deadline?: string | null; importance?: Importance;
  color?: string | null; years?: number[]; perpetual?: boolean;
  targetValue?: number | null; targetMetricId?: string | null; targetDirection?: string | null;
}
export interface Task {
  id: string; owner: string; title: string; goalId?: string | null;
  done: boolean; createdAt: string; importance?: Importance;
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
export interface Habit {
  id: string; owner: string; title: string; goalId?: string | null;
  days: string[]; createdAt: string; importance?: Importance;
}
export interface Snapshot {
  goals: Goal[]; metrics: Metric[]; tasks: Task[];
  checkins: Checkin[]; relations: Relation[]; attachments: Attachment[];
  habits: Habit[]; vision: string;
}
export const LIFE_AREAS = ["Health", "Work", "Money", "Family", "Friends", "Learning", "Home", "Fun", "Spirit"];

const now = () => new Date().toISOString();
export const newId = (p: string) => `${p}_${Math.random().toString(36).slice(2, 10)}`;
export const stamp = now;

export const progress = (m: Metric) => {
  if (!m.target) return 0;
  const span = m.target - m.start;
  if (span === 0) return m.current >= m.target ? 100 : 0;
  return Math.max(0, Math.min(100, Math.round(((m.current - m.start) / span) * 100)));
};

function seed(): Snapshot {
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
      { id: "task_scaffold", owner: DEFAULT_USER, title: "Scaffold the app and deploy", goalId: sg1.id, done: true, createdAt: now() },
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
    habits: [
      { id: "habit_walk", owner: DEFAULT_USER, title: "Evening walk", goalId: g2.id, days: [], createdAt: now() },
    ],
    vision: "A life with room to look up. Bread on the table, stars overhead, people I love nearby.",
  };
}

// ---------- in-memory backend (local dev) ----------
const g = globalThis as unknown as { __breadDB?: Snapshot; __breadInit?: Promise<void> };
const mem: Snapshot = g.__breadDB ?? (g.__breadDB = seed());

// ---------- Neon backend ----------
const sql = () => neon(process.env.DATABASE_URL!);
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v));

async function ensureInit() {
  if (!usingNeon()) return;
  g.__breadInit ??= (async () => {
    const q = sql();
    await q`create table if not exists users (id text primary key, email text unique not null, created_at timestamptz default now())`;
    await q`insert into users (id, email) values ('user_admin', ${DEFAULT_USER}) on conflict (email) do nothing`;
    await q`create table if not exists goals (id text primary key, owner text not null, title text not null, why text, parent_id text, status text not null default 'active', created_at timestamptz default now())`;
    await q`create table if not exists metrics (id text primary key, goal_id text not null, role text not null, name text not null, unit text default '', start_value double precision default 0, current_value double precision default 0, target_value double precision default 100)`;
    await q`create unique index if not exists one_primary_per_goal on metrics (goal_id) where role = 'primary'`;
    await q`create table if not exists metric_logs (id bigserial primary key, metric_id text not null, value double precision not null, note text, at timestamptz default now())`;
    await q`create table if not exists tasks (id text primary key, owner text not null, title text not null, goal_id text, done boolean default false, created_at timestamptz default now())`;
    await q`create table if not exists checkins (id text primary key, owner text not null, goal_id text, looking_for text, found text, created_at timestamptz default now())`;
    await q`create table if not exists relations (id text primary key, from_type text not null, from_id text not null, to_type text not null, to_id text not null, type text not null, note text)`;
    await q`alter table goals add column if not exists checkin_cadence text`;
    await q`alter table goals add column if not exists area text`;
    await q`alter table goals add column if not exists tags text default ''`;
    await q`alter table goals add column if not exists favorite boolean default false`;
    await q`alter table goals add column if not exists deadline date`;
    await q`alter table goals add column if not exists importance text default 'medium'`;
    await q`alter table goals add column if not exists color text`;
    await q`alter table goals add column if not exists years text`;
    await q`alter table goals add column if not exists perpetual boolean default false`;
    await q`alter table goals add column if not exists target_value double precision`;
    await q`alter table goals add column if not exists target_metric_id text`;
    await q`alter table goals add column if not exists target_direction text`;
    await q`alter table tasks add column if not exists importance text default 'medium'`;
    await q`alter table metrics add column if not exists importance text default 'medium'`;
    await q`alter table habits add column if not exists importance text default 'medium'`;
    await q`create table if not exists habits (id text primary key, owner text not null, title text not null, goal_id text, days text default '', created_at timestamptz default now())`;
    await q`create table if not exists settings (key text primary key, value text)`;
    await q`create table if not exists attachments (id text primary key, owner text not null, entity_type text not null, entity_id text not null, url text not null, name text, created_at timestamptz default now())`;
    const rows = await q`select count(*)::int as n from goals`;
    if (rows[0].n === 0) {
      const s = seed();
      for (const x of s.goals) await q`insert into goals (id,owner,title,why,parent_id,status,created_at) values (${x.id},${x.owner},${x.title},${x.why ?? null},${x.parentId ?? null},${x.status},${x.createdAt}) on conflict do nothing`;
      for (const m of s.metrics) {
        await q`insert into metrics (id,goal_id,role,name,unit,start_value,current_value,target_value) values (${m.id},${m.goalId},${m.role},${m.name},${m.unit},${m.start},${m.current},${m.target}) on conflict do nothing`;
        for (const l of m.logs) await q`insert into metric_logs (metric_id,value,note,at) values (${m.id},${l.value},${l.note ?? null},${l.at})`;
      }
      for (const t of s.tasks) await q`insert into tasks (id,owner,title,goal_id,done,created_at,importance) values (${t.id},${t.owner},${t.title},${t.goalId ?? null},${t.done},${t.createdAt},${t.importance ?? 'medium'}) on conflict do nothing`;
      for (const c of s.checkins) await q`insert into checkins (id,owner,goal_id,looking_for,found,created_at) values (${c.id},${c.owner},${c.goalId ?? null},${c.lookingFor ?? null},${c.found ?? null},${c.createdAt}) on conflict do nothing`;
      for (const h of s.habits) await q`insert into habits (id,owner,title,goal_id,days,created_at) values (${h.id},${h.owner},${h.title},${h.goalId ?? null},${h.days.join(",")},${h.createdAt}) on conflict do nothing`;
      await q`insert into settings (key,value) values ('vision',${s.vision}) on conflict do nothing`;
      for (const r of s.relations) await q`insert into relations (id,from_type,from_id,to_type,to_id,type,note) values (${r.id},${r.fromType},${r.fromId},${r.toType},${r.toId},${r.type},${r.note ?? null}) on conflict do nothing`;
    }
  })();
  await g.__breadInit;
}

export async function snapshot(): Promise<Snapshot> {
  if (!usingNeon()) return mem;
  await ensureInit();
  const q = sql();
  const [goals, metrics, logs, tasks, checkins, relations, attachments, habits, settings] = await Promise.all([
    q`select * from goals order by created_at`,
    q`select * from metrics`,
    q`select * from metric_logs order by at`,
    q`select * from tasks order by created_at`,
    q`select * from checkins order by created_at desc`,
    q`select * from relations`,
    q`select * from attachments order by created_at desc`,
    q`select * from habits order by created_at`,
    q`select * from settings`,
  ]);
  return {
    goals: goals.map((r: any) => ({ id: r.id, owner: r.owner, title: r.title, why: r.why ?? undefined, parentId: r.parent_id, status: r.status, createdAt: iso(r.created_at), checkinCadence: r.checkin_cadence ?? null, area: r.area ?? null,
      tags: r.tags ? String(r.tags).split(",").filter(Boolean) : [], favorite: Boolean(r.favorite),
      deadline: r.deadline ? iso(r.deadline).slice(0, 10) : null, importance: r.importance ?? 'medium', color: r.color ?? null, years: r.years ? String(r.years).split(',').filter(Boolean).map(Number) : [], perpetual: Boolean(r.perpetual), targetValue: r.target_value != null ? Number(r.target_value) : null, targetMetricId: r.target_metric_id ?? null, targetDirection: r.target_direction ?? null })),
    metrics: metrics.map((r: any) => ({
      id: r.id, goalId: r.goal_id, role: r.role, name: r.name, unit: r.unit ?? "",
      start: Number(r.start_value), current: Number(r.current_value), target: Number(r.target_value),
      importance: r.importance ?? 'medium', logs: logs.filter((l: any) => l.metric_id === r.id).map((l: any) => ({ at: iso(l.at), value: Number(l.value), note: l.note ?? undefined })),
    })),
    tasks: tasks.map((r: any) => ({ id: r.id, owner: r.owner, title: r.title, goalId: r.goal_id, done: r.done, createdAt: iso(r.created_at), importance: r.importance ?? 'medium' })),
    checkins: checkins.map((r: any) => ({ id: r.id, owner: r.owner, goalId: r.goal_id, lookingFor: r.looking_for ?? undefined, found: r.found ?? undefined, createdAt: iso(r.created_at) })),
    relations: relations.map((r: any) => ({ id: r.id, fromType: r.from_type, fromId: r.from_id, toType: r.to_type, toId: r.to_id, type: r.type, note: r.note ?? undefined })),
    attachments: attachments.map((r: any) => ({ id: r.id, owner: r.owner, entityType: r.entity_type, entityId: r.entity_id, url: r.url, name: r.name ?? "", createdAt: iso(r.created_at) })),
    habits: habits.map((r: any) => ({ id: r.id, owner: r.owner, title: r.title, goalId: r.goal_id, days: r.days ? String(r.days).split(",").filter(Boolean) : [], createdAt: iso(r.created_at), importance: r.importance ?? 'medium' })),
    vision: settings.find((r: any) => r.key === "vision")?.value ?? seed().vision,
  };
}

// ---------- writes (dual backend) ----------
export async function insertGoal(goal: Goal) {
  if (!usingNeon()) { mem.goals.push(goal); return; }
  await ensureInit();
  await sql()`insert into goals (id,owner,title,why,parent_id,status,created_at,deadline,importance,color,years,perpetual,target_value,target_metric_id,target_direction) values (${goal.id},${goal.owner},${goal.title},${goal.why ?? null},${goal.parentId ?? null},${goal.status},${goal.createdAt},${goal.deadline ?? null},${goal.importance ?? 'medium'},${goal.color ?? null},${(goal.years ?? []).join(',')},${goal.perpetual ?? false},${goal.targetValue ?? null},${goal.targetMetricId ?? null},${goal.targetDirection ?? null})`;
}
export async function insertMetric(m: Metric) {
  if (!usingNeon()) { mem.metrics.push(m); return; }
  await ensureInit();
  await sql()`insert into metrics (id,goal_id,role,name,unit,start_value,current_value,target_value,importance) values (${m.id},${m.goalId},${m.role},${m.name},${m.unit},${m.start},${m.current},${m.target},${m.importance ?? 'medium'})`;
}
export async function logMetric(metricId: string, value: number, note?: string) {
  if (!usingNeon()) {
    const m = mem.metrics.find((x) => x.id === metricId);
    if (!m) return null;
    m.current = value; m.logs.push({ at: now(), value, note });
    return m;
  }
  await ensureInit();
  const q = sql();
  const rows = await q`update metrics set current_value=${value} where id=${metricId} returning *`;
  if (!rows[0]) return null;
  await q`insert into metric_logs (metric_id,value,note) values (${metricId},${value},${note ?? null})`;
  const s = await snapshot();
  return s.metrics.find((x) => x.id === metricId) ?? null;
}
export async function insertTask(t: Task) {
  if (!usingNeon()) { mem.tasks.push(t); return; }
  await ensureInit();
  await sql()`insert into tasks (id,owner,title,goal_id,done,created_at,importance) values (${t.id},${t.owner},${t.title},${t.goalId ?? null},${t.done},${t.createdAt},${t.importance ?? 'medium'})`;
}
export async function patchTask(id: string, patch: { done?: boolean; title?: string }) {
  if (!usingNeon()) {
    const t = mem.tasks.find((x) => x.id === id);
    if (!t) return null;
    if (typeof patch.done === "boolean") t.done = patch.done;
    if (patch.title) t.title = patch.title;
    return t;
  }
  await ensureInit();
  const q = sql();
  if (typeof patch.done === "boolean") await q`update tasks set done=${patch.done} where id=${id}`;
  if (patch.title) await q`update tasks set title=${patch.title} where id=${id}`;
  const s = await snapshot();
  return s.tasks.find((x) => x.id === id) ?? null;
}
export async function insertCheckin(c: Checkin) {
  if (!usingNeon()) { mem.checkins.unshift(c); return; }
  await ensureInit();
  await sql()`insert into checkins (id,owner,goal_id,looking_for,found,created_at) values (${c.id},${c.owner},${c.goalId ?? null},${c.lookingFor ?? null},${c.found ?? null},${c.createdAt})`;
}
export async function insertRelation(r: Relation) {
  if (!usingNeon()) { mem.relations.push(r); return; }
  await ensureInit();
  await sql()`insert into relations (id,from_type,from_id,to_type,to_id,type,note) values (${r.id},${r.fromType},${r.fromId},${r.toType},${r.toId},${r.type},${r.note ?? null})`;
}
export async function insertAttachment(a: Attachment) {
  if (!usingNeon()) { mem.attachments.unshift(a); return; }
  await ensureInit();
  await sql()`insert into attachments (id,owner,entity_type,entity_id,url,name,created_at) values (${a.id},${a.owner},${a.entityType},${a.entityId},${a.url},${a.name},${a.createdAt})`;
}

export async function patchGoal(id: string, patch: { checkinCadence?: string | null; status?: string; title?: string; why?: string; area?: string | null; tags?: string[]; favorite?: boolean; deadline?: string | null; importance?: Importance; color?: string | null; years?: number[]; perpetual?: boolean; targetValue?: number | null; targetMetricId?: string | null; targetDirection?: string | null }) {
  if (!usingNeon()) {
    const g = mem.goals.find((x) => x.id === id);
    if (!g) return null;
    if (patch.checkinCadence !== undefined) g.checkinCadence = patch.checkinCadence as Goal["checkinCadence"];
    if (patch.status) g.status = patch.status as Goal["status"];
    if (patch.title) g.title = patch.title;
    if (patch.why !== undefined) g.why = patch.why;
    if (patch.area !== undefined) g.area = patch.area;
    if (patch.tags) g.tags = patch.tags;
    if (typeof patch.favorite === "boolean") g.favorite = patch.favorite;
    if (patch.deadline !== undefined) g.deadline = patch.deadline;
    if (patch.importance) g.importance = patch.importance;
    if (patch.color !== undefined) g.color = patch.color;
    if (patch.years !== undefined) g.years = patch.years;
    if (patch.perpetual !== undefined) g.perpetual = patch.perpetual;
    if (patch.targetValue !== undefined) g.targetValue = patch.targetValue;
    if (patch.targetMetricId !== undefined) g.targetMetricId = patch.targetMetricId;
    if (patch.targetDirection !== undefined) g.targetDirection = patch.targetDirection;
    return g;
  }
  await ensureInit();
  const q = sql();
  if (patch.checkinCadence !== undefined) await q`update goals set checkin_cadence=${patch.checkinCadence} where id=${id}`;
  if (patch.status) await q`update goals set status=${patch.status} where id=${id}`;
  if (patch.title) await q`update goals set title=${patch.title} where id=${id}`;
  if (patch.why !== undefined) await q`update goals set why=${patch.why} where id=${id}`;
  if (patch.area !== undefined) await q`update goals set area=${patch.area} where id=${id}`;
  if (patch.tags) await q`update goals set tags=${patch.tags.join(",")} where id=${id}`;
  if (typeof patch.favorite === "boolean") await q`update goals set favorite=${patch.favorite} where id=${id}`;
  if (patch.deadline !== undefined) await q`update goals set deadline=${patch.deadline} where id=${id}`;
  if (patch.importance) await q`update goals set importance=${patch.importance} where id=${id}`;
  if (patch.color !== undefined) await q`update goals set color=${patch.color} where id=${id}`;
  if (patch.years !== undefined) await q`update goals set years=${patch.years.join(',')} where id=${id}`;
  if (patch.perpetual !== undefined) await q`update goals set perpetual=${patch.perpetual} where id=${id}`;
  if (patch.targetValue !== undefined) await q`update goals set target_value=${patch.targetValue} where id=${id}`;
  if (patch.targetMetricId !== undefined) await q`update goals set target_metric_id=${patch.targetMetricId} where id=${id}`;
  if (patch.targetDirection !== undefined) await q`update goals set target_direction=${patch.targetDirection} where id=${id}`;
  const s = await snapshot();
  return s.goals.find((x) => x.id === id) ?? null;
}

export function checkinDue(s: Snapshot, goal: Goal): boolean {
  if (!goal.checkinCadence) return false;
  const days = { daily: 1, weekly: 7, monthly: 30 }[goal.checkinCadence];
  const last = s.checkins.filter((c) => c.goalId === goal.id)
    .map((c) => new Date(c.createdAt).getTime()).sort((a, b) => b - a)[0];
  if (!last) return true;
  return Date.now() - last > days * 24 * 3600 * 1000;
}

// ---------- views ----------
export function goalView(s: Snapshot, goal: Goal) {
  // Metrics are independent: attached to a goal/subgoal/task via relations
  // (type attached-to), or created under a goal (goalId). A goal also shows
  // metrics from its subgoals, labeled with the subgoal they belong to.
  const subgoals = s.goals.filter((x) => x.parentId === goal.id);
  const attachedIds = (entityId: string) => new Set(
    s.relations.filter((r) => r.type === "attached-to" && r.toId === entityId).map((r) => r.fromId));
  const ownAttached = attachedIds(goal.id);
  const seen = new Set<string>();
  const metrics: (Metric & { via?: string })[] = [];
  for (const m of s.metrics) {
    if ((m.goalId === goal.id || ownAttached.has(m.id)) && !seen.has(m.id)) {
      seen.add(m.id); metrics.push(m);
    }
  }
  for (const sub of subgoals) {
    const subAttached = attachedIds(sub.id);
    for (const m of s.metrics) {
      if ((m.goalId === sub.id || subAttached.has(m.id)) && !seen.has(m.id)) {
        seen.add(m.id); metrics.push({ ...m, via: sub.title });
      }
    }
  }
  const primary = metrics.find((m) => m.role === "primary" && !m.via) ?? null;
  return {
    ...goal,
    checkinDue: checkinDue(s, goal),
    primaryMetric: primary ? { ...primary, progress: progress(primary) } : null,
    secondaryMetrics: metrics.filter((m) => m !== primary).map((m) => ({ ...m, progress: progress(m) })),
    subgoals: s.goals.filter((x) => x.parentId === goal.id).map((x) => ({ id: x.id, title: x.title, status: x.status })),
    tasks: s.tasks.filter((t) => t.goalId === goal.id),
    attachments: s.attachments.filter((a) => a.entityId === goal.id),
  };
}

export function connectionsOf(s: Snapshot, type: EntityType, id: string) {
  const label = (t: EntityType, i: string) => {
    if (t === "goal" || t === "subgoal") return s.goals.find((x) => x.id === i)?.title ?? i;
    if (t === "metric") return s.metrics.find((x) => x.id === i)?.name ?? i;
    if (t === "task") return s.tasks.find((x) => x.id === i)?.title ?? i;
    return i;
  };
  return s.relations
    .filter((r) => (r.fromType === type && r.fromId === id) || (r.toType === type && r.toId === id))
    .map((r) => ({ ...r, fromLabel: label(r.fromType, r.fromId), toLabel: label(r.toType, r.toId) }));
}

export async function deleteGoal(id: string) {
  // Deleting a goal deletes its whole subtree: subgoals, and every metric,
  // task, habit, check-in, attachment and relation tied to any of them.
  // (Before this, subgoals/tasks/habits/check-ins were orphaned and stayed
  // in the database, invisible but undeletable from the UI.)
  const snap = await snapshot();
  if (!snap.goals.some((g) => g.id === id)) return false;
  const ids = new Set<string>([id]);
  for (let grew = true; grew;) {
    grew = false;
    for (const g of snap.goals) {
      if (g.parentId && ids.has(g.parentId) && !ids.has(g.id)) { ids.add(g.id); grew = true; }
    }
  }
  if (!usingNeon()) {
    mem.goals = mem.goals.filter((g) => !ids.has(g.id));
    mem.metrics = mem.metrics.filter((m) => !ids.has(m.goalId));
    mem.tasks = mem.tasks.filter((t) => !(t.goalId && ids.has(t.goalId)));
    mem.habits = mem.habits.filter((h) => !(h.goalId && ids.has(h.goalId)));
    mem.checkins = mem.checkins.filter((c) => !(c.goalId && ids.has(c.goalId)));
    mem.relations = mem.relations.filter((r) => !ids.has(r.fromId) && !ids.has(r.toId));
    mem.attachments = mem.attachments.filter((a) => !ids.has(a.entityId));
    return true;
  }
  await ensureInit();
  const q = sql();
  for (const gid of ids) {
    await q`delete from metric_logs where metric_id in (select id from metrics where goal_id=${gid})`;
    await q`delete from metrics where goal_id=${gid}`;
    await q`delete from tasks where goal_id=${gid}`;
    await q`delete from habits where goal_id=${gid}`;
    await q`delete from checkins where goal_id=${gid}`;
    await q`delete from relations where from_id=${gid} or to_id=${gid}`;
    await q`delete from attachments where entity_id=${gid}`;
  }
  let deleted = false;
  for (const gid of ids) {
    const rows = await q`delete from goals where id=${gid} returning id`;
    if (gid === id) deleted = rows.length > 0;
  }
  return deleted;
}
export async function deleteHabit(id: string) {
  if (!usingNeon()) { const n = mem.habits.length; mem.habits = mem.habits.filter((h) => h.id !== id); return mem.habits.length < n; }
  await ensureInit();
  const rows = await sql()`delete from habits where id=${id} returning id`;
  return rows.length > 0;
}
export async function deleteCheckin(id: string) {
  if (!usingNeon()) { const n = mem.checkins.length; mem.checkins = mem.checkins.filter((c) => c.id !== id); return mem.checkins.length < n; }
  await ensureInit();
  const rows = await sql()`delete from checkins where id=${id} returning id`;
  return rows.length > 0;
}
export async function deleteTask(id: string) {
  if (!usingNeon()) { const n = mem.tasks.length; mem.tasks = mem.tasks.filter((t) => t.id !== id); return mem.tasks.length < n; }
  await ensureInit();
  const rows = await sql()`delete from tasks where id=${id} returning id`;
  return rows.length > 0;
}
export async function deleteMetric(id: string) {
  if (!usingNeon()) { const n = mem.metrics.length; mem.metrics = mem.metrics.filter((m) => m.id !== id); return mem.metrics.length < n; }
  await ensureInit();
  const q = sql();
  await q`delete from metric_logs where metric_id=${id}`;
  const rows = await q`delete from metrics where id=${id} returning id`;
  return rows.length > 0;
}
export async function deleteAttachment(id: string) {
  if (!usingNeon()) { const n = mem.attachments.length; mem.attachments = mem.attachments.filter((a) => a.id !== id); return mem.attachments.length < n; }
  await ensureInit();
  const rows = await sql()`delete from attachments where id=${id} returning id`;
  return rows.length > 0;
}
export async function promoteMetric(id: string) {
  const s = await snapshot();
  const m = s.metrics.find((x) => x.id === id);
  if (!m) return null;
  if (!usingNeon()) {
    for (const x of mem.metrics) if (x.goalId === m.goalId) x.role = x.id === id ? "primary" : "secondary";
    return mem.metrics.find((x) => x.id === id) ?? null;
  }
  await ensureInit();
  const q = sql();
  await q`update metrics set role='secondary' where goal_id=${m.goalId} and role='primary'`;
  await q`update metrics set role='primary' where id=${id}`;
  const s2 = await snapshot();
  return s2.metrics.find((x) => x.id === id) ?? null;
}
export async function insertHabit(h: Habit) {
  if (!usingNeon()) { mem.habits.push(h); return; }
  await ensureInit();
  await sql()`insert into habits (id,owner,title,goal_id,days,created_at,importance) values (${h.id},${h.owner},${h.title},${h.goalId ?? null},${h.days.join(",")},${h.createdAt},${h.importance ?? 'medium'})`;
}
export async function toggleHabitDay(id: string, day: string) {
  const s = await snapshot();
  const h = s.habits.find((x) => x.id === id);
  if (!h) return null;
  const days = h.days.includes(day) ? h.days.filter((d) => d !== day) : [...h.days, day];
  if (!usingNeon()) { const mh = mem.habits.find((x) => x.id === id)!; mh.days = days; return mh; }
  await ensureInit();
  await sql()`update habits set days=${days.join(",")} where id=${id}`;
  return { ...h, days };
}
export async function setVision(vision: string) {
  if (!usingNeon()) { mem.vision = vision; return vision; }
  await ensureInit();
  await sql()`insert into settings (key,value) values ('vision',${vision}) on conflict (key) do update set value=${vision}`;
  return vision;
}

export async function setImportance(kind: "task" | "metric" | "habit", id: string, importance: Importance) {
  if (!usingNeon()) {
    const list = kind === "task" ? mem.tasks : kind === "metric" ? mem.metrics : mem.habits;
    const item = list.find((x) => x.id === id);
    if (!item) return null;
    item.importance = importance;
    return item;
  }
  await ensureInit();
  const q = sql();
  if (kind === "task") await q`update tasks set importance=${importance} where id=${id}`;
  if (kind === "metric") await q`update metrics set importance=${importance} where id=${id}`;
  if (kind === "habit") await q`update habits set importance=${importance} where id=${id}`;
  const s = await snapshot();
  const list = kind === "task" ? s.tasks : kind === "metric" ? s.metrics : s.habits;
  return list.find((x) => x.id === id) ?? null;
}
