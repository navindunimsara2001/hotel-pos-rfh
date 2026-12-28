import type { UseQueryResult } from "@components/hooks/use-query";
import { Button } from "@components/ui/button";
import { Input } from "@components/ui/input";
import { Label } from "@components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@components/ui/select";
import { Skeleton } from "@components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@components/ui/table";
import { SortOrder } from "@types";
import { cn } from "cn";
import { ArrowUpDown, ChevronLeft, ChevronRight, Loader2, Plus, Search } from "lucide-react";
import * as React from "react";

export interface DataTableProps<T> {
	columns: ColumnDef<T>[];
	isLoading?: boolean;
	rowActions?: RowAction<T>[];
	query: UseQueryResult<T>;
	addActions?: Array<{
		label?: string;
		onAdd: () => void;
	}>;
}

export interface ColumnDef<T> {
	key: string;
	header: string;
	sortable?: boolean;
	cell: (row: T) => React.ReactNode;
	className?: string;
	headerClassName?: string;
}

export interface RowAction<T> {
	label: string;
	icon: React.FC;
	variant?: "default" | "destructive" | "outline" | "ghost";
	onClick: (row: T) => void;
	className?: string;
	hidden?: (row: T) => boolean;
}

const PAGE_SIZES = [10, 25, 50, 100];
const ROW_HEIGHT_PX = 48;
const ROW_HEIGHT = "h-12";

