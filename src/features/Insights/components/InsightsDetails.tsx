import { HStack, Stack, Text } from "@chakra-ui/react";
import { formatCents } from "@/features/CreditCard/utils/creditCard";
import type { YearInsights } from "../../../../convex/lib/yearInsights";
import InsightsPanel from "./InsightsPanel";

function Row({
  label,
  value,
  warn = false,
}: {
  label: string;
  value: string;
  warn?: boolean;
}) {
  return (
    <HStack justify="space-between" gap={3} fontSize="sm">
      <Text color="fg.muted">{label}</Text>
      <Text fontWeight="semibold" color={warn ? "fg.error" : undefined} textAlign="right">
        {value}
      </Text>
    </HStack>
  );
}

export function CardCharges({ insights }: { insights: YearInsights }) {
  return (
    <InsightsPanel title="Card charges" subtitle="Fees, interest and other card costs.">
      <Stack gap={2}>
        <Row label="Bank fees" value={formatCents(insights.feesCents)} warn={insights.feesCents > 0} />
        <Row
          label="Interest and penalties"
          value={formatCents(insights.interestCents)}
          warn={insights.interestCents > 0}
        />
        <Row label="IOF" value={formatCents(insights.iofCents)} />
        <Row label="International purchases" value={formatCents(insights.internationalCents)} />
        <Row label="Refunds" value={formatCents(insights.refundsCents)} />
        <Row
          label="Installments still to pay"
          value={formatCents(insights.futureInstallmentsCents)}
        />
      </Stack>
    </InsightsPanel>
  );
}

export function BillPunctuality({ insights }: { insights: YearInsights }) {
  return (
    <InsightsPanel
      title="Bill payments"
      subtitle="Based on the date each bill was marked as paid."
    >
      <Stack gap={2}>
        <Row label="Paid" value={String(insights.paidCount)} />
        <Row
          label="Marked paid after due date"
          value={String(insights.paidLateCount)}
          warn={insights.paidLateCount > 0}
        />
        <Row
          label="Unpaid"
          value={`${insights.unpaidCount} · ${formatCents(insights.unpaidCents)}`}
        />
      </Stack>
    </InsightsPanel>
  );
}
