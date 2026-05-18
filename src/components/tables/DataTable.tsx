import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { Search, ChevronLeft, ChevronRight, LayoutList, Table as TableIcon } from 'lucide-react'

interface Column<T> {
  key: string
  label: string
  render?: (item: T) => React.ReactNode
  sortable?: boolean
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  searchKey?: string
  searchPlaceholder?: string
  pageSize?: number
  className?: string
  onRowClick?: (item: T) => void
  mobileCardRender?: (item: T) => React.ReactNode
}

export function DataTable<T extends Record<string, unknown>>({
  columns,
  data,
  searchKey,
  searchPlaceholder = 'Search...',
  pageSize = 10,
  className,
  onRowClick,
  mobileCardRender,
}: DataTableProps<T>) {
  const [search, setSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table')

  const filtered = data.filter((item) => {
    if (!search || !searchKey) return true
    const val = String(item[searchKey] || '').toLowerCase()
    return val.includes(search.toLowerCase())
  })

  const sorted = [...filtered].sort((a, b) => {
    if (!sortKey) return 0
    const aVal = String(a[sortKey] || '')
    const bVal = String(b[sortKey] || '')
    return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal)
  })

  const totalPages = Math.ceil(sorted.length / pageSize)
  const paginated = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  useEffect(() => {
    const nextTotalPages = Math.max(1, Math.ceil(sorted.length / pageSize))
    if (currentPage > nextTotalPages) {
      setCurrentPage(nextTotalPages)
    }
  }, [currentPage, pageSize, sorted.length])

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  return (
    <div className={cn('glass-card overflow-hidden', className)}>
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between p-4 border-b border-surface-200 dark:border-white/10 gap-4">
        {searchKey && (
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setCurrentPage(1) }}
              placeholder={searchPlaceholder}
              className="w-full pl-9 pr-4 py-2.5 text-sm rounded-xl border border-surface-200 dark:border-white/10 bg-white dark:bg-white/5 text-surface-900 dark:text-white placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all shadow-sm"
            />
          </div>
        )}
        
        {/* View Switcher for Mobile */}
        <div className="flex items-center gap-1 bg-surface-100 dark:bg-white/5 p-1 rounded-xl sm:hidden">
           <button 
             onClick={() => setViewMode('table')}
             className={cn('flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2', 
               viewMode === 'table' ? 'bg-white dark:bg-white/10 shadow-sm text-brand-500' : 'text-surface-500'
             )}
           >
              <TableIcon className="w-3.5 h-3.5" /> Table
           </button>
           <button 
             onClick={() => setViewMode('cards')}
             className={cn('flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2', 
               viewMode === 'cards' ? 'bg-white dark:bg-white/10 shadow-sm text-brand-500' : 'text-surface-500'
             )}
           >
              <LayoutList className="w-3.5 h-3.5" /> Cards
           </button>
        </div>
      </div>

      {/* Desktop/Table View */}
      <div className={cn('overflow-x-auto', viewMode === 'cards' ? 'hidden sm:block' : 'block')}>
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => col.sortable && handleSort(col.key)}
                  className={cn(col.sortable && 'cursor-pointer select-none hover:text-surface-700 dark:hover:text-surface-200')}
                >
                  <div className="flex items-center gap-1">
                    {col.label}
                    {col.sortable && sortKey === col.key && (
                      <span className="text-brand-500">{sortDir === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="text-center py-20 text-surface-400">
                  <Search className="w-10 h-10 mx-auto mb-3 opacity-20" />
                  <p className="font-medium">No records found matching your search</p>
                </td>
              </tr>
            ) : (
              paginated.map((item, idx) => (
                <tr
                  key={(item.link_id || item.id || item._id || idx) as any}
                  onClick={() => onRowClick?.(item)}
                  className={cn(onRowClick && 'cursor-pointer')}
                >
                  {columns.map((col) => (
                    <td key={col.key}>
                      {col.render ? col.render(item) : String(item[col.key] ?? '')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Card View */}
      <div className={cn('p-4 space-y-4 sm:hidden', viewMode === 'table' ? 'hidden' : 'block')}>
         {paginated.length === 0 ? (
            <div className="text-center py-10 text-surface-500">
               No results found
            </div>
         ) : (
            paginated.map((item, idx) => (
               <div 
                 key={idx} 
                 onClick={() => onRowClick?.(item)}
                 className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 active:bg-white/5 transition-colors"
               >
                   {mobileCardRender ? mobileCardRender(item) : (
                    <div className="space-y-4">
                       <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                          {columns.filter(c => c.key !== 'actions').map((col, cIdx) => (
                             <div key={col.key} className={cn("flex flex-col gap-1", (col.key === 'title' || col.key === 'payment_id' || col.key === 'link_id' || cIdx === 0) ? "col-span-2" : "col-span-1")}>
                                <span className="text-[9px] font-black tracking-[0.1em] text-surface-500/80">{col.label}</span>
                                <div className="text-sm font-bold text-white/90">
                                   {col.render ? col.render(item) : String(item[col.key] ?? '')}
                                </div>
                             </div>
                          ))}
                       </div>
                       {columns.find(c => c.key === 'actions') && (
                          <div className="pt-4 mt-2 border-t border-white/5 flex items-center justify-end">
                             {columns.find(c => c.key === 'actions')?.render?.(item)}
                          </div>
                       )}
                    </div>
                  )}
               </div>
            ))
         )}
      </div>

      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-surface-200 dark:border-white/10 gap-4">
          <p className="text-xs text-surface-500 dark:text-surface-400 font-medium">
            Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, sorted.length)} of {sorted.length}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-2 rounded-xl hover:bg-surface-100 dark:hover:bg-white/5 border border-surface-200 dark:border-white/5 disabled:opacity-20 disabled:cursor-not-allowed transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let page: number
                if (totalPages <= 5) {
                  page = i + 1
                } else if (currentPage <= 3) {
                  page = i + 1
                } else if (currentPage >= totalPages - 2) {
                  page = totalPages - 4 + i
                } else {
                  page = currentPage - 2 + i
                }
                return (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={cn(
                      'w-9 h-9 rounded-xl text-xs font-black transition-all border',
                      currentPage === page
                        ? 'bg-brand-600 text-white border-brand-500 shadow-lg shadow-brand-500/20'
                        : 'text-surface-600 dark:text-surface-400 hover:bg-surface-100 dark:hover:bg-white/5 border-transparent'
                    )}
                  >
                    {page}
                  </button>
                )
              })}
            </div>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-2 rounded-xl hover:bg-surface-100 dark:hover:bg-white/5 border border-surface-200 dark:border-white/5 disabled:opacity-20 disabled:cursor-not-allowed transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
