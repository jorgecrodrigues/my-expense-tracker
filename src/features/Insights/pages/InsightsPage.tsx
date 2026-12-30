import React from "react";
import { useQuery } from "convex/react";
import { useSearchParams } from "wouter";
import {
  Alert,
  Box,
  Button,
  parseDate,
  SimpleGrid,
  Skeleton,
  Stack,
  type DatePickerValueChangeDetails,
} from "@chakra-ui/react";
import PageHeader from "@/shared/components/PageHeader";
import CustomYearPicker from "@/shared/components/CustomYearPicker";
import useLatestDefined from "@/shared/hooks/useLatestDefined";
import MonthlyStackedBarChart from "@/features/Dashboard/components/MonthlyStackedBarChart";
import InstallmentsTable from "@/features/CreditCard/components/InstallmentsTable";
import TopMerchantsList from "@/features/CreditCard/components/TopMerchantsList";
import {
  formatCents,
  formatReferenceMonth,
  issuerLabel,
} from "@/features/CreditCard/utils/creditCard";
import CategoryTrends from "@/features/Insights/components/CategoryTrends";
import {
  BillPunctuality,
  CardCharges,
} from "@/features/Insights/components/InsightsDetails";
import InsightsPanel from "@/features/Insights/components/InsightsPanel";
import InsightsSummaryCards from "@/features/Insights/components/InsightsSummaryCards";
import RecurringList from "@/features/Insights/components/RecurringList";
import YearAnalysis from "@/features/Insights/components/YearAnalysis";
import { api } from "../../../../convex/_generated/api";
import {
  MAX_REPORT_YEAR,
  MIN_REPORT_YEAR,
} from "../../../../convex/lib/creditCardReport";

const SERIES = [
  { id: "bills", label: "Bills", color: "brand.solid" },
  { id: "card", label: "Credit card", color: "purple.solid" },
];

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
  const offsetMinutes = -new Date(year, 6, 1).getTimezoneOffset() || 0;
  const request = { year, includeCardBills, offsetMinutes };

  const live = useQuery(api.insights.getYearInsights, request);
  const data = useLatestDefined(live);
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
  const chartData = React.useMemo(
    () =>
      (insights?.months ?? []).map((month) => ({
        bills: month.billsCents / 100,
        card: Math.max(month.cardCents, 0) / 100,
      })),
    [insights],
  );

  return (
    <Stack gap={6}>
      <PageHeader
        title="Insights"
        description={`Bills and credit card spending in ${year}`}
      >
          {year !== currentYear && (
            <Button size="sm" variant="outline" onClick={() => changeYear(currentYear)}>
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
          {insights.cardBills.length > 0 && (
            <Alert.Root status="info" flexWrap="wrap">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>
                  {insights.cardBills.length}{" "}
                  {insights.cardBills.length === 1 ? "bill looks" : "bills look"} like card
                  statement payments
                </Alert.Title>
                <Alert.Description>
                  {formatCents(insights.cardBillsCents)} (
                  {[...new Set(insights.cardBills.map((b) => b.name))].slice(0, 3).join(", ")}){" "}
                  {insights.includeCardBills
                    ? "is included in the totals."
                    : "is left out of the totals to avoid counting it twice."}
                </Alert.Description>
              </Alert.Content>
              <Button
                size="sm"
                variant="surface"
                onClick={() => update("cardBills", includeCardBills ? undefined : "include")}
              >
                {includeCardBills ? "Leave out" : "Include"}
              </Button>
            </Alert.Root>
          )}

          {insights.activeMonths === 0 ? (
            <Box py={16} textAlign="center" color="fg.muted">
              No bills or processed statements in {insights.year}.
            </Box>
          ) : (
            <>
              {insights.missingStatements.length > 0 && (
                <Alert.Root status="warning">
                  <Alert.Indicator />
                  <Alert.Content>
                    <Alert.Title>Some statements are missing</Alert.Title>
                    <Alert.Description>
                      {insights.missingStatements
                        .map(
                          (m) =>
                            `${issuerLabel(m.issuer)}: ${m.months.map(formatReferenceMonth).join(", ")}`,
                        )
                        .join(" · ")}
                      . Those months may look cheaper than they were.
                    </Alert.Description>
                  </Alert.Content>
                </Alert.Root>
              )}

              <InsightsSummaryCards insights={insights} />

              <YearAnalysis
                key={insights.year}
                analysis={data.analysis}
                request={request}
                disabled={isUpdating}
              />

              <InsightsPanel
                title={`Monthly spending · ${insights.year}`}
                subtitle="Card spending is grouped by statement month and is net of refunds."
              >
                <MonthlyStackedBarChart data={chartData} series={SERIES} />
              </InsightsPanel>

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
