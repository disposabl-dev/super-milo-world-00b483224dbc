import { v } from "convex/values";
import type { MutationCtx, QueryCtx } from "./_generated/server";

type Ctx = MutationCtx | QueryCtx;

/** SHA-256 hex digest of a credential. The raw credential is never stored. */
export async function digestCredential(credential: string): Promise<string> {
  if (credential.length < 16) {
    throw new Error("credential too short");
  }
  const bytes = new TextEncoder().encode(credential);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Find a workspace by credential digest without creating one. */
export async function findWorkspaceId(
  ctx: Ctx,
  credential: string,
): Promise<string | null> {
  const digest = await digestCredential(credential);
  const workspace = await ctx.db
    .query("workspaces")
    .withIndex("by_credential", (q) => q.eq("credentialDigest", digest))
    .unique();
  return workspace?._id ?? null;
}

/** Resolve a credential to its workspace, creating the workspace on first use. */
export async function resolveWorkspaceId(
  ctx: MutationCtx,
  credential: string,
): Promise<string> {
  const existing = await findWorkspaceId(ctx, credential);
  if (existing) return existing;
  const digest = await digestCredential(credential);
  return await ctx.db.insert("workspaces", {
    credentialDigest: digest,
    createdAt: Date.now(),
  });
}

export const credentialArg = v.string();

export function checkScoreBounds(score: number, coins: number) {
  if (!Number.isInteger(score) || score < 0 || score > 1_000_000) {
    throw new Error("score out of bounds");
  }
  if (!Number.isInteger(coins) || coins < 0 || coins > 10_000) {
    throw new Error("coins out of bounds");
  }
}