export function DataTable<T extends { id: string }>({
	columns,
	rowActions,
	addActions,
	query: data,
}: DataTableProps<T>) {
	const canGoBack = data.query.page > 1;
	const totalPages = Math.max(1, Math.ceil(data.total / data.query.limit));
	const canGoForward = data.query.page < totalPages;
	const isLoading = data.loading;
	const error = data.error;

	const paddingCount = Math.max(0, 10 - data.items.length);
	const totalCols = columns.length + (rowActions ? 1 : 0);

	let tableBody: React.ReactNode;
	if (isLoading) {
		tableBody = (
			<>
				{Array.from({ length: 10 }).map((_, i) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: static placeholder row
					<TableRow key={`skeleton-${i}`} className={cn(ROW_HEIGHT, "hover:bg-transparent")}>
						{columns.map((column) => (
							<TableCell key={column.key} className={cn("py-2", column.className)}>
								<Skeleton className="h-5 w-full" />
							</TableCell>
						))}
						{rowActions && (
							<TableCell className="py-2">
								<Skeleton className="h-7 w-16" />
							</TableCell>
						)}
					</TableRow>
				))}
			</>
		);
	} else if (error) {
		tableBody = (
			<TableRow className="border-none hover:bg-transparent" style={{ height: `${ROW_HEIGHT_PX * paddingCount}px` }}>
				<TableCell colSpan={totalCols} className="p-4 text-center text-destructive">
					<div className="text-base font-medium">An error occurred while loading data</div>
					<div className="mt-1 text-sm">{error}</div>
				</TableCell>
			</TableRow>
		);
	} else {
		tableBody = (
			<>
				{data.items.map((row) => (
					<TableRow key={row.id} className={ROW_HEIGHT}>
						{columns.map((column) => (
							<TableCell key={column.key} className={column.className}>
								{column.cell(row)}
							</TableCell>
						))}
						{rowActions && (
							<TableCell className="flex items-center gap-1">
								{rowActions
									.filter((action) => !action.hidden?.(row))
									.map((action) => (
										<Button
											key={action.label}
											variant={action.variant ?? "ghost"}
											onClick={() => action.onClick(row)}
											className={cn("h-fit gap-1 rounded-md px-2 py-1 text-xs tracking-tight", action.className)}
										>
											{action.label}
											<action.icon />
										</Button>
									))}
							</TableCell>
						)}
					</TableRow>
				))}

				{data.items.length !== 0 && paddingCount > 0 && (
					<TableRow
						className={"border-none hover:bg-transparent"}
						style={{ height: `${ROW_HEIGHT_PX * paddingCount}px` }}
					>
						<TableCell className="p-2" colSpan={totalCols} />
					</TableRow>
				)}

				{data.items.length === 0 && (
					<TableRow
						className={"border-none hover:bg-transparent"}
						style={{ height: `${ROW_HEIGHT_PX * paddingCount}px` }}
					>
						<TableCell colSpan={totalCols} className="text-center text-sm text-muted-foreground">
							No results found
						</TableCell>
					</TableRow>
				)}
			</>
		);
	}

	return (
		<div className="space-y-4">
			{/* Toolbar */}
			<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-border bg-card px-4 py-3">
				<div className="flex items-center gap-2">
					{addActions?.map((action, i) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: add actions are static
						<Button key={i} variant="orange" size="default" onClick={action.onAdd}>
							<Plus />
							{action.label ?? "Add New"}
						</Button>
					))}
				</div>

				<div className="flex flex-wrap items-center gap-3">
					<div className="relative flex items-center">
						<Search className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
						<Input
							type="search"
							placeholder="Search..."
							onChange={(e) => data.setSearch(e.target.value)}
							className="w-60 pl-9 sm:w-72"
						/>
					</div>

					<div className="flex items-center gap-2">
						<Label htmlFor="page-size" className="text-muted-foreground">
							Rows
						</Label>
						<Select
							value={data.query.limit.toString()}
							onValueChange={(value) => {
								data.updateQuery({ limit: Number(value), page: 1 });
							}}
						>
							<SelectTrigger id="page-size" className="w-20">
								<SelectValue placeholder={data.query.limit.toString()} />
							</SelectTrigger>
							<SelectContent>
								{PAGE_SIZES.map((size) => (
									<SelectItem key={size.toString()} value={size.toString()}>
										{size}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
				</div>
			</div>

			{/* Table */}
			<div className="relative overflow-hidden rounded-xl border border-teal-border bg-card">
				<Table>
					<TableHeader className="bg-primary/[0.04]">
						<tr>
							{columns.map((column) => (
								<TableHead
									key={column.key}
									className={cn(
										"transition-colors select-none",
										column.sortable && "cursor-pointer hover:text-primary",
										data.query.sortBy === column.key && "text-primary",
										column.headerClassName,
									)}
									onClick={
										column.sortable
											? () => {
													const newOrder =
														data.query.sortBy === column.key && data.query.sortOrder === SortOrder.Asc
															? SortOrder.Desc
															: SortOrder.Asc;
													data.updateQuery({ sortBy: column.key, sortOrder: newOrder, page: 1 });
												}
											: undefined
									}
								>
									<div className="flex items-center gap-1.5">
										{column.header}
										{column.sortable && (
											<ArrowUpDown
												className={cn(
													"size-3.5",
													data.query.sortBy === column.key
														? data.query.sortOrder === SortOrder.Asc
															? "rotate-180 text-primary opacity-100"
															: "text-primary opacity-100"
														: "opacity-30",
												)}
											/>
										)}
									</div>
								</TableHead>
							))}
							{rowActions && <TableHead className="w-24 text-right">Actions</TableHead>}
						</tr>
					</TableHeader>
					<TableBody>{tableBody}</TableBody>
				</Table>
				{isLoading && (
					<div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-background/75">
						<Loader2 className="mb-2 size-8 animate-spin text-primary" />
						<p className="text-sm text-muted-foreground">Loading...</p>
					</div>
				)}
			</div>

			{/* Pagination */}
			<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-border bg-card px-4 py-3">
				<div className="text-sm text-muted-foreground">
					Showing{" "}
					<strong className="text-foreground">
						{data.total === 0 ? 0 : (data.query.page - 1) * data.query.limit + 1}
					</strong>{" "}
					to <strong className="text-foreground">{Math.min(data.query.page * data.query.limit, data.total)}</strong> of{" "}
					<strong className="text-foreground">{data.total.toLocaleString()}</strong> results
				</div>

				<div className="flex items-center gap-3">
					<span className="text-sm text-muted-foreground">
						Page {data.query.page} / {totalPages}
					</span>
					<div className="flex items-center gap-2">
						<Button
							variant="outline"
							size="icon-sm"
							aria-label="Previous page"
							disabled={!canGoBack}
							onClick={() => data.updateQuery({ page: data.query.page - 1 })}
						>
							<ChevronLeft />
						</Button>
						<Button
							variant="outline"
							size="icon-sm"
							aria-label="Next page"
							disabled={!canGoForward}
							onClick={() => data.updateQuery({ page: data.query.page + 1 })}
						>
							<ChevronRight />
						</Button>
					</div>
				</div>
			</div>
		</div>
	);
}
