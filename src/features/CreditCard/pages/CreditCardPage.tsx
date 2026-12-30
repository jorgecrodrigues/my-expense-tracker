import { Stack } from "@chakra-ui/react";
import PageHeader from "@/shared/components/PageHeader";
import StatementUploader from "../components/StatementUploader";
import StatementsList from "../components/StatementsList";
import YearDashboard from "../components/YearDashboard";

export default function CreditCardPage() {
  return (
    <Stack gap={6}>
      <PageHeader
        title="Credit Card"
        description="Upload your Nubank or Inter statement PDF and get a detailed spending report generated with Gemini."
      />
      <YearDashboard />
      <StatementUploader />
      <StatementsList />
    </Stack>
  );
}
