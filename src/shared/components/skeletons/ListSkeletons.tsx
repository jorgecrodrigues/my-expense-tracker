import { Box, HStack, Skeleton, SkeletonCircle, Stack } from "@chakra-ui/react";
import TextSkeleton from "./TextSkeleton";

/** Varied so consecutive lines don't look like a solid block. */
const NAME_WIDTHS = ["7rem", "5rem", "8.5rem", "6rem", "7.5rem", "4.5rem"];
const nameWidth = (index: number) => NAME_WIDTHS[index % NAME_WIDTHS.length];

interface MeterListSkeletonProps {
  items?: number;
  /** Color dot before the name. */
  swatch?: boolean;
  /** Matches lists whose items are padded buttons. */
  padded?: boolean;
  gap?: number;
}

/** Categories with an amount, a share bar and a caption. */
export function MeterListSkeleton({
  items = 4,
  swatch = false,
  padded = false,
  gap = padded ? 1 : 4,
}: MeterListSkeletonProps) {
  return (
    <Stack aria-hidden gap={gap} w="full">
      {Array.from({ length: items }, (_, index) => (
        <Box
          key={index}
          {...(padded && {
            px: 2.5,
            py: 2,
            borderWidth: "1px",
            borderColor: "transparent",
          })}
        >
          <HStack justify="space-between" gap={2}>
            <HStack gap={2} minW={0}>
              {swatch && <SkeletonCircle size="2.5" />}
              <TextSkeleton fontSize="sm" width={nameWidth(index)} />
            </HStack>
            <TextSkeleton fontSize="sm" width="6rem" />
          </HStack>
          <Skeleton h="1.5" mt={1.5} borderRadius="full" />
          <TextSkeleton fontSize="xs" width="40%" mt={1} />
        </Box>
      ))}
    </Stack>
  );
}

/** Lines with a name on one side and an amount on the other. */
export function AmountListSkeleton({
  items = 8,
  gap = 2,
}: {
  items?: number;
  gap?: number;
}) {
  return (
    <Stack aria-hidden gap={gap}>
      {Array.from({ length: items }, (_, index) => (
        <HStack key={index} justify="space-between" gap={3}>
          <TextSkeleton fontSize="sm" width={nameWidth(index)} />
          <TextSkeleton fontSize="sm" width="5rem" />
        </HStack>
      ))}
    </Stack>
  );
}

/** Icon tiles followed by a title and a description. */
export function IconListSkeleton({ items = 4 }: { items?: number }) {
  return (
    <Stack aria-hidden gap={4}>
      {Array.from({ length: items }, (_, index) => (
        <HStack key={index} gap={3} align="flex-start">
          <Skeleton boxSize={8} borderRadius="lg" />
          <Box flex="1" minW={0}>
            <TextSkeleton fontSize="sm" width={nameWidth(index)} />
            <TextSkeleton fontSize="sm" width="85%" />
          </Box>
        </HStack>
      ))}
    </Stack>
  );
}

/** Paragraph; the last line is shorter. */
export function ParagraphSkeleton({ lines = 4 }: { lines?: number }) {
  return (
    <Box aria-hidden fontSize="sm">
      {Array.from({ length: lines }, (_, index) => (
        <TextSkeleton key={index} width={index === lines - 1 ? "60%" : "full"} />
      ))}
    </Box>
  );
}
