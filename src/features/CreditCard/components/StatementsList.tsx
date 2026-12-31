import React from "react";
import { useMutation } from "convex/react";
import useCachedQuery from "@/shared/offline/useCachedQuery";
import useOfflineWrites from "@/shared/offline/useOfflineWrites";
import {
  Box,
  Button,
  ButtonGroup,
  HStack,
  Icon,
  IconButton,
  NativeSelect,
  Skeleton,
  Stack,
  Table,
  Text,
} from "@chakra-ui/react";
import {
  IconArrowDown,
  IconArrowUp,
  IconChevronLeft,
  IconChevronRight,
  IconRefresh,
  IconReportAnalytics,
} from "@tabler/icons-react";
import { useLocation } from "wouter";
import Panel, { PanelTitle } from "@/shared/components/Panel";
import LoadingRegion from "@/shared/components/skeletons/LoadingRegion";
import TableRowsSkeleton from "@/shared/components/skeletons/TableRowsSkeleton";
import TextSkeleton from "@/shared/components/skeletons/TextSkeleton";
import useIsMobile from "@/shared/hooks/useIsMobile";
import { toaster } from "@/components/ui/toaster";
import { api } from "../../../../convex/_generated/api";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import type {
  CreditCardStatementSortField,
  SortOrder,
} from "../../../../convex/lib/creditCardValidators";
import RemoveStatementDialog from "../modals/RemoveStatement";
import StatementStatusBadge from "./StatementStatusBadge";
import {
  formatCents,
  formatDay,
  formatReferenceMonth,
  issuerLabel,
} from "../utils/creditCard";

const PER_PAGE = 5;
const COLUMNS = 6;

type SortState = { key: CreditCardStatementSortField; direction: SortOrder };

const DEFAULT_SORT: SortState = { key: "uploadedAt", direction: "desc" };

const SORT_OPTIONS: { label: string; sort: SortState }[] = [
  { label: "Recently uploaded", sort: DEFAULT_SORT },
  {
    label: "Month (newest)",
    sort: { key: "referenceMonth", direction: "desc" },
  },
  {
    label: "Month (oldest)",
    sort: { key: "referenceMonth", direction: "asc" },
  },
  { label: "Due date (latest)", sort: { key: "dueDate", direction: "desc" } },
  { label: "Due date (earliest)", sort: { key: "dueDate", direction: "asc" } },
  {
    label: "Total (highest)",
    sort: { key: "totalAmountCents", direction: "desc" },
  },
  {
    label: "Total (lowest)",
    sort: { key: "totalAmountCents", direction: "asc" },
  },
  { label: "Issuer (A-Z)", sort: { key: "issuer", direction: "asc" } },
  { label: "Issuer (Z-A)", sort: { key: "issuer", direction: "desc" } },
];

const sortValue = ({ key, direction }: SortState) => `${key}-${direction}`;

function SortableHeader({
  label,
  sortKey,
  sort,
  onSort,
}: {
  label: string;
  sortKey: CreditCardStatementSortField;
  sort: SortState;
  onSort: (key: CreditCardStatementSortField) => void;
}) {
  const active = sort.key === sortKey;
  return (
    <Table.ColumnHeader
      aria-sort={
        active
          ? sort.direction === "asc"
            ? "ascending"
            : "descending"
          : "none"
      }
    >
      <Button
        size="xs"
        variant={active ? "subtle" : "ghost"}
        onClick={() => onSort(sortKey)}
        aria-label={`Sort by ${label}`}
      >
        {label}
        {active &&
          (sort.direction === "asc" ? (
            <IconArrowUp size={12} />
          ) : (
            <IconArrowDown size={12} />
          ))}
      </Button>
    </Table.ColumnHeader>
  );
}

function StatementActions({
  statement,
  onView,
  onRetry,
  canWrite,
}: {
  statement: Doc<"creditCardStatements">;
  onView: () => void;
  onRetry: () => void;
  canWrite: boolean;
}) {
  return (
    <HStack gap={1}>
      {statement.status === "completed" && (
        <IconButton
          aria-label="View report"
          title="View report"
          variant="ghost"
          size="sm"
          onClick={onView}
        >
          <IconReportAnalytics />
        </IconButton>
      )}
      {statement.status === "failed" && (
        <IconButton
          aria-label="Process again"
          title="Process again"
          variant="ghost"
          size="sm"
          onClick={onRetry}
          disabled={!canWrite}
        >
          <IconRefresh />
        </IconButton>
      )}
      <RemoveStatementDialog statement={statement} />
    </HStack>
  );
}

const LOADING_LABEL = "Loading statements";
const LOADING_ROWS = 3;

const actionsSkeleton = (
  <HStack gap={1}>
    <Skeleton boxSize={5} m={2} />
    <Skeleton boxSize={5} m={2} />
  </HStack>
);

