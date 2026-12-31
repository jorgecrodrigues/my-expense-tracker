import type { ReactNode } from "react";
import { Table, Text } from "@chakra-ui/react";

interface TableRowsSkeletonProps {
  /** What is loading, e.g. "Loading bills". Read by screen readers. */
  label: string;
  /** Placeholder of each column, shaped like the content it stands for. */
  cells: ReactNode[];
  rows?: number;
}

/** Placeholder rows to render inside a `Table.Body` under the real header. */
export default function TableRowsSkeleton({
  label,
  cells,
  rows = 3,
}: TableRowsSkeletonProps) {
  return Array.from({ length: rows }, (_, rowIndex) => (
    // Rows fade out, since how many are coming is unknown.
    <Table.Row key={`skeleton-${rowIndex}`} opacity={1 - (rowIndex / rows) * 0.7}>
      {cells.map((cell, cellIndex) => (
        <Table.Cell key={cellIndex}>
          {rowIndex === 0 && cellIndex === 0 && <Text srOnly>{label}</Text>}
          {cell}
        </Table.Cell>
      ))}
    </Table.Row>
  ));
}
