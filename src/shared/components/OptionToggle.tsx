import { Button, HStack } from "@chakra-ui/react";

export interface ToggleOption<T extends string> {
  value: T;
  label: string;
}

interface OptionToggleProps<T extends string> {
  label: string;
  value: T;
  options: ToggleOption<T>[];
  onChange: (value: T) => void;
}

export default function OptionToggle<T extends string>({
  label,
  value,
  options,
  onChange,
}: OptionToggleProps<T>) {
  return (
    <HStack
      role="group"
      aria-label={label}
      gap={0.5}
      p={0.5}
      maxW="full"
      overflowX="auto"
      borderRadius="lg"
      bg="bg.muted"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Button
            key={option.value}
            size="xs"
            variant="ghost"
            flexShrink={0}
            borderRadius="md"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            bg={active ? { _light: "bg.panel", _dark: "bg.emphasized" } : "transparent"}
            color={active ? "fg" : "fg.muted"}
            boxShadow={active ? "xs" : undefined}
            _hover={{ color: "fg" }}
          >
            {option.label}
          </Button>
        );
      })}
    </HStack>
  );
}
