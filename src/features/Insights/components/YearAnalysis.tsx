import React from "react";
import { useMutation } from "convex/react";
import useOfflineWrites from "@/shared/offline/useOfflineWrites";
import {
  Alert,
  Box,
  Button,
  HStack,
  Icon,
  Spinner,
  Stack,
  Text,
} from "@chakra-ui/react";
import { IconRefresh, IconSparkles } from "@tabler/icons-react";
import type { FunctionReturnType } from "convex/server";
import Panel, { PanelTitle } from "@/shared/components/Panel";
import { toaster } from "@/components/ui/toaster";
import { AiSummaryContent } from "@/features/CreditCard/components/AiSummary";
import { splitSections } from "../utils/insights";
import { api } from "../../../../convex/_generated/api";

export type SavedAnalysis = FunctionReturnType<
  typeof api.insights.getYearInsights
>["analysis"];

const TIMEOUT_MS = 5 * 60_000;

function AnalysisContent({ content }: { content: string }) {
  const [expanded, setExpanded] = React.useState(false);
  const sections = splitSections(content);
  const visible = expanded ? sections : sections.slice(0, 1);

  return (
    <Stack gap={3} align="flex-start">
      <Box
        lang="pt-BR"
        w="full"
        maxW={expanded ? undefined : "75ch"}
        columnCount={expanded ? { lg: 2 } : undefined}
        columnGap={10}
      >
        {visible.map((section, index) => (
          <Box key={index} breakInside="avoid" pb={expanded ? 5 : 0}>
            <AiSummaryContent summary={section} />
          </Box>
        ))}
      </Box>
      {sections.length > 1 && (
        <Button
          size="sm"
          variant="ghost"
          ms={-3}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show less" : "Read the full analysis"}
        </Button>
      )}
    </Stack>
  );
}

interface YearAnalysisProps {
  analysis: SavedAnalysis;
  request: { year: number; includeCardBills: boolean; offsetMinutes: number };
  disabled?: boolean;
}

export default function YearAnalysis({ analysis, request, disabled }: YearAnalysisProps) {
  const requestAnalysis = useMutation(api.insights.requestAnalysis);
  const { canWrite, guardWrite } = useOfflineWrites();
  const [sending, setSending] = React.useState(false);
  const [now, setNow] = React.useState(() => Date.now());

  const pending = analysis?.status === "processing";
  const requestedAt = analysis?.requestedAt;
  React.useEffect(() => {
    if (!pending || requestedAt === undefined) return;
    const timer = setTimeout(
      () => setNow(Date.now()),
      Math.max(requestedAt + TIMEOUT_MS - Date.now(), 0) + 1000,
    );
    return () => clearTimeout(timer);
  }, [pending, requestedAt]);

  const timedOut = pending && requestedAt !== undefined && now - requestedAt >= TIMEOUT_MS;
  const processing = sending || (pending && !timedOut);
  const error = timedOut
    ? "The analysis took too long. Please try again."
    : analysis?.status === "failed"
      ? (analysis.errorMessage ?? "Could not generate the analysis.")
      : undefined;

  const generate = async () => {
    if (!guardWrite()) return;
    setSending(true);
    try {
      await requestAnalysis(request);
      setNow(Date.now());
    } catch (cause) {
      toaster.create({
        type: "error",
        title: "Could not start the analysis",
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <Panel as="section" aria-label="AI analysis">
      <Stack gap={3}>
        <HStack justify="space-between" wrap="wrap" gap={3}>
          <Stack gap={0.5}>
            <HStack gap={2}>
              <Icon as={IconSparkles} boxSize={5} color="brand.fg" />
              <PanelTitle>AI analysis</PanelTitle>
            </HStack>
            {analysis?.generatedAt && (
              <Text fontSize="xs" color="fg.muted">
                Generated {new Date(analysis.generatedAt).toLocaleString()}
              </Text>
            )}
          </Stack>
          <Button
            size="sm"
            variant={analysis?.content ? "outline" : "solid"}
            onClick={generate}
            loading={processing}
            loadingText="Analyzing"
            disabled={disabled || !canWrite}
          >
            {analysis?.content ? <IconRefresh /> : <IconSparkles />}
            {analysis?.content ? "Generate again" : "Analyze with AI"}
          </Button>
        </HStack>

        {error && !processing && (
          <Alert.Root status="error">
            <Alert.Indicator />
            <Alert.Title>{error}</Alert.Title>
          </Alert.Root>
        )}
        {analysis?.isStale && !processing && (
          <Alert.Root status="warning">
            <Alert.Indicator />
            <Alert.Title>
              Your data changed since this analysis. Generate it again to update it.
            </Alert.Title>
          </Alert.Root>
        )}

        {processing ? (
          <HStack gap={2} color="fg.muted" fontSize="sm" role="status">
            <Spinner size="sm" />
            <Text>Gemini is reviewing your bills and card spending for {request.year}.</Text>
          </HStack>
        ) : analysis?.content ? (
          <AnalysisContent content={analysis.content} />
        ) : (
          <Text fontSize="sm" color="fg.muted">
            Send the totals of your bills and credit card statements to Gemini for a
            written review of the year. Account and card numbers are not shared.
          </Text>
        )}
      </Stack>
    </Panel>
  );
}
