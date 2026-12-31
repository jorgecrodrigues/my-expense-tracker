import React from "react";
import {
  Avatar,
  Box,
  Button,
  HStack,
  Icon,
  Popover,
  Portal,
  SkeletonCircle,
  Text,
  VStack,
} from "@chakra-ui/react";
import { api } from "../../../convex/_generated/api";
import { useAuthActions } from "@convex-dev/auth/react";
import { popoverContentMotion } from "@/shared/animation/chakraMotion";
import { ColorModeButton } from "@/components/ui/color-mode";
import { BrandIcon } from "./icons/BrandIcon";
import TextSkeleton from "./skeletons/TextSkeleton";
import { IconChevronDown, IconLogout } from "@tabler/icons-react";
import useCachedQuery from "@/shared/offline/useCachedQuery";
import { useOptionalOfflineState } from "@/shared/offline/OfflineProvider";
import { clearAllQueryCache } from "@/shared/offline/queryCache";
import { clearOfflineUserId } from "@/shared/offline/session";

export default function Header() {
  const { signOut } = useAuthActions();
  const offline = useOptionalOfflineState();

  const user = useCachedQuery(api.users.viewer);

  React.useEffect(() => {
    if (user?._id) offline?.rememberUserId(user._id);
  }, [offline, user]);

  const handleSignOut = async () => {
    try {
      await signOut();
    } finally {
      if (offline) {
        await offline.clearOfflineState();
      } else {
        clearOfflineUserId();
        await clearAllQueryCache();
      }
    }
  };

  const isLoading = user === undefined;
  const displayName = isLoading ? "Loading..." : user?.name || "Guest";
  const email = isLoading ? "" : user?.email || "Not provided";

  return (
    <HStack
      px={{ base: 3, md: 6 }}
      py={3}
      minH="3.75rem"
      backgroundColor="bg.panel"
      borderBottomWidth={1}
      borderColor="border"
      justify="space-between"
      align="center"
      gap={3}
    >
      <HStack gap={{ base: 2.5, md: 3 }} minW={0} flex="1">
        <BrandIcon boxSize={{ base: "9", md: "10" }} />
        <VStack align="flex-start" gap={0} minW={0}>
          <Text
            as="span"
            fontSize={{ base: "md", md: "lg" }}
            fontWeight="semibold"
            color="fg"
            lineHeight="shorter"
            truncate
          >
            My Expense Tracker
          </Text>
          <Text
            fontSize="xs"
            color="fg.subtle"
            lineHeight="short"
            display={{ base: "none", sm: "block" }}
          >
            Spending insights at a glance
          </Text>
        </VStack>
      </HStack>

      <HStack gap={{ base: 1, md: 2 }} flexShrink={0}>
        <ColorModeButton borderRadius="full" />
        <Popover.Root positioning={{ placement: "bottom-end", gutter: 8 }}>
          <Popover.Trigger asChild>
            <Button
              aria-label={
                isLoading ? "Account menu" : `Account menu, ${displayName}`
              }
              variant="outline"
              borderRadius="full"
              px={{ base: 2, sm: 3 }}
              py={2}
              h="auto"
              minH="2.75rem"
              borderColor="border.subtle"
              bg="bg.panel"
              _hover={{
                bg: "bg.muted",
                borderColor: "border.emphasized",
              }}
              _open={{
                bg: "bg.muted",
                borderColor: "border.emphasized",
              }}
            >
              <HStack gap={2}>
                {isLoading ? (
                  <>
                    <SkeletonCircle size={9} />
                    <TextSkeleton
                      fontSize="sm"
                      width="6rem"
                      display={{ base: "none", sm: "flex" }}
                    />
                  </>
                ) : (
                  <>
                    <Avatar.Root
                      size="sm"
                      flexShrink={0}
                      colorPalette="brand"
                      ring="2px"
                      ringColor="border.subtle"
                      ringOffset="2px"
                      ringOffsetColor="bg.panel"
                    >
                      <Avatar.Fallback name={displayName} />
                      <Avatar.Image
                        src={user?.image || undefined}
                        alt={`${displayName} avatar`}
                      />
                    </Avatar.Root>
                    <Text
                      fontSize="sm"
                      fontWeight="medium"
                      maxW={{ base: "100px", sm: "140px", md: "180px" }}
                      truncate
                      display={{ base: "none", sm: "block" }}
                    >
                      {displayName}
                    </Text>
                  </>
                )}
                <Icon
                  as={IconChevronDown}
                  boxSize={4}
                  color="fg.muted"
                  flexShrink={0}
                />
              </HStack>
            </Button>
          </Popover.Trigger>
          <Portal>
            <Popover.Positioner>
              <Popover.Content
                {...popoverContentMotion}
                minW="min(18rem, calc(100vw - 2rem))"
                borderRadius="lg"
                borderWidth="1px"
                borderColor="border.subtle"
                boxShadow="lg"
              >
                <Popover.Arrow />
                <Popover.Body px={4} py={4}>
                  <VStack align="stretch" gap={4}>
                    <HStack align="flex-start" gap={3}>
                      <Avatar.Root
                        size="md"
                        flexShrink={0}
                        colorPalette="brand"
                      >
                        <Avatar.Fallback name={displayName} />
                        <Avatar.Image
                          src={user?.image || undefined}
                          alt={`${displayName} avatar`}
                        />
                      </Avatar.Root>
                      <VStack align="flex-start" gap={0.5} minW={0}>
                        <Text fontWeight="semibold" color="fg" lineClamp={2}>
                          {displayName}
                        </Text>
                        <Text
                          fontSize="sm"
                          color="fg.muted"
                          wordBreak="break-word"
                        >
                          {email}
                        </Text>
                      </VStack>
                    </HStack>

                    <Box h="1px" bg="border" />

                    <Button
                      variant="ghost"
                      colorPalette="red"
                      justifyContent="flex-start"
                      size="sm"
                      onClick={() => void handleSignOut()}
                    >
                      <Icon as={IconLogout} boxSize={4} />
                      Sign out
                    </Button>
                  </VStack>
                </Popover.Body>
              </Popover.Content>
            </Popover.Positioner>
          </Portal>
        </Popover.Root>
      </HStack>
    </HStack>
  );
}
