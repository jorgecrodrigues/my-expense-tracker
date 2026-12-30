import React from "react";
import { Box, HStack, Stack, Text } from "@chakra-ui/react";
import MonthlyStackedBarChart from "@/features/Dashboard/components/MonthlyStackedBarChart";
import { percentChange } from "@/features/Dashboard/utils/dashboardMetrics";
import {
  formatCents,
  formatReferenceMonth,
} from "@/features/CreditCard/utils/creditCard";
import type {
  InsightsMonth,
  YearInsights,
} from "../../../../convex/lib/yearInsights";
import InsightsPanel from "./InsightsPanel";
import MonthLinks from "./MonthLinks";

const SERIES = [
  { id: "bills", label: "Bills", color: "brand.solid" },
  { id: "card", label: "Credit card", color: "purple.solid" },
];

function describeAverage(month: InsightsMonth, averageCents: number): string {
  const change = percentChange(month.totalCents, averageCents);
  if (change === null) return "";
  if (Math.abs(change) < 1) return "In line with the monthly average";
  return `${Math.abs(change).toFixed(0)}% ${change > 0 ? "above" : "below"} the monthly average`;
}

function MonthDetail({
  month,
  year,
  monthIndex,
  averageCents,
}: {
  month: InsightsMonth;
  year: number;
  monthIndex: number;
  averageCents: number;
}) {
  return (
    <HStack
      role="status"
      justify="space-between"
      align="center"
      wrap="wrap"
      gap={3}
      mt={3}
      p={3}
      borderRadius="lg"
      bg="bg.muted"
    >
      <Stack gap={0.5}>
        <Text fontSize="sm">
          <b>{formatReferenceMonth(month.month)}</b> · {formatCents(month.totalCents)}
        </Text>
        <Text fontSize="sm" color="fg.muted">
          Bills {formatCents(month.billsCents)} · Credit card{" "}
          {formatCents(month.cardCents)}
        </Text>
        <Text fontSize="sm" color="fg.muted">
          {describeAverage(month, averageCents)}
        </Text>
      </Stack>
      <MonthLinks
        year={year}
        monthIndex={monthIndex}
        bills={month.billCount > 0}
        card={month.statementCount > 0}
      />
    </HStack>
  );
}

export default function MonthlySpending({ insights }: { insights: YearInsights }) {
  const [selected, setSelected] = React.useState<number>();
  const data = React.useMemo(
    () =>
      insights.months.map((month) => ({
        bills: month.billsCents / 100,
        card: Math.max(month.cardCents, 0) / 100,
      })),
    [insights],
  );
  const month = selected === undefined ? undefined : insights.months[selected];

  return (
    <InsightsPanel
      title={`Monthly spending · ${insights.year}`}
      subtitle="Card spending is grouped by statement month and is net of refunds."
    >
      <Box display="flex" flexDirection="column" flex="1">
        <MonthlyStackedBarChart
          fill
          data={data}
          series={SERIES}
          selectedMonthIndex={selected}
          onSelectMonth={(index) => setSelected(index === selected ? undefined : index)}
        />
      </Box>
      {month && selected !== undefined ? (
        <MonthDetail
          month={month}
          year={insights.year}
          monthIndex={selected}
          averageCents={insights.monthlyAverageCents}
        />
      ) : (
        <Text fontSize="xs" color="fg.subtle" textAlign="center" mt={1}>
          Click a bar to see that month.
        </Text>
      )}
    </InsightsPanel>
  );
}
