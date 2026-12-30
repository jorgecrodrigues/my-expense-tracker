import { formatCents } from "@/features/CreditCard/utils/creditCard";
import type { CardDifference } from "./insights";

/** One sentence on how the statements and bills of a month compare. */
export function describeDifference({
  status,
  differenceCents,
}: CardDifference): string {
  const amount = formatCents(Math.abs(differenceCents));
  switch (status) {
    case "empty":
      return "Nothing to compare";
    case "noBill":
      return "No bill registered for the statement";
    case "noStatement":
      return "No statement imported for the bill";
    case "match":
      return "Statements and bills match";
    case "statementsHigher":
      return `Statements are ${amount} higher`;
    case "billsHigher":
      return `Bills are ${amount} higher`;
  }
}
