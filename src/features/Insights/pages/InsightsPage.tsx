import React from "react";
import { useQuery } from "convex/react";
import { useSearchParams } from "wouter";
import {
  Button,
  GridItem,
  parseDate,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  type DatePickerValueChangeDetails,
} from "@chakra-ui/react";
import PageHeader from "@/shared/components/PageHeader";
import CustomYearPicker from "@/shared/components/CustomYearPicker";
import useLatestDefined from "@/shared/hooks/useLatestDefined";
import InstallmentsTable from "@/features/CreditCard/components/InstallmentsTable";
import TopMerchantsList from "@/features/CreditCard/components/TopMerchantsList";
import CardComparison from "@/features/Insights/components/CardComparison";
import CategoryTrends from "@/features/Insights/components/CategoryTrends";
import {
  BillPunctuality,
  CardCharges,
} from "@/features/Insights/components/InsightsDetails";
import DataNotes from "@/features/Insights/components/DataNotes";
import Highlights from "@/features/Insights/components/Highlights";
import InsightsSummaryCards from "@/features/Insights/components/InsightsSummaryCards";
import MonthlySpending from "@/features/Insights/components/MonthlySpending";
import RecurringList from "@/features/Insights/components/RecurringList";
import YearAnalysis from "@/features/Insights/components/YearAnalysis";
import { compareYears } from "@/features/Insights/utils/insights";
import { api } from "../../../../convex/_generated/api";
import {
  MAX_REPORT_YEAR,
  MIN_REPORT_YEAR,
} from "../../../../convex/lib/creditCardReport";

const offsetOf = (year: number) =>
  -new Date(year, 6, 1).getTimezoneOffset() || 0;

const clampYear = (year: number) =>
  Math.min(Math.max(year, MIN_REPORT_YEAR), MAX_REPORT_YEAR);

export default function InsightsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [today] = React.useState(() => new Date());
  const currentYear = today.getFullYear();
  const yearParam = Number(searchParams.get("year"));
  const year =
    Number.isInteger(yearParam) && clampYear(yearParam) === yearParam
      ? yearParam
      : currentYear;
  const includeCardBills = searchParams.get("cardBills") === "include";
  // A fixed offset for the whole year keeps the saved analysis comparable.
  const offsetMinutes = offsetOf(year);
  const request = { year, includeCardBills, offsetMinutes };

  const live = useQuery(api.insights.getYearInsights, request);
  const data = useLatestDefined(live);
  const previous = useQuery(
    api.insights.getYearInsights,
    year > MIN_REPORT_YEAR
      ? { year: year - 1, includeCardBills, offsetMinutes: offsetOf(year - 1) }
      : "skip",
  );
  const isUpdating = live === undefined && data !== undefined;

  const update = (key: string, value?: string) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    });
  const changeYear = (next: number) => update("year", String(clampYear(next)));
  const handleYearChange = (details: DatePickerValueChangeDetails) => {
    const picked = details.value?.[0];
    if (picked) changeYear(picked.year);
  };

  const insights = data?.insights;
  const currentMonth = `${currentYear}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const comparison = insights
    ? compareYears(insights, previous?.insights, currentMonth)
    : null;

  return (
    <Stack gap={6}>
      <PageHeader
        title="Insights"
        description={`Bills and credit card spending in ${year}`}
      >
        {year !== currentYear && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => changeYear(currentYear)}
          >
            Go to {currentYear}
          </Button>
        )}
        <CustomYearPicker
          value={[parseDate(`${year}-01-01`)]}
          min={parseDate(`${MIN_REPORT_YEAR}-01-01`)}
          max={parseDate(`${MAX_REPORT_YEAR}-12-31`)}
          onPreviousYear={() => changeYear(year - 1)}
          onNextYear={() => changeYear(year + 1)}
          onValueChange={handleYearChange}
        />
      </PageHeader>

      {!data || !insights ? (
        <Stack gap={4} aria-label="Loading insights">
          <Skeleton height="120px" variant="shine" />
          <Skeleton height="300px" variant="shine" />
        </Stack>
      ) : (
        <Stack
          gap={4}
          opacity={isUpdating ? 0.6 : 1}
          transition="opacity 0.2s"
          aria-busy={isUpdating}
        >
          {insights.activeMonths === 0 ? (
            <Stack align="center" gap={4} py={16} textAlign="center">
              <Text color="fg.muted">
                No bills or processed statements in {insights.year}.
              </Text>
              <Button
                size="sm"
                variant="outline"
                onClick={() => changeYear(insights.year - 1)}
              >
                See {insights.year - 1}
              </Button>
            </Stack>
          ) : (
            <>
              <DataNotes
                insights={insights}
                includeCardBills={includeCardBills}
                onToggleCardBills={() =>
                  update("cardBills", includeCardBills ? undefined : "include")
                }
              />

              <InsightsSummaryCards
                insights={insights}
                comparison={comparison}
              />

              <SimpleGrid columns={{ base: 1, lg: 5 }} gap={4}>
                <GridItem colSpan={{ lg: 3 }} minW={0}>
                  <MonthlySpending key={insights.year} insights={insights} />
                </GridItem>
                <GridItem colSpan={{ lg: 2 }} minW={0}>
                  <Highlights insights={insights} />
                </GridItem>
              </SimpleGrid>

              <CardComparison
                key={`card-${insights.year}`}
                insights={insights}
              />

              <YearAnalysis
                key={insights.year}
                analysis={data.analysis}
                request={request}
                disabled={isUpdating}
              />

              <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
                <CategoryTrends
                  title="Bill categories"
                  categories={insights.billCategories}
                  emptyMessage="No bills this year."
                />
                <CategoryTrends
                  title="Card categories"
                  categories={insights.cardCategories}
                  emptyMessage="No card spending this year."
                />
              </SimpleGrid>

              <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
                <RecurringList items={insights.recurring} />
                <TopMerchantsList
                  merchants={insights.topMerchants}
                  subtitle={`Whole ${insights.year}`}
                  emptyMessage="No card purchases this year."
                />
              </SimpleGrid>

              <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
                <CardCharges insights={insights} />
                <BillPunctuality insights={insights} />
              </SimpleGrid>

              {insights.installments.length > 0 && (
                <InstallmentsTable installments={insights.installments} />
              )}
            </>
          )}
        </Stack>
      )}
    </Stack>
  );
}
