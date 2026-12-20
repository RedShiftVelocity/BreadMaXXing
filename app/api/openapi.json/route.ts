import { ok } from "@/lib/http";
// OpenAPI 3 description of the BreadMaXXing REST API.
// Agents: start at /docs, machine-readable spec here, llms.txt at /llms.txt.
export async function GET() {
  return ok({
    openapi: "3.0.3",
    info: {
      title: "BreadMaXXing API", version: "0.1.0",
      description: "Goals with one primary + many secondary metrics, subgoals, tasks, check-ins, relationships between any entities, attachments. Auth later; default user admin@manishsinha.me for now.",
    },
    paths: {
      "/api/goals": {
        get: { summary: "List goals with primary/secondary metrics, subgoals, tasks", responses: { "200": { description: "Goals" } } },
        post: { summary: "Create a goal (optionally subgoal via parentId, with primaryMetric + secondaryMetrics)", responses: { "201": { description: "Created goal" } } },
      },
      "/api/goals/{id}": { get: { summary: "One goal, full view", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Goal" }, "404": { description: "Not found" } } } },
      "/api/metrics": {
        get: { summary: "List metrics with progress", responses: { "200": { description: "Metrics" } } },
        post: { summary: "Add a metric (role primary|secondary; one primary per goal)", responses: { "201": { description: "Created" }, "409": { description: "Primary already exists" } } },
      },
      "/api/metrics/{id}/logs": { post: { summary: "Log a metric value {value, note?}", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "201": { description: "Logged" } } } },
      "/api/tasks": {
        get: { summary: "List tasks", responses: { "200": { description: "Tasks" } } },
        post: { summary: "Create task {title, goalId?, tracksMetricId?}", responses: { "201": { description: "Created" } } },
        patch: { summary: "Update task {id, done?, title?}", responses: { "200": { description: "Updated" } } },
      },
      "/api/checkins": {
        get: { summary: "List check-ins", responses: { "200": { description: "Check-ins" } } },
        post: { summary: "Create check-in {goalId?, lookingFor?, found?}", responses: { "201": { description: "Created" } } },
      },
      "/api/relations": {
        get: { summary: "List relations between entities", responses: { "200": { description: "Relations" } } },
        post: { summary: "Create relation {fromType, fromId, toType, toId, type, note?}; types: part-of, depends-on, blocks, related-to, tracks, contributes-to, attached-to", responses: { "201": { description: "Created" } } },
      },
      "/api/connections": { get: { summary: "Connections panel for one entity: ?type=task&id=...", responses: { "200": { description: "Connections with labels" } } } },
      "/api/upload": { post: { summary: "Upload attachment (multipart file, entityType, entityId) to Vercel Blob", responses: { "201": { description: "Attachment" }, "501": { description: "Blob not provisioned yet" } } } },
    },
  });
}
