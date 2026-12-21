// Query options, mutations and invalidation for items. Written once: the demo
// and the product run this same file. Query keys live here and nowhere else.
import {
  infiniteQueryOptions,
  queryOptions,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { api } from "../../app/ports";
import type { CreateItem, Item, ItemListQuery, ItemPage } from "../../contract";
import { toast } from "../../design-system";

type ListFilters = Omit<ItemListQuery, "cursor">;

export const itemKeys = {
  all: ["items"] as const,
  lists: () => [...itemKeys.all, "list"] as const,
  list: (filters: ListFilters) => [...itemKeys.lists(), filters] as const,
  detail: (id: string) => [...itemKeys.all, "detail", id] as const,
  exportJob: (id: string) => ["exports", id] as const,
};

export const itemQueries = {
  list: (filters: ListFilters) =>
    infiniteQueryOptions({
      queryKey: itemKeys.list(filters),
      queryFn: ({ pageParam, signal }) =>
        api.items.list({ query: { ...filters, cursor: pageParam } }, signal),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (last) => last.nextCursor ?? undefined,
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: itemKeys.detail(id),
      queryFn: ({ signal }) => api.items.get({ params: { id } }, signal),
    }),
  exportJob: (id: string) =>
    queryOptions({
      queryKey: itemKeys.exportJob(id),
      queryFn: ({ signal }) => api.exports.get({ params: { id } }, signal),
      refetchInterval: (query) => {
        const status = query.state.data?.status;
        return status === "done" || status === "failed" ? false : 1000;
      },
    }),
};

export function useCreateItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateItem) => api.items.create({ body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: itemKeys.lists() }),
  });
}

type ListData = InfiniteData<ItemPage, string | undefined>;

/**
 * Optimistic delete: the row disappears at once and comes back if the server
 * says no. The rollback toast lives here, not in `mutate(..., { onError })`:
 * the row unmounts on the optimistic update, and per-call callbacks of an
 * unmounted component never run.
 */
export function useRemoveItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (item: Pick<Item, "id" | "name">) => api.items.remove({ params: { id: item.id } }),
    onMutate: async (item) => {
      await queryClient.cancelQueries({ queryKey: itemKeys.lists() });
      const snapshot = queryClient.getQueriesData<ListData>({ queryKey: itemKeys.lists() });
      queryClient.setQueriesData<ListData>({ queryKey: itemKeys.lists() }, (data) =>
        data
          ? {
              ...data,
              pages: data.pages.map((page) => ({
                ...page,
                items: page.items.filter((row) => row.id !== item.id),
                total: Math.max(0, page.total - 1),
              })),
            }
          : data,
      );
      return { snapshot };
    },
    onError: (_error, item, context) => {
      context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data));
      toast(`Couldn't delete "${item.name}". It has been restored.`);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: itemKeys.all }),
  });
}

export function useStartExport() {
  return useMutation({ mutationFn: () => api.exports.create({}) });
}
