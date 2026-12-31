import { SimpleGrid, Stat } from "@chakra-ui/react";
import {
  IconCalendarDue,
  IconPercentage,
  IconWallet,
  IconWorld,
} from "@tabler/icons-react";
import StatCard from "@/shared/components/StatCard";
import StatCardsSkeleton from "@/shared/components/skeletons/StatCardsSkeleton";
import type { StatementReport } from "../../../../convex/lib/creditCardReport";
import { formatCents } from "../utils/creditCard";

const CARDS = {
  total: { label: "Total spent", icon: IconWallet, tone: "brand" },
  international: { label: "International", icon: IconWorld, tone: "blue" },
  charges: { label: "Fees and interest", icon: IconPercentage, tone: "red" },
  installments: {
    label: "Future installments",
    icon: IconCalendarDue,
    tone: "orange",
  },
} as const;

export function ReportSummaryCardsSkeleton() {
  return (
    <StatCardsSkeleton
      cards={[
        CARDS.total,
        CARDS.international,
        { ...CARDS.charges, wraps: true },
        { ...CARDS.installments, wraps: true },
      ]}
    />
  );
}

export default function ReportSummaryCards({ report }: { report: StatementReport }) {
  const charges = report.feesCents + report.iofCents + report.interestCents;

  return (
    <SimpleGrid columns={{ base: 2, xl: 4 }} gap={{ base: 3, md: 4 }}>
      <StatCard {...CARDS.total}>
        <Stat.ValueText>{formatCents(report.totalSpentCents)}</Stat.ValueText>
        <Stat.HelpText>
          {report.transactionCount} {report.transactionCount === 1 ? "line" : "lines"}
          {report.refundsCents > 0 &&
            ` · ${formatCents(report.refundsCents)} refunded`}
        </Stat.HelpText>
      </StatCard>

      <StatCard {...CARDS.international}>
        <Stat.ValueText>{formatCents(report.internationalCents)}</Stat.ValueText>
        <Stat.HelpText>{formatCents(report.iofCents)} in IOF</Stat.HelpText>
      </StatCard>

      <StatCard {...CARDS.charges}>
        <Stat.ValueText color={charges > 0 ? "fg.error" : undefined}>
          {formatCents(charges)}
        </Stat.ValueText>
        <Stat.HelpText>
          Fees {formatCents(report.feesCents)} · Interest{" "}
          {formatCents(report.interestCents)}
        </Stat.HelpText>
      </StatCard>

      <StatCard {...CARDS.installments}>
        <Stat.ValueText color="fg.warning">
          {formatCents(report.futureInstallmentsCents)}
        </Stat.ValueText>
        <Stat.HelpText>
          {formatCents(report.installmentsCents)} in installments this month
        </Stat.HelpText>
      </StatCard>
    </SimpleGrid>
  );
}
