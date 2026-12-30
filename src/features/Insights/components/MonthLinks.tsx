import { Button, HStack } from "@chakra-ui/react";
import { useLocation } from "wouter";
import { buildDashboardPath } from "@/features/Dashboard/hooks/useDashboardRoute";

/** Buttons that open the bills and the card statements of a month. */
export default function MonthLinks({
  year,
  monthIndex,
  bills,
  card,
}: {
  year: number;
  monthIndex: number;
  bills: boolean;
  card: boolean;
}) {
  const [, navigate] = useLocation();
  return (
    <HStack gap={2} wrap="wrap">
      {bills && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => navigate(buildDashboardPath(year, monthIndex))}
        >
          See bills
        </Button>
      )}
      {card && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => navigate(`/credit-card?year=${year}&month=${monthIndex + 1}`)}
        >
          See card
        </Button>
      )}
    </HStack>
  );
}
