import type { ComponentType } from "react";
import { Box, Flex, HStack, Icon, Stack, Text } from "@chakra-ui/react";
import {
  IconCalendarDue,
  IconChartBar,
  IconPercentage,
  IconReceipt,
  IconRepeat,
  IconTrendingDown,
  IconTrendingUp,
  type IconProps,
} from "@tabler/icons-react";
import type { YearInsights } from "../../../../convex/lib/yearInsights";
import { buildHighlights, type Highlight } from "../utils/insights";
import InsightsPanel from "./InsightsPanel";

const ICONS: Record<Highlight["id"], ComponentType<IconProps>> = {
  charges: IconPercentage,
  rising: IconTrendingUp,
  price: IconRepeat,
  peak: IconChartBar,
  unpaid: IconReceipt,
  falling: IconTrendingDown,
  installments: IconCalendarDue,
};

const TONES: Record<Highlight["tone"], string> = {
  bad: "red",
  good: "green",
  neutral: "blue",
};

export default function Highlights({ insights }: { insights: YearInsights }) {
  const highlights = buildHighlights(insights);

  return (
    <InsightsPanel title="Highlights" subtitle="What stands out this year.">
      {highlights.length === 0 ? (
        <Text fontSize="sm" color="fg.muted">
          Nothing unusual so far. Highlights appear as more months are added.
        </Text>
      ) : (
        <Stack as="ul" aria-label="Highlights" gap={4} listStyleType="none">
          {highlights.map((item) => (
            <HStack as="li" key={item.id} gap={3} align="flex-start">
              <Flex
                aria-hidden
                boxSize={8}
                flexShrink={0}
                align="center"
                justify="center"
                borderRadius="lg"
                bg={`${TONES[item.tone]}.subtle`}
                color={`${TONES[item.tone]}.fg`}
              >
                <Icon as={ICONS[item.id]} boxSize={4.5} />
              </Flex>
              <Box minW={0}>
                <Text fontSize="sm" fontWeight="semibold">
                  {item.title}
                </Text>
                <Text fontSize="sm" color="fg.muted">
                  {item.detail}
                </Text>
              </Box>
            </HStack>
          ))}
        </Stack>
      )}
    </InsightsPanel>
  );
}
