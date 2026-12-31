import { GridItem, SimpleGrid, Skeleton } from "@chakra-ui/react";
import { BarChartSkeleton } from "@/shared/components/skeletons/ChartSkeletons";
import {
  IconListSkeleton,
  MeterListSkeleton,
  ParagraphSkeleton,
} from "@/shared/components/skeletons/ListSkeletons";
import LoadingRegion from "@/shared/components/skeletons/LoadingRegion";
import PanelSkeleton from "@/shared/components/skeletons/PanelSkeleton";
import TextSkeleton from "@/shared/components/skeletons/TextSkeleton";
import { InsightsSummaryCardsSkeleton } from "./InsightsSummaryCards";

/** The panels at the top of the page; the rest starts below the fold. */
export default function InsightsSkeleton({ year }: { year: number }) {
  return (
    <LoadingRegion label="Loading insights" gap={4}>
      <InsightsSummaryCardsSkeleton />

      <SimpleGrid columns={{ base: 1, lg: 5 }} gap={4}>
        <GridItem colSpan={{ lg: 3 }} minW={0}>
          <PanelSkeleton title={`Monthly spending · ${year}`} subtitle="long">
            <BarChartSkeleton fill legendItems={2} />
            <TextSkeleton fontSize="xs" width="11rem" mx="auto" mt={1} />
          </PanelSkeleton>
        </GridItem>
        <GridItem colSpan={{ lg: 2 }} minW={0}>
          <PanelSkeleton title="Highlights" subtitle="short">
            <IconListSkeleton items={5} />
          </PanelSkeleton>
        </GridItem>
      </SimpleGrid>

      <PanelSkeleton
        title="AI analysis"
        controls={<Skeleton h={9} w="9.5rem" />}
      >
        <ParagraphSkeleton lines={2} />
      </PanelSkeleton>

      <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
        <PanelSkeleton title="Bill categories" subtitle="long">
          <MeterListSkeleton items={6} />
        </PanelSkeleton>
        <PanelSkeleton title="Card categories" subtitle="long">
          <MeterListSkeleton items={6} />
        </PanelSkeleton>
      </SimpleGrid>
    </LoadingRegion>
  );
}
