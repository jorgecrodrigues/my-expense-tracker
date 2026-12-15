import { getAuthUserId } from "@convex-dev/auth/server";
import { vGithubProfile } from "@convex-dev/auth/methods/github/server";
import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";

/**
 * Create the user row for a new GitHub account and return its id.
 * Called once, the first time Convex Auth sees that account.
 */
export const createUser = internalMutation({
  args: {
    method: v.object({
      name: v.literal("github"),
      profile: vGithubProfile,
    }),
  },
  returns: v.id("users"),
  handler: async (ctx, args) => {
    const { profile } = args.method;
    return await ctx.db.insert("users", {
      name: profile.name ?? profile.login,
      email: profile.email,
      image: profile.avatarUrl,
      emailVerificationTime: profile.emailVerified ? Date.now() : undefined,
    });
  },
});

export const viewer = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    return userId !== null ? ctx.db.get(userId) : null;
  },
});
