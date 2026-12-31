// @vitest-environment jsdom
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import LoadingRegion from "./LoadingRegion";

function renderWithChakra(ui: ReactElement) {
  return render(<ChakraProvider value={defaultSystem}>{ui}</ChakraProvider>);
}

afterEach(() => {
  cleanup();
});

describe("LoadingRegion", () => {
  it("announces what is loading", () => {
    renderWithChakra(<LoadingRegion label="Loading report" />);

    expect(
      screen.getByRole("status", { name: "Loading report" }),
    ).toHaveAttribute("aria-busy", "true");
  });
});
