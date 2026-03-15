import { useState, useMemo } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type RowSelectionState,
  type FilterFn,
  type PaginationState,
} from '@tanstack/react-table'
import { ArrowUpDown, ArrowUp, ArrowDown, Search, Pencil, Trash2, Plus } from 'lucide-react'
import { useDeleteRecord, useBulkDeleteRecords } from '@/hooks/useRecords'
import { RecordBadge } from './RecordBadge'
import { RecordFormDialog } from './RecordFormDialog'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import type { DnsRecord, RecordType } from '@/types/dns'
import { ALL_RECORD_TYPES, formatTTL, truncateContent } from '@/utils/recordHelpers'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

const globalFilterFn: FilterFn<DnsRecord> = (row, _columnId, filterValue) => {
  const q = (filterValue as string).toLowerCase()
  return (
    row.original.name.toLowerCase().includes(q) ||
    row.original.content.toLowerCase().includes(q) ||
    row.original.type.toLowerCase().includes(q)
  )
}

function SortableHeader({
  label,
  isSorted,
  onSort,
}: {
  label: string
  isSorted: false | 'asc' | 'desc'
  onSort: () => void
}) {
  return (
    <button
      className="inline-flex items-center gap-1 hover:text-foreground text-muted-foreground"
      onClick={onSort}
    >
      {label}
      {isSorted === 'asc' ? (
        <ArrowUp className="h-3 w-3" />
      ) : isSorted === 'desc' ? (
        <ArrowDown className="h-3 w-3" />
      ) : (
        <ArrowUpDown className="h-3 w-3" />
      )}
    </button>
  )
}

