import { HStack, SimpleGrid, Stat, Text } from "@chakra-ui/react";
import {
  IconChartLine,
  IconCreditCard,
  IconReceipt,
  IconWallet,
} from "@tabler/icons-react";
import StatCard from "@/shared/components/StatCard";
import StatCardsSkeleton from "@/shared/components/skeletons/StatCardsSkeleton";
import {
  formatCents,
  formatReferenceMonth,
} from "@/features/CreditCard/utils/creditCard";
import type { YearInsights } from "../../../../convex/lib/yearInsights";
import type { YearComparison } from "../utils/insights";
import { ChangeBadge } from "./InsightsPanel";

const share = (part: number, total: number) =>
  total > 0 ? `${Math.round((part / total) * 100)}% of total` : "No spending";

const CARDS = {
  total: { label: "Total spent", icon: IconWallet, tone: "brand" },
  average: { label: "Monthly average", icon: IconChartLine, tone: "blue" },
  bills: { label: "Bills", icon: IconReceipt, tone: "green" },
  card: { label: "Credit card", icon: IconCreditCard, tone: "purple" },
} as const;

export function InsightsSummaryCardsSkeleton() {
  return (
    <StatCardsSkeleton
      cards={[
        { ...CARDS.total, details: 2 },
        { ...CARDS.average, details: 2, wraps: true },
        { ...CARDS.bills, wraps: true },
        { ...CARDS.card, wraps: true },
      ]}
    />
  );
}

export default function InsightsSummaryCards({
  insights,
  comparison,
}: {
  insights: YearInsights;
  /** Same months of the previous year, when there are any to compare. */
  comparison?: YearComparison | null;
}) {
  const monthTotal = (month: string | null) =>
    insights.months.find((m) => m.month === month)?.totalCents ?? 0;

  return (
    <SimpleGrid columns={{ base: 2, xl: 4 }} gap={{ base: 3, md: 4 }}>
      <StatCard {...CARDS.total}>
        <Stat.ValueText>{formatCents(insights.totalCents)}</Stat.ValueText>
        <Stat.HelpText>
          {insights.activeMonths} {insights.activeMonths === 1 ? "month" : "months"} with data
        </Stat.HelpText>
        {comparison && (
          <HStack gap={1.5} wrap="wrap">
            <ChangeBadge
              current={comparison.currentCents}
              previous={comparison.previousCents}
            />
            <Text fontSize="xs" color="fg.muted">
              vs the same{" "}
              {comparison.months === 1 ? "month" : `${comparison.months} months`} of{" "}
              {insights.year - 1}
            </Text>
          </HStack>
        )}
      </StatCard>
      <StatCard {...CARDS.average}>
        <Stat.ValueText>{formatCents(insights.monthlyAverageCents)}</Stat.ValueText>
        {insights.peakMonth && (
          <Stat.HelpText>
            Peak {formatReferenceMonth(insights.peakMonth)}:{" "}
            {formatCents(monthTotal(insights.peakMonth))}
          </Stat.HelpText>
        )}
        {insights.lowestMonth && insights.activeMonths > 1 && (
          <Stat.HelpText>
            Lowest {formatReferenceMonth(insights.lowestMonth)}:{" "}
            {formatCents(monthTotal(insights.lowestMonth))}
          </Stat.HelpText>
        )}
      </StatCard>
      <StatCard {...CARDS.bills}>
        <Stat.ValueText>{formatCents(insights.billsCents)}</Stat.ValueText>
        <Stat.HelpText>
          {share(insights.billsCents, insights.totalCents)} · {insights.billCount} bills
        </Stat.HelpText>
      </StatCard>
      <StatCard {...CARDS.card}>
        <Stat.ValueText>{formatCents(insights.cardCents)}</Stat.ValueText>
        <Stat.HelpText>
          {share(insights.cardCents, insights.totalCents)} · {insights.statementCount}{" "}
          statements
        </Stat.HelpText>
      </StatCard>
    </SimpleGrid>
  );
}
