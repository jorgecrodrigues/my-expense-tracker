import { Box, HStack, Progress, Stack, Text } from "@chakra-ui/react";
import {
  categoryLabel,
  formatCents,
} from "@/features/CreditCard/utils/creditCard";
import type { CategoryTrend } from "../../../../convex/lib/yearInsights";
import InsightsPanel, { ChangeBadge } from "./InsightsPanel";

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
      subtitle="Change compares the monthly average of the first and second halves of the year."
    >
      {positive.length === 0 ? (
        <Text fontSize="sm" color="fg.muted">
          {emptyMessage}
        </Text>
      ) : (
        <Stack as="ul" gap={3} listStyleType="none">
          {positive.map((item) => {
            const percent = Math.round((item.totalCents / total) * 100);
            return (
              <Box as="li" key={item.category}>
                <HStack justify="space-between" gap={2} mb={1}>
                  <Text fontSize="sm" fontWeight="medium" truncate>
                    {categoryLabel(item.category)}
                  </Text>
                  <HStack gap={2} flexShrink={0}>
                    <ChangeBadge
                      current={item.secondHalfAverageCents}
                      previous={item.firstHalfAverageCents}
                    />
                    <Text fontSize="sm" fontWeight="semibold">
                      {formatCents(item.totalCents)}
                    </Text>
                  </HStack>
                </HStack>
                <Progress.Root
                  value={percent}
                  size="xs"
                  aria-label={`${categoryLabel(item.category)}: ${percent}%`}
                >
                  <Progress.Track borderRadius="full">
                    <Progress.Range borderRadius="full" />
                  </Progress.Track>
                </Progress.Root>
              </Box>
            );
          })}
        </Stack>
      )}
    </InsightsPanel>
  );
}
