import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // One row per anonymous browser profile. The credential itself is never
  // stored — only its SHA-256 digest, resolved back to this row server-side.
  workspaces: defineTable({
    credentialDigest: v.string(),
    createdAt: v.number(),
  }).index("by_credential", ["credentialDigest"]),
  // Finished-run scores, owned by exactly one workspace.
  scores: defineTable({
    workspaceId: v.id("workspaces"),
    score: v.number(),
    coins: v.number(),
    cleared: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_workspace", ["workspaceId"])
    .index("by_score", ["score"]),
  // Immutable public snapshots of a finished run. A share never changes
  // after creation and never exposes workspace data.
  shares: defineTable({
    slug: v.string(),
    workspaceId: v.id("workspaces"),
    score: v.number(),
    coins: v.number(),
    cleared: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_workspace", ["workspaceId"]),
  // Feedback intake (kind/source/a short message). Truncated server-side.
  feedbackReports: defineTable({
    kind: v.string(),
    source: v.string(),
    platform: v.string(),
    message: v.string(),
    context: v.optional(v.string()),
    workspaceId: v.optional(v.id("workspaces")),
    createdAt: v.number(),
  }).index("by_workspace", ["workspaceId"]),
});
