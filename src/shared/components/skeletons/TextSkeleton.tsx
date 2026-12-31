import { Box, Skeleton, type BoxProps } from "@chakra-ui/react";

interface TextSkeletonProps extends Omit<BoxProps, "children" | "as"> {
  /** Length of the text it stands for. */
  width?: BoxProps["width"];
  /** Adds a second line on phones, where long texts don't fit in one. */
  wraps?: boolean;
}

/**
 * Placeholder for one line of text. It is as tall as a real line, so pass the
 * `fontSize` or `textStyle` of the text it replaces to avoid a layout shift.
 */
export default function TextSkeleton({
  width = "full",
  wraps = false,
  ...props
}: TextSkeletonProps) {
  const lineProps: BoxProps = {
    // A span is also valid inside paragraphs and buttons.
    as: "span",
    display: "flex",
    alignItems: "center",
    maxW: "full",
    h: "1lh",
  };
  const bar = <Skeleton as="span" display="block" w="full" h="0.75em" />;

  return (
    <>
      <Box {...lineProps} width={width} {...props}>
        {bar}
      </Box>
      {wraps && (
        <Box {...lineProps} {...props} mt={0} width="50%" hideFrom="md">
          {bar}
        </Box>
      )}
    </>
  );
}
