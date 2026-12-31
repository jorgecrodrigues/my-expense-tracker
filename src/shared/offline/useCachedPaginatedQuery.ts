import {
  usePaginatedQuery,
  type PaginatedQueryArgs,
  type PaginatedQueryReference,
} from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { getQueryFunctionName } from "@/shared/offline/queryName";
import useQuerySnapshot from "@/shared/offline/useQuerySnapshot";

export default function useCachedPaginatedQuery<
  Query extends PaginatedQueryReference,
>(
  query: Query,
  args: PaginatedQueryArgs<Query> | "skip",
  options: { initialNumItems: number },
) {
  const live = usePaginatedQuery(query, args, options);
  const skip = args === "skip";
  const isLoading = live.status === "LoadingFirstPage";
  const snapshot = useQuerySnapshot<FunctionReturnType<Query>["page"]>(
    skip ? null : getQueryFunctionName(query),
    skip
      ? "skip"
      : {
          ...(args as Record<string, unknown>),
          initialNumItems: options.initialNumItems,
        },
    isLoading ? undefined : live.results,
  );

  if (isLoading && snapshot !== undefined) {
    return {
      results: snapshot,
      status: "Exhausted" as const,
      isLoading: false,
      loadMore: () => undefined,
    };
  }

  return live;
}