function StatementCardsSkeleton() {
  return (
    <LoadingRegion label={LOADING_LABEL} gap={0}>
      {Array.from({ length: LOADING_ROWS }, (_, index) => (
        <Box
          key={index}
          py={3}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          _last={{ borderBottomWidth: 0 }}
        >
          <HStack justify="space-between" align="flex-start" gap={3}>
            <Stack gap={0.5} flex="1" minW={0}>
              <HStack gap={2}>
                <TextSkeleton fontSize="sm" width="5rem" />
                <Skeleton h={5} w="4.5rem" />
              </HStack>
              <TextSkeleton fontSize="xs" width="9rem" />
              <TextSkeleton fontSize="xs" width="11rem" />
            </Stack>
            <TextSkeleton fontSize="sm" width="5rem" />
          </HStack>
          <HStack justify="flex-end" mt={1}>
            {actionsSkeleton}
          </HStack>
        </Box>
      ))}
    </LoadingRegion>
  );
}

const formatTotal = (statement: Doc<"creditCardStatements">) =>
  statement.totalAmountCents !== undefined
    ? formatCents(statement.totalAmountCents)
    : "-";

export default function StatementsList() {
  const [, navigate] = useLocation();
  const isMobile = useIsMobile();
  const retryStatement = useMutation(api.creditCardStatements.retryStatement);
  const { canWrite, guardWrite } = useOfflineWrites();
  const [sort, setSort] = React.useState<SortState>(DEFAULT_SORT);
  // One cursor per visited page; the last one is the current page.
  const [cursors, setCursors] = React.useState<(string | null)[]>([null]);
  const pageIndex = cursors.length - 1;

  const sortArgs = { sortBy: sort.key, order: sort.direction };
  const currentPage = useCachedQuery(api.creditCardStatements.listStatements, {
    ...sortArgs,
    paginationOpts: { numItems: PER_PAGE, cursor: cursors[pageIndex] },
  });
  // Prefetched so "Next" is instant and disabled when the next page is empty,
  // which `isDone` alone does not guarantee.
  const nextPage = useCachedQuery(
    api.creditCardStatements.listStatements,
    currentPage && !currentPage.isDone
      ? {
          ...sortArgs,
          paginationOpts: {
            numItems: PER_PAGE,
            cursor: currentPage.continueCursor,
          },
        }
      : "skip",
  );

  const statements = currentPage?.page ?? [];
  const isLoading = currentPage === undefined;
  const hasPreviousPage = pageIndex > 0;
  const hasNextPage =
    !!currentPage && !currentPage.isDone && nextPage?.page.length !== 0;

  // Removing the last statement of the last page leaves it empty.
  if (currentPage?.page.length === 0 && hasPreviousPage) {
    setCursors(cursors.slice(0, -1));
  }

  const changeSort = (next: SortState) => {
    setSort(next);
    setCursors([null]);
  };

  const handleSort = (key: CreditCardStatementSortField) =>
    changeSort(
      sort.key === key
        ? { key, direction: sort.direction === "asc" ? "desc" : "asc" }
        : { key, direction: key === "issuer" ? "asc" : "desc" },
    );

  const goToNextPage = () => {
    if (currentPage && hasNextPage) {
      setCursors((prev) => [...prev, currentPage.continueCursor]);
    }
  };

  const goToPreviousPage = () => setCursors((prev) => prev.slice(0, -1));

  const handleRetry = async (statementId: Id<"creditCardStatements">) => {
    if (!guardWrite()) return;
    try {
      await retryStatement({ statementId });
    } catch (error) {
      toaster.create({
        type: "error",
        title: "Could not process the statement again",
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  const renderActions = (statement: Doc<"creditCardStatements">) => (
    <StatementActions
      statement={statement}
      onView={() => navigate(`/credit-card/statements/${statement._id}`)}
      onRetry={() => handleRetry(statement._id)}
      canWrite={canWrite}
    />
  );

  const emptyState = currentPage?.page.length === 0 && !hasPreviousPage && (
    <Stack align="center" gap={2} py={10} color="fg.muted" textAlign="center">
      <Icon as={IconReportAnalytics} boxSize={8} color="fg.subtle" />
      <Text fontSize="sm">
        No statements yet. Upload a Nubank or Inter PDF above.
      </Text>
    </Stack>
  );

  const header = (
    <HStack justify="space-between" gap={3} wrap="wrap">
      <PanelTitle>Statements</PanelTitle>
      <NativeSelect.Root size="sm" width="auto">
        <NativeSelect.Field
          aria-label="Sort statements"
          value={sortValue(sort)}
          onChange={(event: React.ChangeEvent<HTMLSelectElement>) => {
            const option = SORT_OPTIONS.find(
              (item) => sortValue(item.sort) === event.target.value,
            );
            if (option) changeSort(option.sort);
          }}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={sortValue(option.sort)} value={sortValue(option.sort)}>
              {option.label}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
    </HStack>
  );

  const pagination = (hasPreviousPage || hasNextPage) && (
    <HStack justify="space-between">
      <Text fontSize="sm" color="fg.muted">
        Page {pageIndex + 1}
      </Text>
      <ButtonGroup size="sm" variant="ghost" attached>
        <IconButton
          aria-label="Previous page"
          title="Previous page"
          disabled={!hasPreviousPage}
          onClick={goToPreviousPage}
        >
          <IconChevronLeft />
        </IconButton>
        <IconButton
          aria-label="Next page"
          title="Next page"
          disabled={!hasNextPage}
          onClick={goToNextPage}
        >
          <IconChevronRight />
        </IconButton>
      </ButtonGroup>
    </HStack>
  );

  if (isMobile) {
    return (
      <Panel>
        <Stack gap={3}>
          {header}
          {statements.length > 0 && (
            <Stack as="ul" aria-label="Statements" gap={0} listStyleType="none">
              {statements.map((statement) => (
                <Box
                  as="li"
                  key={statement._id}
                  py={3}
                  borderBottomWidth="1px"
                  borderColor="border.subtle"
                  _last={{ borderBottomWidth: 0 }}
                >
                  <HStack justify="space-between" align="flex-start" gap={3}>
                    <Stack gap={0.5} minW={0}>
                      <HStack gap={2} wrap="wrap">
                        <Text fontSize="sm" fontWeight="medium">
                          {formatReferenceMonth(statement.referenceMonth)}
                        </Text>
                        <StatementStatusBadge status={statement.status} />
                      </HStack>
                      <Text fontSize="xs" color="fg.muted">
                        {issuerLabel(statement.issuer)}
                        {statement.dueDate &&
                          ` · Due ${formatDay(statement.dueDate)}`}
                      </Text>
                      <Text fontSize="xs" color="fg.subtle" truncate>
                        {statement.filename}
                      </Text>
                    </Stack>
                    <Text
                      fontSize="sm"
                      fontWeight="semibold"
                      whiteSpace="nowrap"
                    >
                      {formatTotal(statement)}
                    </Text>
                  </HStack>
                  {statement.status === "failed" && statement.errorMessage && (
                    <Text fontSize="xs" color="fg.error" mt={2}>
                      {statement.errorMessage}
                    </Text>
                  )}
                  <HStack justify="flex-end" mt={1}>
                    {renderActions(statement)}
                  </HStack>
                </Box>
              ))}
            </Stack>
          )}
          {isLoading && <StatementCardsSkeleton />}
          {emptyState}
          {pagination}
        </Stack>
      </Panel>
    );
  }

  return (
    <Panel>
      <Stack gap={3}>
        {header}
        <Table.ScrollArea>
          <Table.Root size="sm">
            <Table.Header>
              <Table.Row>
                <SortableHeader
                  label="Statement"
                  sortKey="referenceMonth"
                  sort={sort}
                  onSort={handleSort}
                />
                <SortableHeader
                  label="Issuer"
                  sortKey="issuer"
                  sort={sort}
                  onSort={handleSort}
                />
                <SortableHeader
                  label="Due date"
                  sortKey="dueDate"
                  sort={sort}
                  onSort={handleSort}
                />
                <SortableHeader
                  label="Total"
                  sortKey="totalAmountCents"
                  sort={sort}
                  onSort={handleSort}
                />
                <Table.ColumnHeader>Status</Table.ColumnHeader>
                <Table.ColumnHeader w="1%">Actions</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {statements.map((statement) => (
                <Table.Row key={statement._id}>
                  <Table.Cell>
                    <Text fontWeight="medium">
                      {formatReferenceMonth(statement.referenceMonth)}
                    </Text>
                    <Text fontSize="xs" color="fg.muted" truncate maxW="xs">
                      {statement.filename}
                    </Text>
                  </Table.Cell>
                  <Table.Cell>{issuerLabel(statement.issuer)}</Table.Cell>
                  <Table.Cell color="fg.muted">
                    {formatDay(statement.dueDate)}
                  </Table.Cell>
                  <Table.Cell fontWeight="medium">
                    {formatTotal(statement)}
                  </Table.Cell>
                  <Table.Cell>
                    <StatementStatusBadge status={statement.status} />
                    {statement.status === "failed" &&
                      statement.errorMessage && (
                        <Text color="fg.error" mt={1} maxW="sm">
                          {statement.errorMessage}
                        </Text>
                      )}
                  </Table.Cell>
                  <Table.Cell>{renderActions(statement)}</Table.Cell>
                </Table.Row>
              ))}

              {isLoading && (
                <TableRowsSkeleton
                  label={LOADING_LABEL}
                  rows={LOADING_ROWS}
                  cells={[
                    <>
                      <TextSkeleton width="6rem" />
                      <TextSkeleton fontSize="xs" width="12rem" />
                    </>,
                    <TextSkeleton width="4rem" />,
                    <TextSkeleton width="5rem" />,
                    <TextSkeleton width="5.5rem" />,
                    <Skeleton h={5} w="4.5rem" />,
                    actionsSkeleton,
                  ]}
                />
              )}

              {emptyState && (
                <Table.Row>
                  <Table.Cell colSpan={COLUMNS}>{emptyState}</Table.Cell>
                </Table.Row>
              )}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
        {pagination}
      </Stack>
    </Panel>
  );
}
