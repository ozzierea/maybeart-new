import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react'
import Checkbox from '../ui/Checkbox'
import Pagination from '../ui/Pagination'
import EmptyState from '../ui/EmptyState'
import { cn } from '../../utils/helpers'

const DataTable = ({
  columns,
  data,
  // Sorting
  sortConfig,
  onSort,
  // Selection
  selectable = false,
  selectedRows = [],
  onSelectAll,
  onSelectRow,
  isAllSelected,
  isSomeSelected,
  // Pagination
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  onItemsPerPageChange,
  // Empty state
  emptyIcon,
  emptyTitle = 'No data found',
  emptyDescription = 'There are no items to display',
  emptyAction,
  // Loading
  loading = false,
  // Row click
  onRowClick,
  // Styling
  className,
}) => {
  const getSortIcon = (columnKey) => {
    if (!sortConfig || sortConfig.key !== columnKey) {
      return <ArrowUpDown className="w-4 h-4 text-gray-500" />
    }
    return sortConfig.direction === 'asc' ? (
      <ArrowUp className="w-4 h-4 text-primary" />
    ) : (
      <ArrowDown className="w-4 h-4 text-primary" />
    )
  }

  if (!loading && data.length === 0) {
    return (
      <EmptyState
        icon={emptyIcon}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    )
  }

  return (
    <div className={className}>
      {/* Table */}
      <div className="overflow-x-auto overflow-y-visible">
        <table className="w-full table-auto">
          <thead>
            <tr className="border-b border-white/10">
              {selectable && (
                <th className="px-6 py-3 text-left">
                  <Checkbox
                    checked={isAllSelected}
                    indeterminate={isSomeSelected}
                    onChange={onSelectAll}
                  />
                </th>
              )}
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={cn(
                    'px-4 py-3 text-left text-sm font-medium text-gray-400',
                    column.sortable && 'cursor-pointer hover:text-white'
                  )}
                  onClick={() => column.sortable && onSort && onSort(column.key)}
                >
                  <div className="flex items-center gap-2">
                    {column.label}
                    {column.sortable && getSortIcon(column.key)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={`skeleton-${i}`} className="border-b border-white/5">
                  {selectable && (
                    <td className="px-6 py-4">
                      <div className="h-4 w-4 rounded bg-white/10 animate-pulse" />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-4">
                      <div className={cn(
                        'h-4 rounded bg-white/10 animate-pulse',
                        col.key === 'image' || col.key === 'avatar' ? 'w-10 h-10 rounded-lg' : 'w-3/4'
                      )} />
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              data.map((row, rowIndex) => (
                <tr
                  key={row.id || rowIndex}
                  onClick={() => onRowClick && onRowClick(row)}
                  className={cn(
                    'border-b border-white/5 table-row-hover',
                    selectedRows.includes(row.id) && 'bg-primary/5',
                    onRowClick && 'cursor-pointer'
                  )}
                >
                  {selectable && (
                    <td className="px-6 py-3">
                      <Checkbox
                        checked={selectedRows.includes(row.id)}
                        onChange={() => onSelectRow(row.id)}
                      />
                    </td>
                  )}
                  {columns.map((column) => (
                    <td key={column.key} className="px-4 py-3 text-sm text-white">
                      {column.render ? column.render(row[column.key], row) : row[column.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={onPageChange}
            onItemsPerPageChange={onItemsPerPageChange}
          />
        </div>
      )}
    </div>
  )
}

export default DataTable