function RecordActionsCell({
  record,
  zoneId,
  zoneName,
}: {
  record: DnsRecord
  zoneId: string
  zoneName: string
}) {
  const [deleteOpen, setDeleteOpen] = useState(false)
  const deleteMutation = useDeleteRecord(zoneId)

  return (
    <div className="flex items-center justify-end gap-1">
      <RecordFormDialog
        mode="edit"
        zoneId={zoneId}
        zoneName={zoneName}
        record={record}
        trigger={
          <Tooltip>
            <TooltipTrigger render={
              <Button variant="ghost" size="icon" className="h-7 w-7">
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            } />
            <TooltipContent>Edit record</TooltipContent>
          </Tooltip>
        }
      />
      <Tooltip>
        <TooltipTrigger render={
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-destructive hover:text-destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        } />
        <TooltipContent>Delete record</TooltipContent>
      </Tooltip>
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Record"
        description={`Delete the ${record.type} record "${record.name}"? This cannot be undone.`}
        confirmLabel="Delete Record"
        onConfirm={() => {
          deleteMutation.mutate(record.id)
          setDeleteOpen(false)
        }}
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}

interface RecordsTableProps {
  records: DnsRecord[]
  zoneId: string
  zoneName: string
}

export function RecordsTable({ records, zoneId, zoneName }: RecordsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState<RecordType | 'ALL'>('ALL')
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 25,
  })
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)

  const bulkDeleteMutation = useBulkDeleteRecords(zoneId)

  const filteredByType = useMemo(
    () =>
      typeFilter === 'ALL'
        ? records
        : records.filter((r) => r.type === typeFilter),
    [records, typeFilter]
  )

  const columns = useMemo<ColumnDef<DnsRecord>[]>(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllPageRowsSelected()}
            onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
            aria-label="Select all"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(v) => row.toggleSelected(!!v)}
            aria-label="Select row"
          />
        ),
        enableSorting: false,
      },
      {
        accessorKey: 'type',
        header: 'Type',
        cell: ({ getValue }) => <RecordBadge type={getValue<RecordType>()} />,
        enableSorting: false,
      },
      {
        accessorKey: 'name',
        header: ({ column }) => (
          <SortableHeader
            label="Name"
            isSorted={column.getIsSorted()}
            onSort={() => column.toggleSorting()}
          />
        ),
      },
      {
        accessorKey: 'content',
        header: 'Content',
        cell: ({ getValue }) => (
          <span
            className="font-mono text-xs truncate block max-w-[250px]"
            title={getValue<string>()}
          >
            {truncateContent(getValue<string>())}
          </span>
        ),
      },
      {
        accessorKey: 'ttl',
        header: ({ column }) => (
          <SortableHeader
            label="TTL"
            isSorted={column.getIsSorted()}
            onSort={() => column.toggleSorting()}
          />
        ),
        cell: ({ getValue }) => (
          <span className="text-muted-foreground text-xs">
            {formatTTL(getValue<number>())}
          </span>
        ),
      },
      {
        accessorKey: 'prio',
        header: 'Prio',
        cell: ({ getValue }) => {
          const v = getValue<number | undefined>()
          return v !== undefined ? (
            <span className="text-xs">{v}</span>
          ) : (
            <span className="text-muted-foreground text-xs">—</span>
          )
        },
      },
      {
        id: 'actions',
        cell: ({ row }) => (
          <RecordActionsCell
            record={row.original}
            zoneId={zoneId}
            zoneName={zoneName}
          />
        ),
      },
    ],
    [zoneId, zoneName]
  )

  const table = useReactTable({
    data: filteredByType,
    columns,
    state: { sorting, globalFilter, rowSelection, pagination },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: setRowSelection,
    onPaginationChange: setPagination,
    globalFilterFn,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    enableRowSelection: true,
  })

  const selectedIds = table
    .getSelectedRowModel()
    .rows.map((row) => row.original.id)

  const handleBulkDelete = () => {
    bulkDeleteMutation.mutate(selectedIds)
    setRowSelection({})
    setBulkDeleteOpen(false)
  }

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search records…"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            className="pl-8 h-8 w-52"
          />
        </div>

        <Select
          value={typeFilter}
          onValueChange={(v) => setTypeFilter(v as RecordType | 'ALL')}
        >
          <SelectTrigger className="h-8 w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All types</SelectItem>
            {ALL_RECORD_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <span className="text-sm text-muted-foreground ml-auto">
          {table.getFilteredRowModel().rows.length} records
        </span>

        <RecordFormDialog
          mode="create"
          zoneId={zoneId}
          zoneName={zoneName}
          trigger={
            <Tooltip>
              <TooltipTrigger render={
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-1" />
                  Add Record
                </Button>
              } />
              <TooltipContent>Create a new DNS record</TooltipContent>
            </Tooltip>
          }
        />
      </div>

      {/* Bulk action bar */}
      {selectedIds.length > 0 && (
        <div className="flex items-center gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-2">
          <span className="text-sm font-medium">
            {selectedIds.length} record(s) selected
          </span>
          <Tooltip>
            <TooltipTrigger render={
              <Button
                size="sm"
                variant="destructive"
                onClick={() => setBulkDeleteOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5 mr-1" />
                Delete Selected
              </Button>
            } />
            <TooltipContent>Delete all selected records</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger render={
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setRowSelection({})}
                className="ml-auto"
              >
                Clear
              </Button>
            } />
            <TooltipContent>Clear selection</TooltipContent>
          </Tooltip>
        </div>
      )}

      {/* Table */}
      <div className="rounded-md border overflow-hidden overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    className="text-left px-3 py-2.5 font-medium whitespace-nowrap"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="text-center py-10 text-muted-foreground text-sm"
                >
                  No records match your search
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className={cn(
                    'border-t hover:bg-muted/20 transition-colors',
                    row.getIsSelected() && 'bg-muted/30',
                    row.original.disabled && 'opacity-50'
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3 py-2.5">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Rows per page:</span>
          <Select
            value={String(pagination.pageSize)}
            onValueChange={(v) =>
              setPagination((p) => ({ ...p, pageSize: Number(v), pageIndex: 0 }))
            }
          >
            <SelectTrigger className="h-7 w-16">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[10, 25, 50, 100].map((s) => (
                <SelectItem key={s} value={String(s)}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">
            Page {table.getState().pagination.pageIndex + 1} of{' '}
            {table.getPageCount()}
          </span>
          <Tooltip>
            <TooltipTrigger render={
              <Button
                variant="outline"
                size="sm"
                className="h-7"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                ‹
              </Button>
            } />
            <TooltipContent>Previous page</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger render={
              <Button
                variant="outline"
                size="sm"
                className="h-7"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                ›
              </Button>
            } />
            <TooltipContent>Next page</TooltipContent>
          </Tooltip>
        </div>
      </div>

      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title="Delete Selected Records"
        description={`Permanently delete ${selectedIds.length} record(s)? This cannot be undone.`}
        confirmLabel={`Delete ${selectedIds.length} Records`}
        onConfirm={handleBulkDelete}
        isLoading={bulkDeleteMutation.isPending}
      />
    </div>
  )
}
