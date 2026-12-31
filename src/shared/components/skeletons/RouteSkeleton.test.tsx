// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import RouteSkeleton from "./RouteSkeleton";

function renderAt(path: string) {
  window.history.pushState({}, "", path);
  return render(
    <ChakraProvider value={defaultSystem}>
      <RouteSkeleton />
    </ChakraProvider>,
  );
}

beforeEach(() => {
  window.history.pushState({}, "", "/");
});

afterEach(() => {
  cleanup();
});

describe("RouteSkeleton", () => {
  it.each([
    ["/", "Dashboard"],
    ["/dashboard/month/3/year/2025/category/Housing", "Dashboard"],
    ["/expenses", "Expenses"],
    ["/credit-card", "Credit Card"],
    ["/insights", "Insights"],
  ])("shows the title of the page opened at %s", (path, title) => {
    renderAt(path);

    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
    expect(
      screen.getByRole("status", { name: "Loading page" }),
    ).toBeInTheDocument();
  });

  it.each(["/credit-card/statements/abc123", "/about"])(
    "does not guess the title of %s",
    (path) => {
      renderAt(path);

      expect(screen.queryByRole("heading")).not.toBeInTheDocument();
      expect(
        screen.getByRole("status", { name: "Loading page" }),
      ).toBeInTheDocument();
    },
  );
});
