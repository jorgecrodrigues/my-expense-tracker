import { SimpleGrid, Stat } from "@chakra-ui/react";
import {
  IconCalendarDue,
  IconPercentage,
  IconWallet,
  IconWorld,
} from "@tabler/icons-react";
import StatCard from "@/shared/components/StatCard";
import type { StatementReport } from "../../../../convex/lib/creditCardReport";
import { formatCents } from "../utils/creditCard";

export default function ReportSummaryCards({ report }: { report: StatementReport }) {
  const charges = report.feesCents + report.iofCents + report.interestCents;

  return (
    <SimpleGrid columns={{ base: 2, xl: 4 }} gap={{ base: 3, md: 4 }}>
      <StatCard label="Total spent" icon={IconWallet} tone="brand">
        <Stat.ValueText>{formatCents(report.totalSpentCents)}</Stat.ValueText>
        <Stat.HelpText>
          {report.transactionCount} {report.transactionCount === 1 ? "line" : "lines"}
          {report.refundsCents > 0 &&
            ` · ${formatCents(report.refundsCents)} refunded`}
        </Stat.HelpText>
      </StatCard>

      <StatCard label="International" icon={IconWorld} tone="blue">
        <Stat.ValueText>{formatCents(report.internationalCents)}</Stat.ValueText>
        <Stat.HelpText>{formatCents(report.iofCents)} in IOF</Stat.HelpText>
      </StatCard>

      <StatCard label="Fees and interest" icon={IconPercentage} tone="red">
        <Stat.ValueText color={charges > 0 ? "fg.error" : undefined}>
          {formatCents(charges)}
        </Stat.ValueText>
        <Stat.HelpText>
          Fees {formatCents(report.feesCents)} · Interest{" "}
          {formatCents(report.interestCents)}
        </Stat.HelpText>
      </StatCard>

      <StatCard label="Future installments" icon={IconCalendarDue} tone="orange">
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
