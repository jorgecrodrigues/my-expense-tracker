import type { ComponentType, ReactNode } from "react";
import { Flex, HStack, Icon, Stat } from "@chakra-ui/react";
import type { IconProps } from "@tabler/icons-react";
import Panel from "./Panel";

interface StatCardProps {
  label: ReactNode;
  icon?: ComponentType<IconProps>;
  /** Color palette of the icon. */
  tone?: "brand" | "gray" | "green" | "orange" | "red" | "blue" | "purple";
  children: ReactNode;
}

/** Headline figure with its supporting details. */
export default function StatCard({
  label,
  icon,
  tone = "gray",
  children,
}: StatCardProps) {
  return (
    <Panel p={{ base: 3, md: 5 }}>
      <Stat.Root gap={1} size={{ base: "sm", md: "md" }}>
        <HStack justify="space-between" gap={2} minH={8}>
          <Stat.Label>{label}</Stat.Label>
          {icon && (
            <Flex
              aria-hidden
              boxSize={8}
              flexShrink={0}
              align="center"
              justify="center"
              borderRadius="lg"
              bg={`${tone}.subtle`}
              color={`${tone}.fg`}
            >
              <Icon as={icon} boxSize={4.5} />
            </Flex>
          )}
        </HStack>
        {children}
      </Stat.Root>
    </Panel>
  );
}
