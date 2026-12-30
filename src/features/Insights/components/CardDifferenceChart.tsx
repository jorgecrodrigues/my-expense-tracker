import React from "react";
import { Box, Text } from "@chakra-ui/react";
import { Chart, useChart } from "@chakra-ui/charts";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceArea,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatBRL } from "@/shared/utils/currency";
import { getMonthLabel } from "@/features/Dashboard/utils/dashboardMetrics";
import { formatCents } from "@/features/CreditCard/utils/creditCard";
import type { CardDifference } from "../utils/insights";
import { describeDifference } from "../utils/cardDifferenceText";

interface ChartRow {
  label: string;
  statementsHigher: number;
  billsHigher: number;
  source: CardDifference;
}

function DifferenceTooltip({ row }: { row: ChartRow | undefined }) {
  if (!row || row.source.status === "empty") return null;
  return (
    <Box bg="bg.panel" shadow="lg" borderRadius="md" px={3} py={2} fontSize="xs">
      <Text fontWeight="medium">{row.label}</Text>
      <Text color="fg.muted">Statements {formatCents(row.source.statementsCents)}</Text>
      <Text color="fg.muted">Bills {formatCents(row.source.billsCents)}</Text>
      <Text>{describeDifference(row.source)}</Text>
    </Box>
  );
}

/** Bars above zero when statements are higher, below it when bills are. */
export default function CardDifferenceChart({
  months,
  selectedMonthIndex,
  onSelectMonth,
}: {
  months: CardDifference[];
  selectedMonthIndex?: number;
  onSelectMonth: (monthIndex: number) => void;
}) {
  const data: ChartRow[] = React.useMemo(
    () =>
      months.map((source, index) => ({
        label: getMonthLabel(index, "short"),
        statementsHigher: Math.max(source.differenceCents, 0) / 100,
        billsHigher: Math.min(source.differenceCents, 0) / 100,
        source,
      })),
    [months],
  );
  const chart = useChart<ChartRow>({
    data,
    series: [
      { name: "statementsHigher", label: "Statements higher", color: "orange.solid" },
      { name: "billsHigher", label: "Bills higher", color: "blue.solid" },
    ],
  });
  const selected =
    selectedMonthIndex === undefined
      ? undefined
      : getMonthLabel(selectedMonthIndex, "short");

  return (
    <Chart.Root chart={chart} w="full" flex="1 1 260px" minH={260}>
      <BarChart data={chart.data} barCategoryGap="18%" responsive>
        <CartesianGrid
          stroke={chart.color("border.muted")}
          strokeDasharray="3 3"
          vertical={false}
        />
        {selected && (
          <ReferenceArea
            x1={selected}
            x2={selected}
            fill={chart.color("bg.emphasized")}
            fillOpacity={0.7}
          />
        )}
        <XAxis
          dataKey={chart.key("label")}
          tickLine={false}
          axisLine={false}
          stroke={chart.color("fg.muted")}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={80}
          tickFormatter={(value: number) => formatBRL(value, true)}
          stroke={chart.color("fg.muted")}
        />
        <Tooltip
          cursor={{ fill: chart.color("bg.muted") }}
          animationDuration={100}
          content={({ active, payload }) => (
            <DifferenceTooltip
              row={active ? (payload?.[0]?.payload as ChartRow | undefined) : undefined}
            />
          )}
        />
        <Legend content={<Chart.Legend />} />
        <ReferenceLine y={0} stroke={chart.color("border.emphasized")} />
        {chart.series.map((item) => (
          <Bar
            key={String(item.name)}
            name={String(item.name)}
            dataKey={chart.key(item.name)}
            stackId="difference"
            fill={chart.color(item.color)}
            maxBarSize={48}
            isAnimationActive={false}
            cursor="pointer"
            onClick={(_, index) => onSelectMonth(index)}
          />
        ))}
      </BarChart>
    </Chart.Root>
  );
}
