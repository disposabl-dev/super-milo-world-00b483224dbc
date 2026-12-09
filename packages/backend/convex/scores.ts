import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { checkScoreBounds, resolveWorkspaceId } from "./lib";

/** Submit a finished run's score to the caller's own workspace. */
export const submitScore = mutation({
  args: {
    credential: v.string(),
    score: v.number(),
    coins: v.number(),
    cleared: v.boolean(),
  },
  returns: v.object({ scoreId: v.id("scores") }),
  handler: async (ctx, args) => {
    checkScoreBounds(args.score, args.coins);
    const workspaceId = await resolveWorkspaceId(ctx, args.credential);
    const scoreId = await ctx.db.insert("scores", {
      workspaceId: workspaceId as never,
      score: args.score,
      coins: args.coins,
      cleared: args.cleared,
      createdAt: Date.now(),
    });
    return { scoreId };
  },
});

/** Top finished runs across all workspaces (score, coins, cleared only). */
export const topScores = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = Math.min(Math.max(args.limit ?? 10, 1), 50);
    const rows = await ctx.db.query("scores").withIndex("by_score").order("desc").take(limit);
    return rows.map((r) => ({ score: r.score, coins: r.coins, cleared: r.cleared }));
  },
});
