import { Stack } from "@chakra-ui/react";
import PageHeader from "@/shared/components/PageHeader";
import BankAccountsList from "../components/BankAccountsList";

export default function BankAccountPage() {
  return (
    <Stack gap={6}>
      <PageHeader
        title="Bank Accounts"
        description="Manage your bank accounts and track balances."
      />
      <BankAccountsList />
    </Stack>
  );
}
