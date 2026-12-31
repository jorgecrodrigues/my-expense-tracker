import { Box, Flex, HStack, SimpleGrid, Skeleton, Stack } from "@chakra-ui/react";
import { DonutSkeleton } from "@/shared/components/skeletons/ChartSkeletons";
import {
  AmountListSkeleton,
  MeterListSkeleton,
  ParagraphSkeleton,
} from "@/shared/components/skeletons/ListSkeletons";
import LoadingRegion from "@/shared/components/skeletons/LoadingRegion";
import PanelSkeleton from "@/shared/components/skeletons/PanelSkeleton";
import TextSkeleton from "@/shared/components/skeletons/TextSkeleton";
import { ReportSummaryCardsSkeleton } from "./ReportSummaryCards";

export default function StatementReportSkeleton() {
  return (
    <LoadingRegion label="Loading report" gap={6}>
      <Stack gap={1}>
        <HStack gap={3}>
          <TextSkeleton textStyle={{ base: "2xl", md: "3xl" }} width="14rem" />
          <Skeleton h={5} w="4.5rem" />
        </HStack>
        <TextSkeleton fontSize="sm" width="26rem" wraps />
      </Stack>

      <ReportSummaryCardsSkeleton />

      <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
        <PanelSkeleton title="Spending by category">
          <Flex wrap="wrap" gap={4} align="center">
            <DonutSkeleton />
            <Box flex="1 1 16rem" minW={0}>
              <MeterListSkeleton items={5} swatch gap={2} />
            </Box>
          </Flex>
        </PanelSkeleton>
        <PanelSkeleton title="Top merchants">
          <AmountListSkeleton items={10} />
        </PanelSkeleton>
      </SimpleGrid>

      <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
        <PanelSkeleton title="AI analysis">
          <ParagraphSkeleton lines={8} />
        </PanelSkeleton>
        <PanelSkeleton title="Installments">
          <AmountListSkeleton items={5} gap={4} />
        </PanelSkeleton>
      </SimpleGrid>
    </LoadingRegion>
  );
}
