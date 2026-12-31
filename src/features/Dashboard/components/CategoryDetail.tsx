import React from "react";
import {
  Box,
  Button,
  Checkmark,
  CloseButton,
  HStack,
  Input,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Wrap,
} from "@chakra-ui/react";
import Panel, { PanelTitle } from "@/shared/components/Panel";
import { BarChartSkeleton } from "@/shared/components/skeletons/ChartSkeletons";
import LoadingRegion from "@/shared/components/skeletons/LoadingRegion";
import TextSkeleton from "@/shared/components/skeletons/TextSkeleton";
import { formatBRL } from "@/shared/utils/currency";
import { generateColorByString } from "@/shared/utils/color";
import {
  getMonthlyAmountsByKey,
  groupBy,
  summarizeExpenses,
  type Expense,
  type GroupTotals,
} from "@/features/Dashboard/utils/dashboardMetrics";
import { projectYearSpending } from "@/features/Dashboard/utils/yearProjection";
import MonthlyStackedBarChart from "./MonthlyStackedBarChart";
import MonthlyProjectionValues from "./MonthlyProjectionValues";

const SEARCH_THRESHOLD = 8;

interface CategoryDetailProps {
  category: string;
  year: number;
  /** Expenses of `category` in `year` (undefined while loading). */
  expenses?: Expense[];
  /** Expenses of `category` in `year - 1`, used for the year-end projection. */
  previousYearExpenses?: Expense[];
  selectedMonthIndex: number;
  onSelectMonth: (monthIndex: number) => void;
  onClose: () => void;
  now: Date;
}

function BillCard({ bill, hidden }: { bill: GroupTotals; hidden: boolean }) {
  const open = bill.pending + bill.overdue;
  const paidPercent =
    bill.total > 0 ? Math.round((bill.paid / bill.total) * 100) : 0;

  return (
    <Box
      borderWidth="1px"
      borderColor="border.subtle"
      borderLeftWidth="3px"
      borderLeftColor={generateColorByString(bill.key)}
      borderRadius="md"
      px={2.5}
      py={2}
      bg="bg.panel"
      opacity={hidden ? 0.5 : 1}
    >
      <HStack justify="space-between" gap={2}>
        <Text fontSize="sm" fontWeight="medium" truncate title={bill.key}>
          {bill.key}
        </Text>
        <Text fontSize="sm" fontWeight="semibold" flexShrink={0}>
          {formatBRL(bill.total)}
        </Text>
      </HStack>

      <HStack justify="space-between" gap={2} fontSize="xs" color="fg.muted">
        <Text>
          {bill.count} {bill.count === 1 ? "bill" : "bills"}
          {bill.overdueCount > 0 && (
            <>
              {" · "}
              <Text as="span" color="fg.error">
                {bill.overdueCount} overdue
              </Text>
            </>
          )}
        </Text>
        <Text flexShrink={0}>{paidPercent}%</Text>
      </HStack>

      <Progress.Root
        value={paidPercent}
        size="xs"
        my={1.5}
        aria-label={`${paidPercent}% paid`}
      >
        <Progress.Track borderRadius="full">
          <Progress.Range borderRadius="full" />
        </Progress.Track>
      </Progress.Root>

      <HStack justify="space-between" gap={2} fontSize="xs">
        <Text color="fg.success" truncate>
          Paid {formatBRL(bill.paid)}
        </Text>
        <Text color="fg.warning" flexShrink={0}>
          Left {formatBRL(open)}
        </Text>
      </HStack>
    </Box>
  );
}

