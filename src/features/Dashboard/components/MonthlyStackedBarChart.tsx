import React from "react";
import { Chart, useChart } from "@chakra-ui/charts";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  LabelList,
  Legend,
  Line,
  ReferenceArea,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatBRL } from "@/shared/utils/currency";
import { getMonthLabel } from "@/features/Dashboard/utils/dashboardMetrics";

export interface StackedSeries {
  /** Data key; must be a plain identifier (no dots) to be safe for recharts. */
  id: string;
  label: string;
  color: string;
}

interface MonthlyStackedBarChartProps {
  /** 12 entries (January to December) mapping series ids to amounts. */
  data: Record<string, number>[];
  series: StackedSeries[];
  selectedMonthIndex?: number;
  onSelectMonth?: (monthIndex: number) => void;
  showLegend?: boolean;
  height?: number;
  /** Grows past `height` to fill a flex column parent. */
  fill?: boolean;
  /** Optional 12 projected monthly totals drawn as a dashed line. */
  projection?: number[];
  /** Draws the projected amount above each month on the projection line. */
  showProjectionValues?: boolean;
}

const PROJECTION_KEY = "projection";

type ChartRow = { month: string } & Record<string, number | string>;

export default function MonthlyStackedBarChart({
  data,
  series,
  selectedMonthIndex,
  onSelectMonth,
  showLegend = true,
  height = 300,
  fill = false,
  projection,
  showProjectionValues = false,
}: MonthlyStackedBarChartProps) {
  const rows: ChartRow[] = React.useMemo(
    () =>
      data.map((values, monthIndex) => ({
        ...values,
        month: getMonthLabel(monthIndex, "short"),
        ...(projection ? { [PROJECTION_KEY]: projection[monthIndex] ?? 0 } : {}),
      })),
    [data, projection],
  );

  const average = React.useMemo(() => {
    const totals = data
      .map((values) =>
        series.reduce((sum, item) => sum + (values[item.id] ?? 0), 0),
      )
      .filter((total) => total > 0);
    return totals.length
      ? totals.reduce((sum, total) => sum + total, 0) / totals.length
      : 0;
  }, [data, series]);

  const chart = useChart<ChartRow>({
    data: rows,
    series: [
      ...series.map((item) => ({
        name: item.id,
        label: item.label,
        color: item.color,
        stackId: "total",
      })),
      ...(projection
        ? [
            {
              name: PROJECTION_KEY,
              label: "Previous year projection",
              color: "fg.subtle",
            },
          ]
        : []),
    ],
  });

  const selectedLabel =
    selectedMonthIndex !== undefined
      ? getMonthLabel(selectedMonthIndex, "short")
      : undefined;

  return (
    <Chart.Root
      {...(fill ? { flex: `1 1 ${height}px`, minH: height } : { h: height })}
      w="full"
      chart={chart}
    >
      <ComposedChart
        data={chart.data}
        barCategoryGap="18%"
        margin={{ top: showProjectionValues ? 18 : 8 }}
        responsive
      >
        <CartesianGrid
          stroke={chart.color("border.muted")}
          strokeDasharray="3 3"
          vertical={false}
        />

        {selectedLabel && (
          <ReferenceArea
            x1={selectedLabel}
            x2={selectedLabel}
            fill={chart.color("bg.emphasized")}
            fillOpacity={0.7}
          />
        )}

        <XAxis
          dataKey={chart.key("month")}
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
          content={
            <Chart.Tooltip
              showTotal={!projection}
              formatter={(value) => formatBRL(Number(value ?? 0))}
            />
          }
        />

        {average > 0 && (
          <ReferenceLine
            y={average}
            stroke={chart.color("fg.muted")}
            strokeWidth={1}
            label={{
              value: `Avg ${formatBRL(average, true)}`,
              position: "insideBottomRight",
              fill: chart.color("fg.muted"),
              fontSize: 11,
              // Outline that keeps the text readable over the bars.
              stroke: chart.color("bg.panel"),
              strokeWidth: 4,
              paintOrder: "stroke",
            }}
          />
        )}

        {chart.series
          .filter((item) => item.name !== PROJECTION_KEY)
          .map((item) => (
            <Bar
              key={String(item.name)}
              name={String(item.name)}
              dataKey={chart.key(item.name)}
              stackId={item.stackId}
              fill={chart.color(item.color)}
              fillOpacity={chart.getSeriesOpacity(String(item.name), 0.25)}
              maxBarSize={48}
              isAnimationActive={false}
              cursor={onSelectMonth ? "pointer" : undefined}
              onClick={(_, index) => onSelectMonth?.(index)}
            />
          ))}

        {projection && (
          <Line
            type="linear"
            name={PROJECTION_KEY}
            dataKey={chart.key(PROJECTION_KEY)}
            stroke={chart.color("fg.subtle")}
            strokeWidth={1}
            strokeOpacity={0.7}
            strokeDasharray="4 4"
            legendType="line"
            dot={
              showProjectionValues
                ? { r: 2.5, fill: chart.color("fg.subtle"), strokeWidth: 0 }
                : false
            }
            isAnimationActive={false}
          >
            {showProjectionValues && (
              <LabelList
                dataKey={chart.key(PROJECTION_KEY)}
                position="top"
                offset={8}
                formatter={(value) => formatBRL(Number(value ?? 0), true)}
                fill={chart.color("fg.muted")}
                fontSize={10}
                stroke={chart.color("bg.panel")}
                strokeWidth={3}
                paintOrder="stroke"
              />
            )}
          </Line>
        )}

        {showLegend && (
          <Legend content={<Chart.Legend interaction="hover" />} />
        )}
      </ComposedChart>
    </Chart.Root>
  );
}
