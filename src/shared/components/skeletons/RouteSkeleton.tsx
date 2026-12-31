import type { ReactNode } from "react";
import { Box, SimpleGrid, Stack } from "@chakra-ui/react";
import { useLocation } from "wouter";
import PageHeader from "@/shared/components/PageHeader";
import { BarChartSkeleton, DonutSkeleton } from "./ChartSkeletons";
import {
  AmountListSkeleton,
  IconListSkeleton,
  MeterListSkeleton,
  ParagraphSkeleton,
} from "./ListSkeletons";
import LoadingRegion from "./LoadingRegion";
import PanelSkeleton from "./PanelSkeleton";
import StatCardsSkeleton from "./StatCardsSkeleton";
import TextSkeleton from "./TextSkeleton";

const cards = <StatCardsSkeleton cards={[{}, {}, {}, {}]} />;

const list = (
  <PanelSkeleton>
    <AmountListSkeleton items={6} gap={5} />
  </PanelSkeleton>
);

/** Monthly chart with a narrower panel beside it. */
const chartWith = (side: ReactNode) => (
  <SimpleGrid columns={{ base: 1, lg: 5 }} gap={4}>
    <Box gridColumn={{ lg: "span 3" }} minW={0}>
      <PanelSkeleton subtitle="long">
        <BarChartSkeleton fill />
      </PanelSkeleton>
    </Box>
    <Box gridColumn={{ lg: "span 2" }} minW={0}>
      <PanelSkeleton subtitle="short">{side}</PanelSkeleton>
    </Box>
  </SimpleGrid>
);

const categoryCharts = chartWith(
  <Stack gap={4}>
    <DonutSkeleton />
    <MeterListSkeleton swatch padded />
  </Stack>,
);

const text = (
  <PanelSkeleton>
    <ParagraphSkeleton lines={6} />
  </PanelSkeleton>
);

interface RouteLayout {
  matches: (path: string) => boolean;
  /** Left out when the title depends on the data. */
  title?: string;
  sections: ReactNode;
}

const LAYOUTS: RouteLayout[] = [
  {
    // "/" redirects to the dashboard.
    matches: (path) => path === "/" || path.startsWith("/dashboard"),
    title: "Dashboard",
    sections: (
      <>
        {cards}
        {categoryCharts}
        {list}
      </>
    ),
  },
  {
    matches: (path) => path.startsWith("/expenses"),
    title: "Expenses",
    sections: (
      <>
        {cards}
        {list}
      </>
    ),
  },
  {
    matches: (path) => path.startsWith("/credit-card/statements/"),
    sections: (
      <>
        {cards}
        {list}
      </>
    ),
  },
  {
    matches: (path) => path.startsWith("/credit-card"),
    title: "Credit Card",
    sections: (
      <>
        {cards}
        {categoryCharts}
      </>
    ),
  },
  {
    matches: (path) => path.startsWith("/insights"),
    title: "Insights",
    sections: (
      <>
        {cards}
        {chartWith(<IconListSkeleton items={5} />)}
      </>
    ),
  },
];

/**
 * Shown while the code of a page downloads. It roughly follows the layout of
 * the page being opened, which then shows its own, more precise skeletons.
 */
export default function RouteSkeleton() {
  const [path] = useLocation();
  const layout = LAYOUTS.find(({ matches }) => matches(path));

  return (
    <LoadingRegion label="Loading page" gap={6}>
      {layout?.title ? (
        <PageHeader
          title={layout.title}
          description={<TextSkeleton width="18rem" />}
        />
      ) : (
        <Stack gap={1}>
          <TextSkeleton textStyle={{ base: "2xl", md: "3xl" }} width="12rem" />
          <TextSkeleton width="18rem" />
        </Stack>
      )}
      {layout?.sections ?? text}
    </LoadingRegion>
  );
}
