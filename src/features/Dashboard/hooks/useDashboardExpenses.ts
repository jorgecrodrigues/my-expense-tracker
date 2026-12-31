import useCachedQuery from "@/shared/offline/useCachedQuery";
import { api } from "../../../../convex/_generated/api";

/**
 * Loads every expense needed by the dashboard for `year`: the whole selected
 * year, the previous year (for month-over-month comparison and the year
 * projection), plus a day of padding on each side because dates are bucketed
 * by local time on the client.
 */
export default function useDashboardExpenses(year: number) {
  return useCachedQuery(api.expenses.getExpensesInRange, {
    start: `${year - 2}-12-30`,
    end: `${year + 1}-01-02`,
  });
}
