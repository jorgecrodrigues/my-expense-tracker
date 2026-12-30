import React from "react";
import {
  Box,
  Button,
  Card,
  Flex,
  Heading,
  HStack,
  Icon,
  Stack,
  Text,
} from "@chakra-ui/react";
import {
  useOauth,
  useSignInWithGithub,
} from "@convex-dev/auth/methods/github/react";
import {
  IconBrandGithub,
  IconChartBar,
  IconCreditCard,
  IconReceipt2,
  type Icon as TablerIcon,
} from "@tabler/icons-react";
import { BrandIcon } from "@/shared/components/icons/BrandIcon";
import { pageStaggerEnter } from "@/shared/animation/chakraMotion";
import { toaster } from "@/components/ui/toaster";
import { api } from "../../../../convex/_generated/api";

const FEATURES: { icon: TablerIcon; title: string; description: string }[] = [
  {
    icon: IconChartBar,
    title: "Dashboard",
    description: "See your spending by month, year and category.",
  },
  {
    icon: IconReceipt2,
    title: "Expenses & bills",
    description: "Keep track of what's due and what's already paid.",
  },
  {
    icon: IconCreditCard,
    title: "Credit card statements",
    description: "Upload Nubank or Inter PDFs and review every purchase.",
  },
];

function FeatureList() {
  return (
    <Stack as="ul" gap={{ base: 4, md: 5 }} listStyleType="none">
      {FEATURES.map((feature, index) => (
        <HStack
          as="li"
          key={feature.title}
          gap={3}
          align="flex-start"
          {...pageStaggerEnter(400 + index * 100)}
        >
          <Flex
            boxSize={9}
            flexShrink={0}
            align="center"
            justify="center"
            borderRadius="lg"
            bg="brand.subtle"
            color="brand.fg"
          >
            <Icon as={feature.icon} boxSize={5} />
          </Flex>
          <Box>
            <Text fontSize="sm" fontWeight="semibold">
              {feature.title}
            </Text>
            <Text fontSize="sm" color="fg.muted">
              {feature.description}
            </Text>
          </Box>
        </HStack>
      ))}
    </Stack>
  );
}

function oauthFlowErrorMessage(
  error: "ACCESS_DENIED" | "EXPIRED" | "INVALID_FLOW" | "OTHER_ERROR",
): string {
  switch (error) {
    case "ACCESS_DENIED":
      return "Sign-in was cancelled.";
    case "EXPIRED":
      return "That sign-in took too long. Please try again.";
    case "INVALID_FLOW":
      return "This sign-in can't be completed here. Please try again.";
    case "OTHER_ERROR":
      return "Something went wrong during sign-in. Please try again.";
    default: {
      const _exhaustive: never = error;
      return `Unknown error: ${String(_exhaustive)}`;
    }
  }
}

export default function SignIn() {
  const { signIn } = useSignInWithGithub(api.auth);
  const { flowError } = useOauth();
  const [signingIn, setSigningIn] = React.useState(false);
  const flowErrorToastShown = React.useRef(false);

  React.useEffect(() => {
    if (flowError === null) {
      flowErrorToastShown.current = false;
      return;
    }
    if (flowErrorToastShown.current) return;
    flowErrorToastShown.current = true;
    toaster.create({
      type: "error",
      title: "Could not sign in",
      description: oauthFlowErrorMessage(flowError.error),
    });
  }, [flowError]);

  const handleSignIn = async () => {
    setSigningIn(true);
    const result = await signIn();
    if (result.status === "redirect") return;

    setSigningIn(false);
    toaster.create({
      type: "error",
      title: "Could not sign in",
      description: "Couldn't start GitHub sign-in. Please try again.",
    });
  };

  return (
    <Flex
      as="main"
      minH="100dvh"
      direction="column"
      justify="center"
      pt="env(safe-area-inset-top)"
      pb="env(safe-area-inset-bottom)"
      bgGradient={{ md: "to-br" }}
      gradientFrom="brand.500/25"
      gradientVia="bg"
      gradientTo="brand.700/25"
    >
      <Flex
        w="full"
        maxW="6xl"
        mx="auto"
        direction={{ base: "column", md: "row" }}
        align={{ md: "center" }}
      >
        <Flex
          flex={{ md: "1" }}
          direction="column"
          justify="center"
          align="center"
          px={{ base: 6, md: 12 }}
          pt={{ base: 10, md: 12 }}
          pb={{ base: 8, md: 12 }}
          textAlign={{ base: "center", md: "start" }}
        >
          <Stack
            w="full"
            maxW="md"
            gap={10}
            align={{ base: "center", md: "flex-start" }}
          >
            <Stack gap={3} align={{ base: "center", md: "flex-start" }}>
              <BrandIcon
                boxSize={{ base: 14, md: 16 }}
                {...pageStaggerEnter(0)}
              />
              <Heading
                as="h1"
                size={{ base: "2xl", md: "4xl" }}
                letterSpacing="tight"
                {...pageStaggerEnter(100)}
              >
                My Expense Tracker
              </Heading>
              <Text
                color="fg.muted"
                fontSize={{ base: "sm", md: "lg" }}
                {...pageStaggerEnter(200)}
              >
                See where your money goes, month by month and category by
                category.
              </Text>
            </Stack>
            <Box hideBelow="md">
              <FeatureList />
            </Box>
          </Stack>
        </Flex>

        <Flex
          flex={{ md: "1" }}
          direction="column"
          align="center"
          justify={{ base: "flex-start", md: "center" }}
          gap={8}
          px={{ base: 4, md: 12 }}
          pt={{ md: 12 }}
          pb={{ base: 10, md: 12 }}
        >
          <Card.Root
            w="full"
            maxW="sm"
            variant="outline"
            borderRadius="2xl"
            boxShadow="panel"
            {...pageStaggerEnter(300)}
          >
            <Card.Body gap={5} p={{ base: 5, md: 6 }}>
              <Stack gap={1} textAlign="center">
                <Heading as="h2" size="lg">
                  Sign in to your account
                </Heading>
                <Text fontSize="sm" color="fg.muted">
                  Use your GitHub account to sign in and manage your expenses.
                </Text>
              </Stack>
              <Button
                size="lg"
                w="full"
                onClick={handleSignIn}
                loading={signingIn}
                loadingText="Redirecting to GitHub..."
              >
                <IconBrandGithub />
                Sign in with GitHub
              </Button>
              <Text fontSize="xs" color="fg.subtle" textAlign="center">
                Your data stays private to your account.
              </Text>
            </Card.Body>
          </Card.Root>

          <Box hideFrom="md" w="full" maxW="sm" px={1}>
            <FeatureList />
          </Box>
        </Flex>
      </Flex>
    </Flex>
  );
}
