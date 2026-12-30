import type { ReactNode } from "react";
import { Box, Heading, type BoxProps } from "@chakra-ui/react";

/** Raised surface that groups one section of a page. */
export default function Panel(props: BoxProps) {
  return (
    <Box
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="2xl"
      bg="bg.panel"
      boxShadow="panel"
      p={{ base: 4, md: 5 }}
      minW={0}
      {...props}
    />
  );
}

export function PanelTitle({ children }: { children: ReactNode }) {
  return (
    <Heading as="h2" fontSize="md" lineHeight="short" fontWeight="semibold">
      {children}
    </Heading>
  );
}
