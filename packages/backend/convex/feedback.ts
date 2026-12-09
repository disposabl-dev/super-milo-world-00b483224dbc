import { v } from "convex/values";
import { action, mutation } from "./_generated/server";
import { findWorkspaceId } from "./lib";

/** Intake a feedback report. Stored truncated; returns immediately. */
export const submitFeedback = mutation({
  args: {
    kind: v.union(v.literal("bug"), v.literal("feedback")),
    source: v.union(v.literal("agent"), v.literal("human")),
    platform: v.string(),
    message: v.string(),
    context: v.optional(v.string()),
    credential: v.optional(v.string()),
  },
  returns: v.object({ accepted: v.literal(true), reportId: v.id("feedbackReports") }),
  handler: async (ctx, args) => {
    const workspaceId = args.credential
      ? ((await findWorkspaceId(ctx, args.credential)) as never) ?? undefined
      : undefined;
    const reportId = await ctx.db.insert("feedbackReports", {
      kind: args.kind,
      source: args.source,
      platform: args.platform.slice(0, 40),
      message: args.message.slice(0, 2000),
      context: args.context?.slice(0, 2000),
      workspaceId,
      createdAt: Date.now(),
    });
    return { accepted: true as const, reportId };
  },
});

/** Upload URL for an optional screenshot/log attachment. */
export const generateUploadUrl = action({
  args: {},
  returns: v.string(),
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});
