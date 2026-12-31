import { useQuery } from "convex/react";
import type {
  FunctionArgs,
  FunctionReference,
  FunctionReturnType,
} from "convex/server";
import { getQueryFunctionName } from "@/shared/offline/queryName";
import useQuerySnapshot from "@/shared/offline/useQuerySnapshot";

export default function useCachedQuery<Query extends FunctionReference<"query">>(
  query: Query,
  args: FunctionArgs<Query> | "skip" = {} as FunctionArgs<Query>,
): FunctionReturnType<Query> | undefined {
  const live: FunctionReturnType<Query> | undefined = useQuery(
    query,
    args as FunctionArgs<Query> | "skip",
  );
  const skip = args === "skip";
  const snapshot = useQuerySnapshot<FunctionReturnType<Query>>(
    skip ? null : getQueryFunctionName(query),
    args,
    live,
  );

  if (skip) return undefined;
  return live !== undefined ? live : snapshot;
}
