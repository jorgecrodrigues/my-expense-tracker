import { Box, HStack, Progress, Text } from "@chakra-ui/react";
import {
  categoryLabel,
  formatCents,
} from "@/features/CreditCard/utils/creditCard";
import type { CategoryTrend } from "../../../../convex/lib/yearInsights";
import InsightsPanel, { ChangeBadge } from "./InsightsPanel";
import LimitedList from "./LimitedList";

export default function CategoryTrends({
  title,
  categories,
  emptyMessage,
}: {
  title: string;
  categories: CategoryTrend[];
  emptyMessage: string;
}) {
  const positive = categories.filter((c) => c.totalCents > 0);
  const total = positive.reduce((sum, c) => sum + c.totalCents, 0);

  return (
    <InsightsPanel
      title={title}
      subtitle="Monthly average in the first and second halves of the year."
    >
      {positive.length === 0 ? (
        <Text fontSize="sm" color="fg.muted">
          {emptyMessage}
        </Text>
      ) : (
        <LimitedList items={positive} label={title.toLowerCase()}>
          {(item) => {
            const percent = Math.round((item.totalCents / total) * 100);
            const name = categoryLabel(item.category);
            const hasTrend =
              item.firstHalfAverageCents > 0 || item.secondHalfAverageCents > 0;
            return (
              <Box as="li" key={item.category}>
                <HStack justify="space-between" gap={2}>
                  <Text fontSize="sm" fontWeight="medium" truncate>
                    {name}
                  </Text>
                  <HStack gap={2} flexShrink={0}>
                    <Text fontSize="sm" fontWeight="semibold">
                      {formatCents(item.totalCents)}
                    </Text>
                    <Text fontSize="xs" color="fg.muted" w="2.25rem" textAlign="right">
                      {percent}%
                    </Text>
                  </HStack>
                </HStack>
                <Progress.Root
                  value={percent}
                  size="xs"
                  my={1.5}
                  aria-label={`${name}: ${percent}%`}
                >
                  <Progress.Track borderRadius="full">
                    <Progress.Range borderRadius="full" />
                  </Progress.Track>
                </Progress.Root>
                {hasTrend && (
                  <HStack gap={2} minH={5}>
                    <Text fontSize="xs" color="fg.muted">
                      {formatCents(item.firstHalfAverageCents)} →{" "}
                      {formatCents(item.secondHalfAverageCents)} a month
                    </Text>
                    <ChangeBadge
                      current={item.secondHalfAverageCents}
                      previous={item.firstHalfAverageCents}
                    />
                  </HStack>
                )}
              </Box>
            );
          }}
        </LimitedList>
      )}
    </InsightsPanel>
  );
}
