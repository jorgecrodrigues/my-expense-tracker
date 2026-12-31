import { Box, Center, HStack, Skeleton, Stack } from "@chakra-ui/react";
import LoadingRegion from "@/shared/components/skeletons/LoadingRegion";
import TableRowsSkeleton from "@/shared/components/skeletons/TableRowsSkeleton";
import TextSkeleton from "@/shared/components/skeletons/TextSkeleton";

const LABEL = "Loading bills";

interface BillsSkeletonProps {
  /** Icon buttons at the end of each bill. */
  actionCount: number;
}

function ActionsSkeleton({ actionCount }: BillsSkeletonProps) {
  return (
    <HStack gap={0}>
      {Array.from({ length: actionCount }, (_, index) => (
        // As large as the icon buttons, which set the height of the row.
        <Center key={index} boxSize={10}>
          <Skeleton boxSize={5} />
        </Center>
      ))}
    </HStack>
  );
}

const statusSkeleton = <Skeleton h={5} w="4rem" />;

const categorySkeleton = (
  <HStack gap={1.5}>
    <Skeleton boxSize="2.5" borderRadius="full" />
    <TextSkeleton fontSize="sm" width="5rem" />
  </HStack>
);

/** Rows of the bills table, to render under its header. */
export function BillRowsSkeleton({ actionCount }: BillsSkeletonProps) {
  return (
    <TableRowsSkeleton
      label={LABEL}
      rows={6}
      cells={[
        <Skeleton boxSize={4} />,
        <TextSkeleton fontSize="sm" width="9rem" />,
        categorySkeleton,
        <TextSkeleton fontSize="sm" width="6rem" />,
        statusSkeleton,
        <TextSkeleton width="5rem" ms="auto" />,
        <ActionsSkeleton actionCount={actionCount} />,
      ]}
    />
  );
}

/** Same as the rows, laid out as the cards shown on phones. */
export function BillCardsSkeleton({ actionCount }: BillsSkeletonProps) {
  return (
    <LoadingRegion label={LABEL} gap={2}>
      {Array.from({ length: 4 }, (_, index) => (
        <Box
          key={index}
          borderWidth="1px"
          borderColor="border.subtle"
          borderRadius="lg"
          p={3}
        >
          <HStack align="flex-start" gap={3}>
            <Skeleton boxSize={4} mt={0.5} />
            <Stack gap={2} flex="1" minW={0}>
              <HStack justify="space-between" gap={3}>
                <TextSkeleton fontSize="sm" width="8rem" />
                <TextSkeleton fontSize="sm" width="5rem" />
              </HStack>
              <TextSkeleton fontSize="xs" width="6rem" />
              <HStack justify="space-between" gap={2} wrap="wrap">
                <HStack gap={2}>
                  {statusSkeleton}
                  {categorySkeleton}
                </HStack>
                <Box ms="auto">
                  <ActionsSkeleton actionCount={actionCount} />
                </Box>
              </HStack>
            </Stack>
          </HStack>
        </Box>
      ))}
    </LoadingRegion>
  );
}
