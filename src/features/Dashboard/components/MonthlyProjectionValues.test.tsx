// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { ChakraProvider, defaultSystem } from "@chakra-ui/react";
import MonthlyProjectionValues from "./MonthlyProjectionValues";

afterEach(() => {
  cleanup();
});

describe("MonthlyProjectionValues", () => {
  it("reports when the checkbox is toggled", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <ChakraProvider value={defaultSystem}>
        <MonthlyProjectionValues
          checked={false}
          onCheckedChange={onCheckedChange}
        />
      </ChakraProvider>,
    );

    const checkbox = screen.getByRole("checkbox", {
      name: "Show previous year projection values",
    });
    expect(checkbox).not.toBeChecked();

    await user.click(checkbox);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });
});
