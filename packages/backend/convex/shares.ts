import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { checkScoreBounds, resolveWorkspaceId } from "./lib";

function newSlug(): string {
  const raw = crypto.randomUUID().replace(/-/g, "");
  return raw.slice(0, 10);
}

/** Freeze a finished run into an immutable public share. */
export const createShare = mutation({
  args: {
    credential: v.string(),
    score: v.number(),
    coins: v.number(),
    cleared: v.boolean(),
  },
  returns: v.object({ slug: v.string(), path: v.string() }),
  handler: async (ctx, args) => {
    checkScoreBounds(args.score, args.coins);
    const workspaceId = await resolveWorkspaceId(ctx, args.credential);
    for (let attempt = 0; attempt < 8; attempt++) {
      const slug = newSlug();
      const clash = await ctx.db
        .query("shares")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .unique();
      if (clash) continue;
      await ctx.db.insert("shares", {
        slug,
        workspaceId: workspaceId as never,
        score: args.score,
        coins: args.coins,
        cleared: args.cleared,
        createdAt: Date.now(),
      });
      return { slug, path: `/share/${slug}` };
    }
    throw new Error("could not allocate a share slug");
  },
});

/** Public snapshot for a slug, or null (the HTTP layer answers 404). */
export const getShareBySlug = query({
  args: { slug: v.string() },
  returns: v.union(
    v.null(),
    v.object({ score: v.number(), coins: v.number(), cleared: v.boolean() }),
  ),
  handler: async (ctx, args) => {
    const share = await ctx.db
      .query("shares")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();
    if (!share) return null;
    return { score: share.score, coins: share.coins, cleared: share.cleared };
  },
});
