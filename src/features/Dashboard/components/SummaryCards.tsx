import {
  Badge,
  HStack,
  Progress,
  SimpleGrid,
  Stat,
  Text,
} from "@chakra-ui/react";
import {
  IconAlertTriangle,
  IconCircleCheck,
  IconClock,
  IconReceipt,
} from "@tabler/icons-react";
import StatCard from "@/shared/components/StatCard";
import LoadingRegion from "@/shared/components/skeletons/LoadingRegion";
import StatCardsSkeleton from "@/shared/components/skeletons/StatCardsSkeleton";
import { formatBRL } from "@/shared/utils/currency";
import {
  percentChange,
  type ExpenseTotals,
} from "@/features/Dashboard/utils/dashboardMetrics";

interface SummaryCardsProps {
  /** Totals of the selected month (undefined while loading). */
  current?: ExpenseTotals;
  /** Totals of the previous month, used for the month-over-month change. */
  previous?: ExpenseTotals;
}

function MonthOverMonth({ current, previous }: Required<SummaryCardsProps>) {
  const change = percentChange(current.total, previous.total);

  if (change === null) {
    return (
      <Text fontSize="xs" color="fg.muted">
        No spending last month
      </Text>
    );
  }

  const increased = change > 0;
  return (
    <HStack gap={1} wrap="wrap">
      <Badge
        colorPalette={increased ? "red" : "green"}
        variant="subtle"
        gap={0}
      >
        {increased ? <Stat.UpIndicator /> : <Stat.DownIndicator />}
        {Math.abs(change).toFixed(1)}%
      </Badge>
      <Text fontSize="xs" color="fg.muted">
        vs last month
      </Text>
    </HStack>
  );
}

const CARDS = {
  total: { label: "Total", icon: IconReceipt, tone: "brand" },
  paid: { label: "Paid", icon: IconCircleCheck, tone: "green" },
  open: { label: "Left to pay", icon: IconClock, tone: "orange" },
  overdue: { label: "Overdue", icon: IconAlertTriangle, tone: "red" },
} as const;

export default function SummaryCards({ current, previous }: SummaryCardsProps) {
  if (!current || !previous) {
    return (
      <LoadingRegion label="Loading summary">
        <StatCardsSkeleton
          cards={[
            { ...CARDS.total, details: 2 },
            { ...CARDS.paid, details: 2 },
            CARDS.open,
            CARDS.overdue,
          ]}
        />
      </LoadingRegion>
    );
  }

  const open = current.pending + current.overdue;
  const openCount = current.pendingCount + current.overdueCount;
  const paidPercent =
    current.total > 0 ? Math.round((current.paid / current.total) * 100) : 0;

  return (
    <SimpleGrid columns={{ base: 2, xl: 4 }} gap={{ base: 3, md: 4 }}>
      <StatCard {...CARDS.total}>
        <Stat.ValueText>{formatBRL(current.total)}</Stat.ValueText>
        <Stat.HelpText>
          {current.count} {current.count === 1 ? "bill" : "bills"}
        </Stat.HelpText>
        <MonthOverMonth current={current} previous={previous} />
      </StatCard>

      <StatCard {...CARDS.paid}>
        <Stat.ValueText color="fg.success">
          {formatBRL(current.paid)}
        </Stat.ValueText>
        <Stat.HelpText>
          {current.paidCount} of {current.count} bills paid
        </Stat.HelpText>
        <Progress.Root
          value={paidPercent}
          size="xs"
          aria-label="Paid percentage"
        >
          <HStack gap={2}>
            <Progress.Track flex={1} borderRadius="full">
              <Progress.Range borderRadius="full" />
            </Progress.Track>
            <Progress.ValueText fontSize="xs">
              {paidPercent}%
            </Progress.ValueText>
          </HStack>
        </Progress.Root>
      </StatCard>

      <StatCard {...CARDS.open}>
        <Stat.ValueText color="fg.warning">{formatBRL(open)}</Stat.ValueText>
        <Stat.HelpText>
          {openCount} open {openCount === 1 ? "bill" : "bills"}
        </Stat.HelpText>
      </StatCard>

      <StatCard {...CARDS.overdue}>
        <Stat.ValueText color={current.overdue > 0 ? "fg.error" : undefined}>
          {formatBRL(current.overdue)}
        </Stat.ValueText>
        <Stat.HelpText>
          {current.overdueCount > 0
            ? `${current.overdueCount} past due`
            : "Nothing past due"}
        </Stat.HelpText>
      </StatCard>
    </SimpleGrid>
  );
}
