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
	addAction?: {
		label?: string;
		onAdd: () => void;
	};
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
}

const PAGE_SIZES = [10, 25, 50, 100];
const ROW_HEIGHT_PX = 40;
const ROW_HEIGHT = "h-[40px]";

export function DataTable<T extends { id: string }>({
	columns,
	rowActions,
	addAction,
	query: data,
}: DataTableProps<T>) {
	const canGoBack = data.query.page > 1;
	const totalPages = Math.ceil(data.total / data.query.limit);
	const canGoForward = data.query.page < totalPages;
	const isLoading = data.loading;
	const error = data.error;

	const paddingCount = Math.max(0, Math.max(0, 10 - data.items.length));
	const totalCols = columns.length + (rowActions ? 1 : 0);

	let tableBody: React.ReactNode;
	if (isLoading) {
		tableBody = (
			<>
				{Array.from({ length: 10 }).map((_, i) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: static placeholder row
					<TableRow key={`skeleton-${i}`} className={cn(ROW_HEIGHT, "hover:bg-background")}>
						{columns.map((column) => (
							<TableCell key={column.key} className={cn("p-2", column.className)}>
								<Skeleton className="h-5 w-full" />
							</TableCell>
						))}
						{rowActions && (
							<TableCell className="flex items-center gap-2 p-2">
								<Skeleton className="h-6 w-16" />
							</TableCell>
						)}
					</TableRow>
				))}
			</>
		);
	} else if (error) {
		tableBody = (
			<TableRow className={"border-none hover:bg-background"} style={{ height: `${ROW_HEIGHT_PX * paddingCount}px` }}>
				<TableCell colSpan={totalCols} className="p-4 text-center text-destructive">
					<div className="text-lg">An error occurred while loading data</div>
					{error}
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
							<TableCell className="flex items-center gap-2">
								{rowActions.map((action) => (
									<Button
										key={action.label}
										variant={action.variant ?? "ghost"}
										onClick={() => action.onClick(row)}
										className={cn("p-1", action.className)}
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
						<TableCell colSpan={totalCols} className="text-center text-muted-foreground">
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
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div className="flex items-center gap-2">
					{addAction && (
						<Button variant="outline" size="sm" onClick={addAction.onAdd}>
							<Plus className="mr-2 h-4 w-4" />
							{addAction.label ?? "Add New"}
						</Button>
					)}
				</div>

				<div className="flex items-center gap-4">
					<div className="flex items-center gap-2">
						<Search className="h-4 w-4" />
						<Input
							type="search"
							placeholder="Search..."
							onChange={(e) => data.setQuery(e.target.value)}
							className="w-64"
						/>
					</div>

					<div className="flex items-center gap-2">
						<Label htmlFor="page-size">Rows per page</Label>
						<Select
							value={data.query.limit.toString()}
							onValueChange={(value) => {
								data.updateQuery({ limit: Number(value), page: 1 });
							}}
						>
							<SelectTrigger className="w-20">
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
			<div className="relative overflow-hidden rounded-md border">
				<Table>
					<TableHeader>
						<tr>
							{columns.map((column) => (
								<TableHead
									key={column.key}
									className={cn(
										"cursor-pointer select-none hover:bg-muted",
										column.sortable && "hover:bg-muted",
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
									<div className="flex items-center gap-1">
										{column.header}
										{column.sortable && (
											<ArrowUpDown
												className={cn(
													"h-4 w-4 opacity-50",
													data.query.sortBy === column.key
														? data.query.sortOrder === SortOrder.Asc
															? "rotate-180"
															: ""
														: "opacity-20",
												)}
											/>
										)}
									</div>
								</TableHead>
							))}
							{rowActions && <TableHead className="w-24" />}
						</tr>
					</TableHeader>
					<TableBody>{tableBody}</TableBody>
				</Table>
				{isLoading && (
					<div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-background/80">
						<Loader2 className="mb-2 h-8 w-8 animate-spin" />
						<p className="text-sm text-muted-foreground">Loading...</p>
					</div>
				)}
			</div>

			{/* Pagination */}
			<div className="flex items-center justify-between">
				<div className="flex items-center gap-2 text-xs text-muted-foreground">
					Showing <strong>{((data.query.page - 1) * data.query.limit + 1).toLocaleString()}</strong> to{" "}
					<strong>{Math.min(data.query.page * data.query.limit, data.total).toLocaleString()}</strong> of{" "}
					<strong>{data.total.toLocaleString()}</strong> results
				</div>

				<div className="flex items-center gap-2">
					<Button
						variant="outline"
						size="sm"
						disabled={!canGoBack}
						onClick={() => data.updateQuery({ page: data.query.page - 1 })}
					>
						<ChevronLeft className="h-4 w-4" />
					</Button>
					<Button
						variant="outline"
						size="sm"
						disabled={!canGoForward}
						onClick={() => data.updateQuery({ page: data.query.page + 1 })}
					>
						<ChevronRight className="h-4 w-4" />
					</Button>
				</div>
			</div>
		</div>
	);
}
