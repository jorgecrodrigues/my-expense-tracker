import { Badge, HStack, Stack, Text } from "@chakra-ui/react";
import { formatCents } from "@/features/CreditCard/utils/creditCard";
import {
  MIN_RECURRING_MONTHS,
  type RecurringItem,
} from "../../../../convex/lib/yearInsights";
import InsightsPanel, { ChangeBadge } from "./InsightsPanel";
import LimitedList from "./LimitedList";

export default function RecurringList({ items }: { items: RecurringItem[] }) {
  const latestCents = items.reduce((sum, item) => sum + item.lastCents, 0);

  return (
    <InsightsPanel
      title="Recurring spending"
      subtitle={
        items.length > 0
          ? `The latest charges add up to ${formatCents(latestCents)}. Change is since the first charge of the year.`
          : `Charged in at least ${MIN_RECURRING_MONTHS} months.`
      }
    >
      {items.length === 0 ? (
        <Text fontSize="sm" color="fg.muted">
          No recurring spending found.
        </Text>
      ) : (
        <LimitedList items={items} label="recurring charges">
          {(item) => (
            <HStack
              as="li"
              key={`${item.source}-${item.name}`}
              justify="space-between"
              gap={3}
            >
              <Stack gap={0.5} minW={0}>
                <Text fontSize="sm" fontWeight="medium" truncate>
                  {item.name}
                </Text>
                <HStack gap={2}>
                  <Badge size="sm" colorPalette={item.source === "bill" ? "brand" : "purple"}>
                    {item.source === "bill" ? "Bill" : "Card"}
                  </Badge>
                  <Text fontSize="xs" color="fg.muted">
                    {item.months} months · {formatCents(item.totalCents)} in total
                  </Text>
                </HStack>
              </Stack>
              <HStack gap={2} flexShrink={0}>
                <ChangeBadge current={item.lastCents} previous={item.firstCents} />
                <Text fontSize="sm" fontWeight="semibold">
                  {formatCents(item.lastCents)}
                </Text>
              </HStack>
            </HStack>
          )}
        </LimitedList>
      )}
    </InsightsPanel>
  );
}
