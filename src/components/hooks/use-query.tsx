import type { ActionError, SafeResult } from "astro:actions";
import type { Paginated } from "@dto/paginated.dto";
import { useDebouncedCallback } from "@tanstack/react-pacer";
import { SortOrder } from "@types";
import deepEqual from "fast-deep-equal";
import { atom, useAtom } from "jotai";
import React, { useCallback } from "react";
import { toast } from "sonner";

const queryInvalidate = atom<Record<string, number>>({});

type UseQueryProps<T, L, Q> = {
	initial?: { data: T[]; count: number };
	initialPagination?: Partial<QueryPagination>;
	load: (params: L) => Promise<SafeResult<ActionError, Paginated<T>>>;
	query?: Q;
	key: string;
};

export type QueryState<T> = {
	items: T[];
	total: number;
	refetch: unknown;
	loading: boolean;
	error: string | undefined;
};
export type QueryPagination = { page: number; limit: number; sortBy: string; sortOrder: SortOrder };

export type UseQueryResult<T> = QueryState<T> & {
	setSearch: (v: string) => void;
	query: QueryPagination;
	updateQuery: (q: Partial<QueryPagination>) => void;
};

export const useQuery = <T, L, Q = undefined>({
	initial,
	initialPagination,
	query: loadQuery,
	load,
	key,
}: UseQueryProps<T, L, Q>): UseQueryResult<T> => {
	const [pagination, setPagination] = React.useState<QueryPagination>({
		page: initialPagination?.page ?? 1,
		limit: initialPagination?.limit ?? 10,
		sortBy: initialPagination?.sortBy ?? "",
		sortOrder: initialPagination?.sortOrder ?? SortOrder.Asc,
	});
	const [search, setSearch] = React.useState("");
	const [data, setData] = React.useState<QueryState<T>>({
		items: initial?.data ?? [],
		total: initial?.count ?? 0,
		refetch: -1,
		loading: false,
		error: undefined,
	});
	const [refetch, setRefetch] = useAtom(queryInvalidate);

	const refetchNo = refetch[key] ?? 0;

	const prevLoadQueryRef = React.useRef<Q | undefined>(loadQuery);

	const doRefetch = useCallback(() => {
		setRefetch({ ...refetch, [key]: (refetch[key] ?? 0) + 1 });
	}, [setRefetch, key, refetch]);

	const searchCallback = useDebouncedCallback(
		(query: string) => {
			setSearch(query);
			setPagination({ ...pagination, page: 1 });
			doRefetch();
		},
		{ wait: 250 },
	);

	// Reload when loadQuery actually changes, not merely when its reference changes.
	// useRef is seeded with the initial value so the first mount does not double-fetch.
	React.useEffect(() => {
		const prev = prevLoadQueryRef.current;
		prevLoadQueryRef.current = loadQuery;

		const changed = !deepEqual(prev, loadQuery);
		if (!changed) return;

		// Skip the initial load when initial data is already provided (server-rendered).
		if (refetchNo === 0 && initial) return;

		doRefetch();
	}, [loadQuery, doRefetch, refetchNo, initial]);

	// biome-ignore lint/correctness/useExhaustiveDependencies(load): suppress dependency load
	// biome-ignore lint/correctness/useExhaustiveDependencies(loadQuery): suppress dependency loadQuery
	// biome-ignore lint/correctness/useExhaustiveDependencies(initial): initial is intentionally not a dependency
	React.useEffect(() => {
		// Skip the initial load when initial data is already provided (server-rendered).
		// refetch starts at 0 and is only incremented by mutations, so refetch === 0 means first mount.
		if (refetchNo === 0 && initial) return;

		setData((prev) => ({ ...prev, loading: true, error: undefined }));

		const params = { ...loadQuery, ...pagination, search };
		if (!params.sortBy) {
			// @ts-expect-error can be undefined
			params.sortBy = undefined;
		}

		load(params as L)
			.then((result) => {
				if (result.error) {
					toast.error(result.error.message);
					setData({
						items: [],
						total: 0,
						refetch: -1,
						loading: false,
						error: result.error.message,
					});
				} else {
					setData({
						items: result.data.data,
						total: result.data.total,
						refetch: refetchNo,
						loading: false,
						error: undefined,
					});
				}
			})
			.catch((e) => {
				toast.error(e.message);
				setData({
					items: [],
					total: 0,
					refetch: -1,
					loading: false,
					error: e.message,
				});
			});
	}, [search, pagination, refetchNo]);

	const updateQuery = useCallback(
		(v: Partial<QueryPagination>) => {
			setPagination({ ...pagination, ...v });
			doRefetch();
		},
		[pagination, doRefetch],
	);

	return { ...data, setSearch: searchCallback, updateQuery, query: pagination };
};

/** Increment the invalidation counter for a query key so mounted useQuery hooks refetch. */
export const useInvalidateQuery = (key: string) => {
	const [refetch, setRefetch] = useAtom(queryInvalidate);
	return React.useCallback(() => {
		setRefetch({ ...refetch, [key]: (refetch[key] ?? 0) + 1 });
	}, [refetch, setRefetch, key]);
};

export type MutationProps<V> = {
	mutate: (params: V) => Promise<SafeResult<ActionError, unknown>>;
	onSuccess?: () => void;
	onError?: (err: unknown) => void;
	key: string;
};

export const useMutation = <V,>(props: MutationProps<V>) => {
	const [refetch, setRefetch] = useAtom(queryInvalidate);

	return useCallback(
		async (v: V) => {
			try {
				const result = await props.mutate(v);
				if (result.error) {
					if (props.onError) {
						props.onError(result.error);
					} else {
						toast.error(result.error.message);
						throw result.error.message;
					}
				} else {
					props.onSuccess?.call(null);
				}
			} catch (e) {
				if (props.onError) {
					props.onError(e);
				}
				throw e;
			} finally {
				setRefetch({ ...refetch, [props.key]: (refetch[props.key] ?? 1) + 1 });
			}
		},
		[props, refetch, setRefetch],
	);
};
