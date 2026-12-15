import { components, internal } from "./_generated/api";
import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupGithub } from "@convex-dev/auth/methods/github/server";
import type { ComponentApi as AuthComponentApi } from "@convex-dev/auth/_generated/component";
import type { ComponentApi as GithubComponentApi } from "@convex-dev/auth/components/github/_generated/component";

// Frontend origin the OAuth flow returns to. Set SITE_URL on the deployment
// when the app is not served from the Vite default.
const SITE_URL = process.env.SITE_URL ?? "http://localhost:5173";

// `npx convex dev` regenerates `components` with typed auth mounts.
const authComponents = components as unknown as {
  auth: AuthComponentApi;
  authGithub: GithubComponentApi;
};

const auth = setupConvexAuth({ component: authComponents.auth });
export const { signOut, refreshSession, isAuthenticated } = auth;

export const { startSignInWithGithub, completeSignInWithGithub } = setupGithub(
  auth,
  {
    component: authComponents.authGithub,
    allowedRedirectOrigins: [SITE_URL],
  },
).attachUserCallbacks({ createUser: internal.users.createUser });