function CategoryDetailSkeleton() {
  return (
    <LoadingRegion label="Loading category detail" gap={5}>
      <Stack gap={2}>
        <HStack gap={6} wrap="wrap">
          {["8rem", "7.5rem", "9rem"].map((width) => (
            <TextSkeleton key={width} fontSize="sm" width={width} />
          ))}
        </HStack>
        <HStack gap={2}>
          <Skeleton flex="1" h="2" borderRadius="full" />
          <TextSkeleton fontSize="xs" width="3.5rem" />
        </HStack>
      </Stack>
      <Stack gap={2}>
        <TextSkeleton fontSize="sm" width="14rem" my={1} />
        <Wrap gap={2}>
          {["8rem", "10rem", "7rem", "9rem"].map((width) => (
            <Skeleton key={width} h={8} w={width} borderRadius="full" />
          ))}
        </Wrap>
      </Stack>
      <BarChartSkeleton height={280} />
      <SimpleGrid minChildWidth="200px" gap={2}>
        {Array.from({ length: 4 }, (_, index) => (
          <Box
            key={index}
            borderWidth="1px"
            borderColor="border.subtle"
            borderLeftWidth="3px"
            borderRadius="md"
            px={2.5}
            py={2}
          >
            <HStack justify="space-between" gap={2}>
              <TextSkeleton fontSize="sm" width="45%" />
              <TextSkeleton fontSize="sm" width="30%" />
            </HStack>
            <TextSkeleton fontSize="xs" width="25%" />
            <Skeleton h="1.5" my={1.5} borderRadius="full" />
            <HStack justify="space-between" gap={2}>
              <TextSkeleton fontSize="xs" width="35%" />
              <TextSkeleton fontSize="xs" width="35%" />
            </HStack>
          </Box>
        ))}
      </SimpleGrid>
    </LoadingRegion>
  );
}

