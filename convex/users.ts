import { getAuthUserId } from "@convex-dev/auth/server";
import { vGithubProfile } from "@convex-dev/auth/methods/github/server";
import { v } from "convex/values";
import { internalMutation, internalQuery, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";

/**
 * Create the user row for a new GitHub account and return its id.
 * Called once, the first time Convex Auth sees that account.
 * Reuses an existing row with the same verified email when possible
 * (e.g. after Auth v1 → v2 migration).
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

    if (profile.email && profile.emailVerified) {
      const existing = await ctx.db
        .query("users")
        .withIndex("email", (q) => q.eq("email", profile.email))
        .first();
      if (existing) {
        await ctx.db.patch(existing._id, {
          name: profile.name ?? profile.login ?? existing.name,
          image: profile.avatarUrl ?? existing.image,
          emailVerificationTime: Date.now(),
        });
        return existing._id;
      }
    }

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

async function reassignByUserIdIndex(
  ctx: MutationCtx,
  table:
    | "bankAccounts"
    | "bankAccountCards"
    | "creditCardStatements"
    | "creditCardCategories",
  fromUserId: Id<"users">,
  toUserId: Id<"users">,
): Promise<number> {
  const docs = await ctx.db
    .query(table)
    .withIndex("by_userId", (q) => q.eq("userId", fromUserId))
    .collect();
  for (const doc of docs) {
    await ctx.db.patch(doc._id, { userId: toUserId });
  }
  return docs.length;
}

/**
 * One-off recovery after Auth v2 created a second users row for the same person.
 * Moves all app data from `fromUserId` to `toUserId`, then deletes `fromUserId`.
 *
 * Run from the dashboard / CLI, e.g.:
 *   npx convex run users:reassignUserData '{"fromUserId":"...","toUserId":"..."}'
 */
export const reassignUserData = internalMutation({
  args: {
    fromUserId: v.id("users"),
    toUserId: v.id("users"),
  },
  returns: v.object({
    expenses: v.number(),
    expensesFiles: v.number(),
    bankAccounts: v.number(),
    bankAccountCards: v.number(),
    creditCardStatements: v.number(),
    creditCardTransactions: v.number(),
    creditCardCategories: v.number(),
  }),
  handler: async (ctx, args) => {
    const { fromUserId, toUserId } = args;
    if (fromUserId === toUserId) {
      throw new Error("fromUserId and toUserId must differ");
    }
    const fromUser = await ctx.db.get(fromUserId);
    const toUser = await ctx.db.get(toUserId);
    if (!fromUser || !toUser) {
      throw new Error("Both users must exist");
    }

    const expenseDocs = await ctx.db
      .query("expenses")
      .withIndex("by_userId_and_date", (q) => q.eq("userId", fromUserId))
      .collect();
    for (const doc of expenseDocs) {
      await ctx.db.patch(doc._id, { userId: toUserId });
    }
    const expenses = expenseDocs.length;
    // expensesFiles has no by_userId index.
    const expenseFiles = await ctx.db.query("expensesFiles").collect();
    let expensesFiles = 0;
    for (const doc of expenseFiles) {
      if (doc.userId === fromUserId) {
        await ctx.db.patch(doc._id, { userId: toUserId });
        expensesFiles += 1;
      }
    }
    const bankAccounts = await reassignByUserIdIndex(
      ctx,
      "bankAccounts",
      fromUserId,
      toUserId,
    );
    const bankAccountCards = await reassignByUserIdIndex(
      ctx,
      "bankAccountCards",
      fromUserId,
      toUserId,
    );
    const creditCardStatements = await reassignByUserIdIndex(
      ctx,
      "creditCardStatements",
      fromUserId,
      toUserId,
    );
    const creditCardCategories = await reassignByUserIdIndex(
      ctx,
      "creditCardCategories",
      fromUserId,
      toUserId,
    );

    const transactions = await ctx.db
      .query("creditCardTransactions")
      .withIndex("by_userId_and_date", (q) => q.eq("userId", fromUserId))
      .collect();
    for (const doc of transactions) {
      await ctx.db.patch(doc._id, { userId: toUserId });
    }

    // Saved analyses are a cache of the data above and can be regenerated.
    const analyses = await ctx.db
      .query("yearAnalyses")
      .withIndex("by_userId_and_year", (q) => q.eq("userId", fromUserId))
      .collect();
    for (const analysis of analyses) {
      await ctx.db.delete(analysis._id);
    }

    // Prefer keeping profile fields from the older account when the new one is empty.
    await ctx.db.patch(toUserId, {
      name: toUser.name ?? fromUser.name,
      email: toUser.email ?? fromUser.email,
      image: toUser.image ?? fromUser.image,
      emailVerificationTime:
        toUser.emailVerificationTime ?? fromUser.emailVerificationTime,
    });

    await ctx.db.delete(fromUserId);

    return {
      expenses,
      expensesFiles,
      bankAccounts,
      bankAccountCards,
      creditCardStatements,
      creditCardTransactions: transactions.length,
      creditCardCategories,
    };
  },
});

/**
 * Lists users so you can pick fromUserId / toUserId in the dashboard.
 */
export const listUsersForMigration = internalQuery({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("users"),
      _creationTime: v.number(),
      name: v.optional(v.string()),
      email: v.optional(v.string()),
    }),
  ),
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    return users.map((u) => ({
      _id: u._id,
      _creationTime: u._creationTime,
      name: u.name,
      email: u.email,
    }));
  },
});
