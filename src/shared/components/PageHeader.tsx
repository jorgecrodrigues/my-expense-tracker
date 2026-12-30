import type { ReactNode } from "react";
import { Heading, HStack, Stack, Text } from "@chakra-ui/react";

interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  /** Controls aligned to the end, such as the period picker. */
  children?: ReactNode;
}

export default function PageHeader({
  title,
  description,
  children,
}: PageHeaderProps) {
  return (
    <HStack gap={4} justify="space-between" align="flex-end" wrap="wrap">
      <Stack gap={1} minW={0}>
        <Heading as="h1" size={{ base: "2xl", md: "3xl" }} letterSpacing="tight">
          {title}
        </Heading>
        {description && <Text color="fg.muted">{description}</Text>}
      </Stack>
      {children && (
        <HStack gap={3} wrap="wrap">
          {children}
        </HStack>
      )}
    </HStack>
  );
}
