import React from "react";
import { Button, Stack } from "@chakra-ui/react";

/** List that starts with its first items and can be expanded. */
export default function LimitedList<T>({
  items,
  label,
  limit = 6,
  children,
}: {
  items: T[];
  /** What the list contains, e.g. "bill categories". */
  label: string;
  limit?: number;
  children: (item: T) => React.ReactNode;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const visible = expanded ? items : items.slice(0, limit);

  return (
    <Stack gap={3}>
      <Stack as="ul" aria-label={label} gap={4} listStyleType="none">
        {visible.map(children)}
      </Stack>
      {items.length > limit && (
        <Button
          size="sm"
          variant="ghost"
          alignSelf="flex-start"
          ms={-3}
          aria-expanded={expanded}
          aria-label={expanded ? `Show fewer ${label}` : `Show all ${items.length} ${label}`}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show fewer" : `Show all ${items.length}`}
        </Button>
      )}
    </Stack>
  );
}
