import * as React from "react"
import { useDebouncedCallback } from '@tanstack/react-pacer'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@components/ui/table"
import { Button } from "@components/ui/button"
import { Input } from "@components/ui/input"
import { Label } from "@components/ui/label"
import { Select } from "@components/ui/select"
import {
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@components/ui/select"
import { cn } from "cn"
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
  Plus,
} from "lucide-react"
import type { Paginated, PaginationParams } from "@dto/paginated.dto"
import type { ActionError, SafeResult } from "astro:actions"
import { toast } from "sonner"

export interface DataTableProps<L, T> {
  columns: ColumnDef<T>[]
  initialData: T[]
  initialTotal: number
  loader: (params: L) => Promise<SafeResult<ActionError, Paginated<T>>>
  reloadKey?: number
  isLoading?: boolean
  rowActions?: RowAction<T>[]
  addAction?: {
    label?: string
    onAdd: () => void
  }
}

export interface ColumnDef<T> {
  key: string
  header: string
  sortable?: boolean
  cell: (row: T) => React.ReactNode
  className?: string
  headerClassName?: string
}

export interface RowAction<T> {
  label: string
  icon: React.FC
  variant?: "default" | "destructive" | "outline" | "ghost"
  onClick: (row: T) => void
  className?: string
}

const PAGE_SIZES = [10, 25, 50, 100]

export function DataTable<L extends PaginationParams, T extends {_id: object}>({
  columns,
  initialData,
  initialTotal,
  loader,
  reloadKey = 0,
  rowActions,
  addAction,
}: DataTableProps<L, T>) {
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(10)
  const [sortBy, setSortBy] = React.useState<string>(
    columns[0]?.key ?? "",
  )
  const [sortOrder, setSortOrder] = React.useState<"asc" | "desc">("asc")
  const [search, setSearch] = React.useState("")

  const [data, setData] = React.useState<T[]>(initialData)
  const [totalCount, setTotalCount] = React.useState(initialTotal)

  const canGoBack = page > 1
  const totalPages = Math.ceil(totalCount / pageSize)
  const canGoForward = page < totalPages

  const searchCallback = useDebouncedCallback(
    (query: string) => {
      setSearch(query)
      setPage(1)
    },
    { wait: 250 },
  )

  React.useEffect(() => {
    loader({ page, limit: pageSize, search, sortBy, sortOrder } as L).then((result) => {
      if (result.error) {
        toast.error(result.error.message)
        return { data: [], total: 0, page: 1, limit: 10, totalPages: 0 }
      }

      setData(result.data.data)
      setTotalCount(result.data.total)
    })
  }, [loader, reloadKey, page, pageSize, search, sortBy, sortOrder])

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
              onChange={(e) => searchCallback(e.target.value)}
              className="w-64"
            />
          </div>

          <div className="flex items-center gap-2">
            <Label htmlFor="page-size">Rows per page</Label>
            <Select
              value={pageSize.toString()}
              onValueChange={(value) => {
                setPageSize(Number(value))
                setPage(1)
              }}
            >
              <SelectTrigger className="w-20">
                <SelectValue placeholder={pageSize.toString()} />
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
      <div className="rounded-md border">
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
                            sortBy === column.key && sortOrder === "asc"
                              ? "desc"
                              : "asc"
                          setSortBy(column.key)
                          setSortOrder(newOrder)
                          setPage(1)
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
                          sortBy === column.key
                            ? sortOrder === "asc"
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
          <TableBody>
            {data.map((row) => (
              <TableRow key={row._id.toString()}>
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
                        size="icon-sm"
                        onClick={() => action.onClick(row)}
                        className={cn("p-1", action.className)}
                      >
                        <action.icon/>
                      </Button>
                    ))}
                  </TableCell>
                )}
              </TableRow>
            ))}
            {data.length === 0 && (
              <tr>
                <TableCell
                  colSpan={columns.length + (rowActions ? 1 : 0)}
                  className="h-24 text-center text-muted-foreground"
                >
                  No results found
                </TableCell>
              </tr>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          Showing <strong>{((page - 1) * pageSize + 1).toLocaleString()}</strong>{" "}
          to{" "}
          <strong>
            {Math.min(page * pageSize, totalCount).toLocaleString()}
          </strong>{" "}
          of <strong>{totalCount.toLocaleString()}</strong> results
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!canGoBack}
            onClick={() => setPage((prev) => prev - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!canGoForward}
            onClick={() => setPage((prev) => prev + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
