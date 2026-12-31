import type { ComponentProps } from "react";
import { SimpleGrid } from "@chakra-ui/react";
import StatCard from "@/shared/components/StatCard";
import TextSkeleton from "./TextSkeleton";

export interface StatCardSkeletonItem
  extends Omit<ComponentProps<typeof StatCard>, "children" | "label"> {
  /** Leave it out when the label is not known yet. */
  label?: string;
  /** Lines of details under the figure. */
  details?: number;
  /** Whether the first line of details takes two lines on phones. */
  wraps?: boolean;
}

/** Row of headline cards whose labels are known but whose figures are not. */
export default function StatCardsSkeleton({
  cards,
}: {
  cards: StatCardSkeletonItem[];
}) {
  return (
    <SimpleGrid columns={{ base: 2, xl: 4 }} gap={{ base: 3, md: 4 }}>
      {cards.map(({ label, details = 1, wraps, ...card }, index) => (
        <StatCard
          key={label ?? index}
          label={label ?? <TextSkeleton width="6rem" />}
          {...card}
        >
          <TextSkeleton textStyle={{ base: "xl", md: "2xl" }} width="70%" />
          {Array.from({ length: details }, (_, line) => (
            <TextSkeleton
              key={line}
              textStyle="xs"
              width={line === 0 ? "50%" : "65%"}
              wraps={wraps && line === 0}
              // Lines after the first one hold a badge or a progress bar.
              minH={line === 0 ? undefined : 5}
            />
          ))}
        </StatCard>
      ))}
    </SimpleGrid>
  );
}
