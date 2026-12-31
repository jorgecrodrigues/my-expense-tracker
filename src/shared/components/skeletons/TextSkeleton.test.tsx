// @vitest-environment jsdom
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import TextSkeleton from "./TextSkeleton";

function renderWithChakra(ui: ReactElement) {
  return render(<ChakraProvider value={defaultSystem}>{ui}</ChakraProvider>);
}

afterEach(() => {
  cleanup();
});

describe("TextSkeleton", () => {
  it("only uses elements that are valid inside a paragraph", () => {
    renderWithChakra(
      <p data-testid="text">
        <TextSkeleton wraps />
      </p>,
    );

    expect(screen.getByTestId("text").querySelector("div")).toBeNull();
  });

  it("adds a second line when the text wraps", () => {
    renderWithChakra(
      <>
        <p data-testid="single">
          <TextSkeleton />
        </p>
        <p data-testid="wrapped">
          <TextSkeleton wraps />
        </p>
      </>,
    );

    expect(screen.getByTestId("single").children).toHaveLength(1);
    expect(screen.getByTestId("wrapped").children).toHaveLength(2);
  });
});