export default function CategoryDetail({
  category,
  year,
  expenses,
  previousYearExpenses,
  selectedMonthIndex,
  onSelectMonth,
  onClose,
  now,
}: CategoryDetailProps) {
  const [hiddenNames, setHiddenNames] = React.useState<Set<string>>(new Set());
  const [search, setSearch] = React.useState("");
  const [showProjectionValues, setShowProjectionValues] = React.useState(false);

  const bills = React.useMemo(
    () => (expenses ? groupBy(expenses, (expense) => expense.name, now) : []),
    [expenses, now],
  );

  // Follows the selection, so the totals always match the chart.
  const totals = React.useMemo(
    () =>
      summarizeExpenses(
        (expenses ?? []).filter((expense) => !hiddenNames.has(expense.name)),
        now,
      ),
    [expenses, hiddenNames, now],
  );

  const chartData = React.useMemo(() => {
    const visible = bills.filter((bill) => !hiddenNames.has(bill.key));
    const keyByName = new Map(
      visible.map((bill, index) => [bill.key, `k${index}`]),
    );
    const visibleExpenses = (expenses ?? []).filter((expense) =>
      keyByName.has(expense.name),
    );
    const visiblePrevious =
      hiddenNames.size === 0
        ? (previousYearExpenses ?? [])
        : (previousYearExpenses ?? []).filter((expense) =>
            keyByName.has(expense.name),
          );
    return {
      series: visible.map((bill, index) => ({
        id: `k${index}`,
        label: bill.key,
        color: generateColorByString(bill.key),
      })),
      data: getMonthlyAmountsByKey(
        visibleExpenses,
        year,
        (expense) => keyByName.get(expense.name) ?? "",
      ),
      projection: projectYearSpending(
        visibleExpenses,
        visiblePrevious,
        year,
        now,
      ),
    };
  }, [bills, expenses, hiddenNames, now, previousYearExpenses, year]);

  const filteredBills = React.useMemo(() => {
    const term = search.trim().toLowerCase();
    return term
      ? bills.filter((bill) => bill.key.toLowerCase().includes(term))
      : bills;
  }, [bills, search]);

  // With every bill shown, a click isolates the bill; clicking the only bill
  // shown restores all; otherwise it toggles the bill to build a selection.
  const selectBill = (name: string) =>
    setHiddenNames((prev) => {
      if (prev.size === 0) {
        return new Set(
          bills.map((bill) => bill.key).filter((key) => key !== name),
        );
      }
      if (bills.length - prev.size === 1 && !prev.has(name)) {
        return new Set();
      }
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  const showAll = () => setHiddenNames(new Set());
  const hideAll = () => setHiddenNames(new Set(bills.map((bill) => bill.key)));

  const open = totals.pending + totals.overdue;
  const paidPercent =
    totals.total > 0 ? Math.round((totals.paid / totals.total) * 100) : 0;

  return (
    <Panel>
      <HStack justify="space-between" align="flex-start" gap={3} mb={4}>
        <Stack gap={0.5}>
          <PanelTitle>{category} · {year}</PanelTitle>
          <Text fontSize="sm" color="fg.muted">
            Breakdown of the year by bill
            {expenses && chartData.projection
              ? ` · Previous year projection ${formatBRL(chartData.projection.estimatedYearTotal)}`
              : ""}
          </Text>
        </Stack>
        <CloseButton
          size="sm"
          aria-label="Close category detail"
          onClick={onClose}
        />
      </HStack>

      {expenses === undefined ? (
        <CategoryDetailSkeleton />
      ) : (
        <Stack gap={5}>
          <Stack gap={2}>
            <HStack gap={6} wrap="wrap">
              <Text fontSize="sm">
                Total <b>{formatBRL(totals.total)}</b>
              </Text>
              <Text fontSize="sm" color="fg.success">
                Paid <b>{formatBRL(totals.paid)}</b>
              </Text>
              <Text fontSize="sm" color="fg.warning">
                Left to pay <b>{formatBRL(open)}</b>
              </Text>
              {totals.overdue > 0 && (
                <Text fontSize="sm" color="fg.error">
                  Overdue <b>{formatBRL(totals.overdue)}</b>
                </Text>
              )}
            </HStack>
            <Progress.Root
              value={paidPercent}
              size="sm"
              aria-label="Paid percentage"
            >
              <HStack gap={2}>
                <Progress.Track flex={1} borderRadius="full">
                  <Progress.Range borderRadius="full" />
                </Progress.Track>
                <Progress.ValueText fontSize="xs">
                  {paidPercent}% paid
                </Progress.ValueText>
              </HStack>
            </Progress.Root>
          </Stack>

          {bills.length > 0 && (
            <Stack gap={2}>
              <HStack justify="space-between" wrap="wrap" gap={2}>
                <Text fontSize="sm" fontWeight="semibold">
                  Bills shown in the chart ({bills.length - hiddenNames.size}/
                  {bills.length})
                </Text>
                <HStack gap={2}>
                  {bills.length > SEARCH_THRESHOLD && (
                    <Input
                      size="xs"
                      w="12rem"
                      placeholder="Filter bills..."
                      aria-label="Filter bills"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  )}
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={showAll}
                    disabled={hiddenNames.size === 0}
                  >
                    Select all
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={hideAll}
                    disabled={hiddenNames.size === bills.length}
                  >
                    Clear
                  </Button>
                </HStack>
              </HStack>
              <Wrap gap={2}>
                {filteredBills.map((bill) => {
                  const color = generateColorByString(bill.key);
                  const visible = !hiddenNames.has(bill.key);
                  return (
                    <Button
                      key={bill.key}
                      size="xs"
                      variant="outline"
                      aria-pressed={visible}
                      onClick={() => selectBill(bill.key)}
                      borderColor={visible ? color : "border.subtle"}
                      borderRadius="full"
                      px={2.5}
                      fontWeight="normal"
                      opacity={visible ? 1 : 0.6}
                    >
                      <Checkmark
                        size="sm"
                        checked={visible}
                        borderColor={color}
                        bg={visible ? color : undefined}
                        color={visible ? "white" : undefined}
                      />
                      <Text as="span" maxW="14rem" truncate title={bill.key}>
                        {bill.key}
                      </Text>
                      <Text as="span" color="fg.muted">
                        {formatBRL(bill.total, true)}
                      </Text>
                    </Button>
                  );
                })}
              </Wrap>
            </Stack>
          )}

          {bills.length === 0 ? (
            <Box py={12} textAlign="center" color="fg.muted">
              No expenses in {category} for {year}.
            </Box>
          ) : chartData.series.length === 0 ? (
            <Box py={12} textAlign="center" color="fg.muted">
              Select at least one bill to see the chart.
            </Box>
          ) : (
            <>
              <MonthlyStackedBarChart
                data={chartData.data}
                series={chartData.series}
                selectedMonthIndex={selectedMonthIndex}
                onSelectMonth={onSelectMonth}
                showLegend={Boolean(chartData.projection)}
                height={280}
                projection={chartData.projection?.monthly}
                showProjectionValues={showProjectionValues}
              />
              {chartData.projection && (
                <MonthlyProjectionValues
                  checked={showProjectionValues}
                  onCheckedChange={setShowProjectionValues}
                />
              )}
            </>
          )}

          {bills.length > 0 && (
            <SimpleGrid minChildWidth="200px" gap={2}>
              {bills.map((bill) => (
                <BillCard
                  key={bill.key}
                  bill={bill}
                  hidden={hiddenNames.has(bill.key)}
                />
              ))}
            </SimpleGrid>
          )}
        </Stack>
      )}
    </Panel>
  );
}
