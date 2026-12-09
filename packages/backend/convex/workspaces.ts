import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { resolveWorkspaceId, digestCredential } from "./lib";

/** Resolve (creating on first use) the workspace for an opaque credential. */
export const resolve = mutation({
  args: { credential: v.string() },
  handler: async (ctx, args) => {
    const workspaceId = await resolveWorkspaceId(ctx, args.credential);
    return { workspaceId };
  },
});

/** Permanently purge a workspace and everything it owns. */
export const deleteAccount = mutation({
  args: { credential: v.string() },
  returns: v.object({ deleted: v.boolean() }),
  handler: async (ctx, args) => {
    const digest = await digestCredential(args.credential);
    const workspace = await ctx.db
      .query("workspaces")
      .withIndex("by_credential", (q) => q.eq("credentialDigest", digest))
      .unique();
    if (!workspace) return { deleted: false };
    const scores = await ctx.db
      .query("scores")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspace._id))
      .collect();
    for (const row of scores) await ctx.db.delete(row._id);
    const shares = await ctx.db
      .query("shares")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspace._id))
      .collect();
    for (const row of shares) await ctx.db.delete(row._id);
    const reports = await ctx.db
      .query("feedbackReports")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspace._id))
      .collect();
    for (const row of reports) await ctx.db.delete(row._id);
    await ctx.db.delete(workspace._id);
    return { deleted: true };
  },
});
