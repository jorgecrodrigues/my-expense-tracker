// @vitest-environment jsdom
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { ChakraProvider, defaultSystem, Table } from "@chakra-ui/react";
import TableRowsSkeleton from "./TableRowsSkeleton";
import TextSkeleton from "./TextSkeleton";

function renderWithChakra(ui: ReactElement) {
  return render(<ChakraProvider value={defaultSystem}>{ui}</ChakraProvider>);
}

afterEach(() => {
  cleanup();
});

describe("TableRowsSkeleton", () => {
  it("renders the rows and announces the loading once", () => {
    renderWithChakra(
      <Table.Root>
        <Table.Body>
          <TableRowsSkeleton
            label="Loading bills"
            rows={4}
            cells={[<TextSkeleton />, <TextSkeleton />]}
          />
        </Table.Body>
      </Table.Root>,
    );

    expect(screen.getAllByRole("row")).toHaveLength(4);
    expect(screen.getAllByRole("cell")).toHaveLength(8);
    expect(screen.getAllByText("Loading bills")).toHaveLength(1);
  });
});
