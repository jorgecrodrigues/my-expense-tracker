import {
  Box,
  Flex,
  HStack,
  Stack,
  Text,
  type BoxProps,
} from "@chakra-ui/react";
import { useColorMode } from "@/components/ui/color-mode";
import { pageStaggerEnter } from "@/shared/animation/chakraMotion";
import { formatBRL } from "@/shared/utils/currency";

/** Sample figures: the height of each month relative to the tallest one. */
const MONTHS = [62, 58, 81, 66, 60, 74, 69, 64, 71, 57, 78, 92];

const BILLS = [
  { name: "Rent", amount: 2400, note: "Paid", paid: true },
  {
    name: "Health plan",
    amount: 640,
    note: "Due in 3 days",
    paid: false,
  },
  {
    name: "Internet",
    amount: 119.9,
    note: "Due in 6 days",
    paid: false,
  },
];

function PreviewCard(props: BoxProps) {
  return (
    <Box
      bg="bg.panel"
      borderWidth="1px"
      borderColor="whiteAlpha.200"
      borderRadius="2xl"
      boxShadow="0 24px 48px rgba(0, 0, 0, 0.35)"
      p={5}
      {...props}
    />
  );
}

/**
 * Illustration of the app with sample data. Hidden from assistive technology,
 * since its figures mean nothing to someone who has not signed in.
 */
export default function SignInPreview() {
  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const paidColor = isDark ? "gray.300" : "brand.fg";

  return (
    <Box
      aria-hidden
      position="relative"
      w="full"
      maxW="md"
      pb={{ lg: 40 }}
      userSelect="none"
      css={{
        // Short screens give the space to the sign-in button instead.
        "@media (max-height: 700px) and (max-width: 63.99rem)": {
          display: "none",
        },
        "@media (max-height: 800px)": { paddingBottom: 0 },
      }}
    >
      <PreviewCard {...pageStaggerEnter(150)}>
        <HStack justify="space-between" align="flex-start" mb={5}>
          <Stack gap={0.5}>
            <Text fontSize="sm" color="fg.muted">
              December
            </Text>
            <Text
              fontSize="2xl"
              fontWeight="semibold"
              letterSpacing="tight"
              lineHeight="short"
              fontVariantNumeric="tabular-nums"
            >
              {formatBRL(5458.8)}
            </Text>
          </Stack>
          <Text fontSize="sm" color={paidColor} fontWeight="medium">
            85% paid
          </Text>
        </HStack>
        <Flex h={{ base: "88px", lg: "128px" }} align="flex-end" gap={1.5}>
          {MONTHS.map((height, index) => (
            <Box
              key={index}
              flex="1"
              h={`${height}%`}
              borderRadius="sm"
              bg={
                index === MONTHS.length - 1
                  ? isDark
                    ? "gray.300"
                    : "brand.400"
                  : isDark
                    ? "gray.700"
                    : "brand.800"
              }
              transformOrigin="bottom"
              animation={`bar-grow 0.6s cubic-bezier(0.16, 1, 0.3, 1) ${300 + index * 35}ms both`}
            />
          ))}
        </Flex>
      </PreviewCard>

      <PreviewCard
        hideBelow="lg"
        position="absolute"
        bottom={0}
        right={{ lg: -6, xl: -12 }}
        w="17rem"
        p={4}
        css={{ "@media (max-height: 800px)": { display: "none" } }}
        {...pageStaggerEnter(450)}
      >
        <Text fontSize="sm" fontWeight="semibold" mb={3}>
          Bills this month
        </Text>
        <Stack gap={3}>
          {BILLS.map((bill) => (
            <HStack key={bill.name} justify="space-between" fontSize="sm">
              <Stack gap={0}>
                <Text>{bill.name}</Text>
                <Text fontSize="xs" color={bill.paid ? paidColor : "fg.warning"}>
                  {bill.note}
                </Text>
              </Stack>
              <Text fontWeight="medium" fontVariantNumeric="tabular-nums">
                {formatBRL(bill.amount)}
              </Text>
            </HStack>
          ))}
        </Stack>
      </PreviewCard>
    </Box>
  );
}
