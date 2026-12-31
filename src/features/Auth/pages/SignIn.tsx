import React from "react";
import {
  Box,
  Button,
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
import { IconBrandGithub, IconLock } from "@tabler/icons-react";
import {
  ColorModeButton,
  DarkMode,
  useColorMode,
} from "@/components/ui/color-mode";
import { BrandIcon } from "@/shared/components/icons/BrandIcon";
import { pageStaggerEnter } from "@/shared/animation/chakraMotion";
import { toaster } from "@/components/ui/toaster";
import SignInPreview from "../components/SignInPreview";
import { api } from "../../../../convex/_generated/api";
import useBrowserOnline from "@/shared/offline/useBrowserOnline";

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
  const { colorMode } = useColorMode();
  const isDark = colorMode === "dark";
  const online = useBrowserOnline();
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
      direction={{ base: "column", lg: "row" }}
      bg="bg.panel"
    >
      {/* The brand side stays dark in both themes; dark mode uses gray. */}
      <DarkMode>
        <Flex
          flex={{ base: "1", lg: "1.15" }}
          direction="column"
          align="center"
          justify="center"
          overflow="hidden"
          color="fg"
          bg={isDark ? "gray.950" : "brand.950"}
          bgImage={
            isDark
              ? "radial-gradient(ellipse 90% 70% at 15% 0%, {colors.gray.700}, transparent)"
              : "radial-gradient(ellipse 90% 70% at 15% 0%, {colors.brand.700}, transparent)"
          }
          px={{ base: 6, lg: 16, xl: 20 }}
          pt={{ base: "calc(1.5rem + env(safe-area-inset-top, 0px))", lg: 12 }}
          pb={{ base: 14, lg: 12 }}
        >
          <Stack w="full" maxW="md" gap={{ base: 7, lg: 12 }}>
            <Stack gap={{ base: 5, lg: 8 }}>
              <HStack gap={3}>
                <BrandIcon boxSize={{ base: 9, lg: 10 }} />
                <Heading as="h1" size="md" fontWeight="semibold">
                  My Expense Tracker
                </Heading>
              </HStack>
              <Stack gap={3}>
                <Text
                  fontSize={{ base: "3xl", lg: "5xl" }}
                  fontWeight="semibold"
                  letterSpacing="tight"
                  lineHeight="1.1"
                  textWrap="balance"
                >
                  Know where your money goes
                </Text>
                <Text
                  color={isDark ? "gray.300" : "brand.100"}
                  fontSize={{ base: "md", lg: "lg" }}
                  textWrap="pretty"
                >
                  Bills, credit card statements and yearly trends in one place.
                </Text>
              </Stack>
            </Stack>
            <SignInPreview />
          </Stack>
        </Flex>
      </DarkMode>

      <Flex
        flex={{ base: "none", lg: "1" }}
        direction="column"
        position="relative"
        bg="bg.panel"
        // On small screens this is a sheet that slides over the brand side.
        mt={{ base: -6, lg: 0 }}
        borderTopRadius={{ base: "3xl", lg: "none" }}
        px={{ base: 6, lg: 12 }}
        pb="env(safe-area-inset-bottom, 0px)"
      >
        <Box position="absolute" top={4} right={4}>
          <ColorModeButton borderRadius="full" />
        </Box>
        <Flex
          flex="1"
          align="center"
          justify="center"
          pt={{ base: 7, lg: 16 }}
          pb={{ base: 9, lg: 16 }}
        >
          <Stack
            w="full"
            maxW={{ base: "md", lg: "sm" }}
            gap={{ base: 6, lg: 7 }}
            {...pageStaggerEnter(100)}
          >
            <Stack gap={2} pr={{ base: 10, lg: 0 }}>
              <Heading
                as="h2"
                size={{ base: "xl", lg: "3xl" }}
                letterSpacing="tight"
              >
                Sign in to your account
              </Heading>
              <Text color="fg.muted">
                Use your GitHub account to sign in and manage your expenses.
              </Text>
              {!online && (
                <Text color="fg.muted" fontSize="sm">
                  Sign-in needs an internet connection. Cached expense data is
                  only available after you have signed in online on this device.
                </Text>
              )}
            </Stack>
            <Button
              size="xl"
              w="full"
              borderRadius="xl"
              onClick={handleSignIn}
              disabled={!online}
              loading={signingIn}
              loadingText="Redirecting to GitHub..."
            >
              <IconBrandGithub />
              Sign in with GitHub
            </Button>
            <HStack gap={2} color="fg.muted" fontSize="sm">
              <Icon as={IconLock} boxSize={4} flexShrink={0} />
              <Text>Your data stays private to your account.</Text>
            </HStack>
          </Stack>
        </Flex>
      </Flex>
    </Flex>
  );
}
