import type { ReactNode } from "react";
import { HStack, Stack } from "@chakra-ui/react";
import Panel, { PanelTitle } from "@/shared/components/Panel";
import TextSkeleton from "./TextSkeleton";

interface PanelSkeletonProps {
  /** Leave it out when the title is not known yet. */
  title?: string;
  /** Reserves the text under the title; long ones take two lines on phones. */
  subtitle?: "short" | "long";
  /** Placeholder of the controls at the end of the heading. */
  controls?: ReactNode;
  children: ReactNode;
}

/** Panel with its heading in place and a skeleton as the content. */
export default function PanelSkeleton({
  title,
  subtitle,
  controls,
  children,
}: PanelSkeletonProps) {
  return (
    <Panel h="full" display="flex" flexDirection="column">
      <HStack justify="space-between" align="flex-start" wrap="wrap" gap={3} mb={4}>
        <Stack gap={0.5} minW={0}>
          {title ? (
            <PanelTitle>{title}</PanelTitle>
          ) : (
            <TextSkeleton fontSize="md" lineHeight="short" width="10rem" />
          )}
          {subtitle && (
            <TextSkeleton
              fontSize="sm"
              width={subtitle === "long" ? "24rem" : "12rem"}
              wraps={subtitle === "long"}
            />
          )}
        </Stack>
        {controls}
      </HStack>
      {children}
    </Panel>
  );
}
