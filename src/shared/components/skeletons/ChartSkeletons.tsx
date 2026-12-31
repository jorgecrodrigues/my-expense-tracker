import { Box, Center, Flex, HStack, Skeleton, Stack } from "@chakra-ui/react";
import TextSkeleton from "./TextSkeleton";

/** Relative height of each month, so the placeholder reads as a bar chart. */
const BAR_HEIGHTS = [45, 62, 50, 78, 58, 70, 88, 64, 74, 55, 82, 68];
const Y_TICKS = 5;
/** Large shapes look heavier than text, so they are toned down. */
const SHAPE_OPACITY = 0.6;

interface BarChartSkeletonProps {
  height?: number;
  /** Grows past `height` to fill a flex column parent. */
  fill?: boolean;
  /** Series in the legend; 0 hides it. */
  legendItems?: number;
}

/** Stands for `MonthlyStackedBarChart`; takes the same `height` and `fill`. */
export function BarChartSkeleton({
  height = 300,
  fill = false,
  legendItems = 0,
}: BarChartSkeletonProps) {
  return (
    <Flex
      aria-hidden
      direction="column"
      gap={3}
      w="full"
      {...(fill ? { flex: `1 1 ${height}px`, minH: height } : { h: height })}
    >
      <HStack flex="1" align="stretch" gap={{ base: 2, md: 4 }}>
        <Stack justify="space-between" w={{ base: 10, md: 14 }} pb={6} flexShrink={0}>
          {Array.from({ length: Y_TICKS }, (_, index) => (
            <TextSkeleton key={index} textStyle="xs" />
          ))}
        </Stack>
        <HStack flex="1" align="stretch" gap={{ base: 1, md: 3 }} minW={0}>
          {BAR_HEIGHTS.map((barHeight, index) => (
            <Flex
              key={index}
              direction="column"
              align="center"
              flex="1"
              minW={0}
            >
              <Box flexGrow={100 - barHeight} flexBasis={0} />
              <Skeleton
                flexGrow={barHeight}
                flexBasis={0}
                w="full"
                maxW="48px"
                borderBottomRadius="none"
                opacity={SHAPE_OPACITY}
              />
              <TextSkeleton textStyle="xs" width="70%" mt={2} />
            </Flex>
          ))}
        </HStack>
      </HStack>
      {legendItems > 0 && (
        <HStack justify="center" gap={4}>
          {Array.from({ length: legendItems }, (_, index) => (
            <TextSkeleton key={index} textStyle="xs" width="4rem" />
          ))}
        </HStack>
      )}
    </Flex>
  );
}

/** Stands for the 220px category donuts, with the total in the middle. */
export function DonutSkeleton() {
  return (
    <Center aria-hidden position="relative" boxSize="220px" flexShrink={0} mx="auto">
      <Skeleton
        boxSize="209px"
        borderRadius="full"
        opacity={SHAPE_OPACITY}
        maskImage="radial-gradient(closest-side, transparent 65%, black 66%)"
      />
      <Stack position="absolute" gap={0} align="center">
        <TextSkeleton textStyle="lg" width="5rem" />
        <TextSkeleton textStyle="xs" width="2.5rem" />
      </Stack>
    </Center>
  );
}
