import type { ReactNode } from "react";
import { Box, Button, HStack, Icon, Stack, Text } from "@chakra-ui/react";
import { IconAlertTriangle, IconInfoCircle } from "@tabler/icons-react";
import { formatCents, issuerLabel } from "@/features/CreditCard/utils/creditCard";
import type { YearInsights } from "../../../../convex/lib/yearInsights";
import { formatMonthRanges } from "../utils/insights";

function Note({
  warning = false,
  title,
  children,
  action,
}: {
  warning?: boolean;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <HStack justify="space-between" gap={3} wrap={{ base: "wrap", md: "nowrap" }}>
      <HStack gap={2.5} align="flex-start" minW={0}>
        <Icon
          as={warning ? IconAlertTriangle : IconInfoCircle}
          boxSize={4.5}
          mt={0.5}
          flexShrink={0}
          color={warning ? "fg.warning" : "fg.info"}
        />
        <Box fontSize="sm">
          <Text as="span" fontWeight="semibold">
            {title}
          </Text>{" "}
          <Text as="span" color="fg.muted">
            {children}
          </Text>
        </Box>
      </HStack>
      {action}
    </HStack>
  );
}

/** What to keep in mind when reading the totals. */
export default function DataNotes({
  insights,
  includeCardBills,
  onToggleCardBills,
}: {
  insights: YearInsights;
  /** The current choice, which may be ahead of the totals while they load. */
  includeCardBills: boolean;
  onToggleCardBills: () => void;
}) {
  const { cardBills, missingStatements } = insights;
  if (cardBills.length === 0 && missingStatements.length === 0) return null;

  return (
    <Stack
      as="section"
      aria-label="About the totals"
      gap={3}
      px={4}
      py={3}
      borderWidth="1px"
      borderColor="border"
      borderRadius="xl"
    >
      {missingStatements.length > 0 && (
        <Note warning title="Some statements are missing.">
          {missingStatements
            .map((m) => `${issuerLabel(m.issuer)}: ${formatMonthRanges(m.months)}`)
            .join(" · ")}
          . Those months may look cheaper than they were.
        </Note>
      )}
      {cardBills.length > 0 && (
        <Note
          title={`${cardBills.length} ${cardBills.length === 1 ? "bill looks" : "bills look"} like card statement payments.`}
          action={
            <Button size="xs" variant="outline" flexShrink={0} onClick={onToggleCardBills}>
              {includeCardBills ? "Leave out" : "Include"}
            </Button>
          }
        >
          {formatCents(insights.cardBillsCents)} (
          {[...new Set(cardBills.map((b) => b.name))].slice(0, 3).join(", ")}){" "}
          {insights.includeCardBills
            ? "is included in the totals."
            : "is left out of the totals to avoid counting it twice."}
        </Note>
      )}
    </Stack>
  );
}
