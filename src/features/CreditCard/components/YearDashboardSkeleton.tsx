import { Box, Flex, HStack, SimpleGrid, Skeleton, Stack } from "@chakra-ui/react";
import {
  BarChartSkeleton,
  DonutSkeleton,
} from "@/shared/components/skeletons/ChartSkeletons";
import {
  AmountListSkeleton,
  MeterListSkeleton,
} from "@/shared/components/skeletons/ListSkeletons";
import LoadingRegion from "@/shared/components/skeletons/LoadingRegion";
import PanelSkeleton from "@/shared/components/skeletons/PanelSkeleton";
import TextSkeleton from "@/shared/components/skeletons/TextSkeleton";
import { YearSummaryCardsSkeleton } from "./YearSummaryCards";

const LABEL = "Loading yearly report";

interface YearSelection {
  hasMonth: boolean;
  hasCategory: boolean;
}

function ReportPanels({ hasMonth, hasCategory }: YearSelection) {
  return (
    <>
      <YearSummaryCardsSkeleton hasMonth={hasMonth} />

      <SimpleGrid columns={{ base: 1, lg: 5 }} gap={4}>
        <Box gridColumn={{ lg: "span 3" }} minW={0}>
          <PanelSkeleton
            title="Monthly overview"
            subtitle="long"
            controls={<Skeleton h={9} w="11rem" borderRadius="lg" />}
          >
            <BarChartSkeleton fill legendItems={2} />
            <TextSkeleton fontSize="xs" width="24rem" mx="auto" mt={1} wraps />
          </PanelSkeleton>
        </Box>
        <Box gridColumn={{ lg: "span 2" }} minW={0}>
          <PanelSkeleton title="Spending by category" subtitle="short">
            <Flex wrap="wrap" gap={4} align="center">
              <DonutSkeleton />
              <Box flex="1 1 16rem" minW={0} maxH="320px" overflow="hidden" pr={1}>
                <MeterListSkeleton items={5} swatch padded />
              </Box>
            </Flex>
          </PanelSkeleton>
        </Box>
      </SimpleGrid>

      <SimpleGrid columns={{ base: 1, lg: 5 }} gap={4}>
        <Box gridColumn={{ lg: "span 2" }} minW={0}>
          <PanelSkeleton title="Top merchants" subtitle="short">
            <AmountListSkeleton items={10} />
          </PanelSkeleton>
        </Box>
        <Box gridColumn={{ lg: "span 3" }} minW={0}>
          <PanelSkeleton title="Transactions" subtitle="short">
            {hasMonth || hasCategory ? (
              <AmountListSkeleton items={6} gap={4} />
            ) : (
              // Only a hint is shown until something is selected.
              <TextSkeleton width="20rem" mx="auto" my={8} />
            )}
          </PanelSkeleton>
        </Box>
      </SimpleGrid>
    </>
  );
}

/** The report of a known year, under its real heading. */
export function YearReportSkeleton(props: YearSelection) {
  return (
    <LoadingRegion label={LABEL} gap={4}>
      <ReportPanels {...props} />
    </LoadingRegion>
  );
}

/** The whole section, for when the year to show is not known yet. */
export default function YearDashboardSkeleton(props: YearSelection) {
  return (
    <LoadingRegion label={LABEL} gap={4}>
      <HStack justify="space-between" align="flex-end" gap="md" wrap="wrap">
        <Stack gap={1} minW={0}>
          <TextSkeleton textStyle="lg" width="11rem" />
          <TextSkeleton fontSize="sm" width="20rem" />
        </Stack>
        <Skeleton h={10} w="240px" maxW="full" />
      </HStack>
      <ReportPanels {...props} />
    </LoadingRegion>
  );
}
