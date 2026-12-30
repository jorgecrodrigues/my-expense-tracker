import React from "react";
import { Badge, Box, Button, HStack, SimpleGrid, Stack, Table, Text } from "@chakra-ui/react";
import { getMonthLabel } from "@/features/Dashboard/utils/dashboardMetrics";
import {
  formatCents,
  formatReferenceMonth,
  issuerLabel,
} from "@/features/CreditCard/utils/creditCard";
import type { YearInsights } from "../../../../convex/lib/yearInsights";
import { describeDifference } from "../utils/cardDifferenceText";
import {
  getCardDifference,
  summarizeCardDifferences,
  type CardDifference,
} from "../utils/insights";
import CardDifferenceChart from "./CardDifferenceChart";
import InsightsPanel from "./InsightsPanel";
import MonthLinks from "./MonthLinks";

const signed = (cents: number) =>
  `${cents > 0 ? "+" : "-"}${formatCents(Math.abs(cents))}`;

function DifferenceCell({ month }: { month: CardDifference }) {
  switch (month.status) {
    case "noBill":
      return <Badge>No bill</Badge>;
    case "noStatement":
      return <Badge>No statement</Badge>;
    case "match":
      return <Badge colorPalette="green">Match</Badge>;
    default:
      return (
        <Text
          as="span"
          fontWeight="semibold"
          color={month.differenceCents > 0 ? "orange.fg" : "blue.fg"}
        >
          {signed(month.differenceCents)}
        </Text>
      );
  }
}

function MonthBreakdown({
  month,
  year,
  monthIndex,
}: {
  month: CardDifference;
  year: number;
  monthIndex: number;
}) {
  const statements = month.statements.map(
    (s) => `${issuerLabel(s.issuer)} ${formatCents(s.amountCents)}`,
  );
  const bills = month.bills.map((b) => `${b.name} ${formatCents(b.amountCents)}`);
  return (
    <HStack
      role="status"
      justify="space-between"
      wrap="wrap"
      gap={3}
      mt={3}
      p={3}
      borderRadius="lg"
      bg="bg.muted"
    >
      <Stack gap={0.5} minW={0} fontSize="sm">
        <Text>
          <b>{formatReferenceMonth(month.month)}</b> · {describeDifference(month)}
        </Text>
        <Text color="fg.muted">Statements: {statements.join(", ") || "none"}</Text>
        <Text color="fg.muted">Bills: {bills.join(", ") || "none"}</Text>
      </Stack>
      <MonthLinks
        year={year}
        monthIndex={monthIndex}
        bills={bills.length > 0}
        card={statements.length > 0}
      />
    </HStack>
  );
}

/** Shows where the card statements and the bills that pay them disagree. */
export default function CardComparison({ insights }: { insights: YearInsights }) {
  const [selected, setSelected] = React.useState<number>();
  const months = React.useMemo(
    // Missing while the backend is older than this page.
    () => (insights.cardComparison ?? []).map(getCardDifference),
    [insights],
  );
  if (!months.some((m) => m.statements.length > 0)) return null;

  const summary = summarizeCardDifferences(months);
  const toggle = (index: number) =>
    setSelected(index === selected ? undefined : index);
  const month = selected === undefined ? undefined : months[selected];

  return (
    <InsightsPanel
      title="Statements vs bills"
      subtitle={
        summary.compared === 0
          ? "No month has both a statement and a bill that pays it."
          : `${summary.matching} of ${summary.compared} ${summary.compared === 1 ? "month matches" : "months match"}. Each statement counts in the month it is due.`
      }
    >
      <SimpleGrid columns={{ base: 1, lg: 2 }} gap={6}>
        <Box display="flex" flexDirection="column" minW={0}>
          <CardDifferenceChart
            months={months}
            selectedMonthIndex={selected}
            onSelectMonth={toggle}
          />
          {month && selected !== undefined ? (
            <MonthBreakdown month={month} year={insights.year} monthIndex={selected} />
          ) : (
            <Text fontSize="xs" color="fg.subtle" textAlign="center" mt={1}>
              Select a month to see what was compared.
            </Text>
          )}
        </Box>
        <Table.ScrollArea>
          <Table.Root
            size="sm"
            fontSize={{ base: "xs", md: "sm" }}
            // Keeps the difference in view on phones.
            css={{ "& th, & td": { px: { base: 1, md: 2 } } }}
            aria-label="Statements and bills by month"
          >
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>Month</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">Statements</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">Bills</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">Difference</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {months.map((item, index) =>
                item.status === "empty" ? null : (
                  <Table.Row key={item.month}>
                    <Table.Cell py={1}>
                      <Button
                        size="xs"
                        variant={index === selected ? "subtle" : "ghost"}
                        ms={{ base: -1.5, md: -2.5 }}
                        px={{ base: 1.5, md: 2.5 }}
                        aria-pressed={index === selected}
                        onClick={() => toggle(index)}
                      >
                        {getMonthLabel(index, "short")}
                      </Button>
                    </Table.Cell>
                    <Table.Cell py={1} textAlign="end">
                      {item.statements.length > 0 ? formatCents(item.statementsCents) : "-"}
                    </Table.Cell>
                    <Table.Cell py={1} textAlign="end">
                      {item.bills.length > 0 ? formatCents(item.billsCents) : "-"}
                    </Table.Cell>
                    <Table.Cell py={1} textAlign="end">
                      <DifferenceCell month={item} />
                    </Table.Cell>
                  </Table.Row>
                ),
              )}
            </Table.Body>
            {summary.compared > 0 && (
              <Table.Footer>
                <Table.Row fontWeight="semibold">
                  <Table.Cell>Total</Table.Cell>
                  <Table.Cell textAlign="end">{formatCents(summary.statementsCents)}</Table.Cell>
                  <Table.Cell textAlign="end">{formatCents(summary.billsCents)}</Table.Cell>
                  <Table.Cell textAlign="end">
                    {summary.differenceCents === 0
                      ? formatCents(0)
                      : signed(summary.differenceCents)}
                  </Table.Cell>
                </Table.Row>
              </Table.Footer>
            )}
          </Table.Root>
          {months.some((m) => m.status === "noBill" || m.status === "noStatement") && (
            <Text fontSize="xs" color="fg.subtle" mt={2}>
              The total leaves out months without a statement or a bill.
            </Text>
          )}
        </Table.ScrollArea>
      </SimpleGrid>
    </InsightsPanel>
  );
}
