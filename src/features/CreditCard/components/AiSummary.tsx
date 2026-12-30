import { HStack, Icon, List, Stack, Text } from "@chakra-ui/react";
import { IconSparkles } from "@tabler/icons-react";
import Panel, { PanelTitle } from "@/shared/components/Panel";
import { parseSummary } from "../utils/summary";

export function AiSummaryContent({ summary }: { summary: string }) {
  const blocks = parseSummary(summary);
  return (
    <Stack gap={2} fontSize="sm">
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          return (
            <Text key={index} fontWeight="semibold" mt={index > 0 ? 2 : 0}>
              {block.text}
            </Text>
          );
        }
        if (block.type === "list") {
          return (
            <List.Root key={index} ps={5} gap={1}>
              {block.items.map((item, itemIndex) => (
                <List.Item key={itemIndex}>{item}</List.Item>
              ))}
            </List.Root>
          );
        }
        return <Text key={index}>{block.text}</Text>;
      })}
    </Stack>
  );
}

export default function AiSummary({ summary }: { summary?: string }) {
  const hasContent = summary ? parseSummary(summary).length > 0 : false;

  return (
    <Panel>
      <HStack gap={2} mb={3}>
        <Icon as={IconSparkles} boxSize={5} color="brand.fg" />
        <PanelTitle>AI analysis</PanelTitle>
      </HStack>
      {summary && hasContent ? (
        <AiSummaryContent summary={summary} />
      ) : (
        <Text fontSize="sm" color="fg.muted">
          The analysis is not available for this statement yet.
        </Text>
      )}
    </Panel>
  );
}
