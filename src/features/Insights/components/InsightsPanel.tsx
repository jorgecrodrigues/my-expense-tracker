import type { ReactNode } from "react";
import { Badge, Stack, Text } from "@chakra-ui/react";
import Panel, { PanelTitle } from "@/shared/components/Panel";
import { percentChange } from "@/features/Dashboard/utils/dashboardMetrics";

export default function InsightsPanel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <Panel
      as="section"
      aria-label={title}
      h="full"
      display="flex"
      flexDirection="column"
    >
      <Stack gap={0.5} mb={4}>
        <PanelTitle>{title}</PanelTitle>
        {subtitle && (
          <Text fontSize="sm" color="fg.muted">
            {subtitle}
          </Text>
        )}
      </Stack>
      {children}
    </Panel>
  );
}

export function ChangeBadge({
  current,
  previous,
}: {
  current: number;
  previous: number;
}) {
  if (previous <= 0) return null;
  const change = percentChange(current, previous);
  if (change === null || Math.abs(change) < 1) return null;
  return (
    <Badge colorPalette={change > 0 ? "red" : "green"} variant="subtle">
      {change > 0 ? "+" : ""}
      {change.toFixed(0)}%
    </Badge>
  );
}
