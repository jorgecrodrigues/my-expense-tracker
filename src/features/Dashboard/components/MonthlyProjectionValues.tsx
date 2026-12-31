import { Checkbox } from "@chakra-ui/react";

interface MonthlyProjectionValuesProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export default function MonthlyProjectionValues({
  checked,
  onCheckedChange,
}: MonthlyProjectionValuesProps) {
  return (
    <Checkbox.Root
      size="sm"
      mt={2}
      checked={checked}
      onCheckedChange={(details) => onCheckedChange(details.checked === true)}
    >
      <Checkbox.HiddenInput />
      <Checkbox.Control />
      <Checkbox.Label fontSize="sm" color="fg.muted">
        Show previous year projection values
      </Checkbox.Label>
    </Checkbox.Root>
  );
}
