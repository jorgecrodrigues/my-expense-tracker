import React from "react";
import { Box, HStack, Stack, Text } from "@chakra-ui/react";
import Panel, { PanelTitle } from "@/shared/components/Panel";
import { BarChartSkeleton } from "@/shared/components/skeletons/ChartSkeletons";
import LoadingRegion from "@/shared/components/skeletons/LoadingRegion";
import TextSkeleton from "@/shared/components/skeletons/TextSkeleton";
import { formatBRL } from "@/shared/utils/currency";
import { generateColorByString } from "@/shared/utils/color";
import {
  getMonthlyAmountsByKey,
  groupBy,
  groupByMonth,
  type Expense,
} from "@/features/Dashboard/utils/dashboardMetrics";
import MonthlyStackedBarChart, {
  type StackedSeries,
} from "./MonthlyStackedBarChart";
import OptionToggle from "@/shared/components/OptionToggle";
import { projectYearSpending } from "@/features/Dashboard/utils/yearProjection";
import MonthlyProjectionValues from "./MonthlyProjectionValues";

type TrendView = "status" | "category";

const VIEW_OPTIONS = [
  { value: "status", label: "By status" },
  { value: "category", label: "By category" },
] satisfies { value: TrendView; label: string }[];

const STATUS_SERIES: StackedSeries[] = [
  { id: "paid", label: "Paid", color: "green.solid" },
  { id: "pending", label: "Pending", color: "blue.solid" },
  { id: "overdue", label: "Overdue", color: "red.solid" },
];

interface MonthlyTrendChartProps {
  /** Expenses of `year` (undefined while loading). */
  expenses?: Expense[];
  /** Expenses of `year - 1`, used for the year-end projection. */
  previousYearExpenses?: Expense[];
  year: number;
  selectedMonthIndex: number;
  onSelectMonth: (monthIndex: number) => void;
  now: Date;
}

export default function MonthlyTrendChart({
  expenses,
  previousYearExpenses,
  year,
  selectedMonthIndex,
  onSelectMonth,
  now,
}: MonthlyTrendChartProps) {
  const [view, setView] = React.useState<TrendView>("status");
  const [showProjectionValues, setShowProjectionValues] = React.useState(false);

  const months = React.useMemo(
    () => (expenses ? groupByMonth(expenses, year, now) : []),
    [expenses, year, now],
  );

  const chartData = React.useMemo(() => {
    if (!expenses) return undefined;

    if (view === "status") {
      return {
        series: STATUS_SERIES,
        data: months.map(({ paid, pending, overdue }) => ({
          paid,
          pending,
          overdue,
        })),
      };
    }

    const categories = groupBy(expenses, (expense) => expense.category, now);
    const keyByCategory = new Map(
      categories.map((category, index) => [category.key, `k${index}`]),
    );
    return {
      series: categories.map((category, index) => ({
        id: `k${index}`,
        label: category.key,
        color: generateColorByString(category.key),
      })),
      data: getMonthlyAmountsByKey(
        expenses,
        year,
        (expense) => keyByCategory.get(expense.category) ?? "",
      ),
    };
  }, [expenses, months, now, view, year]);

  const yearTotal = months.reduce((sum, month) => sum + month.total, 0);
  const activeMonths = months.filter((month) => month.total > 0).length;
  const projection = React.useMemo(
    () =>
      expenses && previousYearExpenses
        ? projectYearSpending(expenses, previousYearExpenses, year, now)
        : null,
    [expenses, previousYearExpenses, year, now],
  );

  return (
    <Panel h="full" display="flex" flexDirection="column">
      <HStack
        justify="space-between"
        align="flex-start"
        wrap="wrap"
        gap={3}
        mb={4}
      >
        <Stack gap={0.5} minW={0}>
          <PanelTitle>Monthly overview · {year}</PanelTitle>
          {expenses === undefined ? (
            <TextSkeleton fontSize="sm" width="34rem" wraps />
          ) : (
            <Text fontSize="sm" color="fg.muted">
              Year total {formatBRL(yearTotal)} · Monthly average{" "}
              {formatBRL(activeMonths ? yearTotal / activeMonths : 0)}
              {projection
                ? ` · Previous year projection ${formatBRL(projection.estimatedYearTotal)}`
                : ""}
            </Text>
          )}
        </Stack>
        <OptionToggle
          label="Chart view"
          value={view}
          options={VIEW_OPTIONS}
          onChange={setView}
        />
      </HStack>

      {chartData === undefined ? (
        <LoadingRegion label="Loading monthly overview" flex="1" gap={1}>
          <BarChartSkeleton fill legendItems={STATUS_SERIES.length} />
          <TextSkeleton fontSize="xs" width="12rem" mx="auto" />
        </LoadingRegion>
      ) : yearTotal === 0 && !projection ? (
        <Box py={16} textAlign="center" color="fg.muted">
          No expenses recorded in {year}.
        </Box>
      ) : (
        <>
          <MonthlyStackedBarChart
            fill
            data={chartData.data}
            series={chartData.series}
            selectedMonthIndex={selectedMonthIndex}
            onSelectMonth={onSelectMonth}
            projection={projection?.monthly}
            showProjectionValues={showProjectionValues}
          />
          {projection && (
            <MonthlyProjectionValues
              checked={showProjectionValues}
              onCheckedChange={setShowProjectionValues}
            />
          )}
          <Text fontSize="xs" color="fg.subtle" textAlign="center" mt={1}>
            Click a bar to open that month.
          </Text>
        </>
      )}
    </Panel>
  );
}
