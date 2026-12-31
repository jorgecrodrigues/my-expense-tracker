import { Stack, type StackProps } from "@chakra-ui/react";

interface LoadingRegionProps extends StackProps {
  /** What is loading, e.g. "Loading bills". Read by screen readers. */
  label: string;
}

/** Groups the skeletons of one section and names them for screen readers. */
export default function LoadingRegion({ label, ...props }: LoadingRegionProps) {
  return <Stack role="status" aria-label={label} aria-busy {...props} />;
}
