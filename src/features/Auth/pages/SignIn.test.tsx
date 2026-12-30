// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";

const { signInMock, toasterMock, useOauthMock } = vi.hoisted(() => ({
  signInMock: vi.fn(),
  toasterMock: { create: vi.fn() },
  useOauthMock: vi.fn(
    (): { flowError: { error: string } | null } => ({ flowError: null }),
  ),
}));

vi.mock("@convex-dev/auth/methods/github/react", () => ({
  useSignInWithGithub: () => ({
    signIn: signInMock,
  }),
  useOauth: () => useOauthMock(),
}));

vi.mock("../../../../convex/_generated/api", () => ({
  api: {
    auth: {
      startSignInWithGithub: "auth:startSignInWithGithub",
      completeSignInWithGithub: "auth:completeSignInWithGithub",
    },
  },
}));

vi.mock("@/components/ui/toaster", () => ({ toaster: toasterMock }));

vi.mock("@/shared/components/icons/BrandIcon", () => ({
  BrandIcon: () => <div>BrandIcon</div>,
}));

import SignIn from "./SignIn";

function renderSignIn() {
  render(
    <ChakraProvider value={defaultSystem}>
      <SignIn />
    </ChakraProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  useOauthMock.mockReturnValue({ flowError: null });
});

describe("SignIn", () => {
  it("renders the brand, sign-in copy and github button", () => {
    renderSignIn();

    expect(
      screen.getByRole("heading", { level: 1, name: "My Expense Tracker" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Sign in to your account",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Use your GitHub account to sign in and manage your expenses.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /sign in with github/i }),
    ).toBeEnabled();
  });

  it("offers the theme toggle before signing in", () => {
    renderSignIn();

    expect(
      screen.getByRole("button", { name: "Toggle color mode" }),
    ).toBeInTheDocument();
  });

  it("hides the sample figures from assistive technology", () => {
    renderSignIn();

    expect(
      screen.getByText("Bills this month").closest("[aria-hidden]"),
    ).toBeInTheDocument();
  });

  it("calls signIn and shows a loading state", () => {
    signInMock.mockReturnValue(new Promise(() => {}));
    renderSignIn();

    fireEvent.click(
      screen.getByRole("button", { name: /sign in with github/i }),
    );

    expect(signInMock).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("button", { name: /redirecting to github/i }),
    ).toBeDisabled();
  });

  it("shows an error toast and re-enables the button when sign-in fails to start", async () => {
    signInMock.mockResolvedValue({
      status: "error",
      userError: { error: "OTHER_ERROR", cause: new Error("unreachable") },
    });
    renderSignIn();

    fireEvent.click(
      screen.getByRole("button", { name: /sign in with github/i }),
    );

    await waitFor(() =>
      expect(toasterMock.create).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "error",
          title: "Could not sign in",
          description: "Couldn't start GitHub sign-in. Please try again.",
        }),
      ),
    );
    expect(
      screen.getByRole("button", { name: /sign in with github/i }),
    ).toBeEnabled();
  });

  it("shows an error toast when OAuth flow fails after redirect", async () => {
    useOauthMock.mockReturnValue({
      flowError: { error: "ACCESS_DENIED" },
    });
    renderSignIn();

    await waitFor(() =>
      expect(toasterMock.create).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "error",
          title: "Could not sign in",
          description: "Sign-in was cancelled.",
        }),
      ),
    );
  });
});
