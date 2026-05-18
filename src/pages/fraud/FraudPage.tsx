import { useEffect, useState } from 'react'
import { DataTable } from '@/components/tables/DataTable'
import { SearchFilter } from '@/components/forms/SearchFilter'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { AnalyticsCard } from '@/components/cards/AnalyticsCard'
import { SlideOver } from '@/components/ui/SlideOver'
import { formatDate } from '@/lib/utils'
import { fraudApi } from '@/services/api'
import { normalizeFraudEvent, type FraudRecord } from '@/lib/liveData'
import { ShieldAlert, AlertTriangle, Eye, Ban } from 'lucide-react'

function RiskScoreBar({ score }: { score: number }) {
  const color = score >= 80 ? 'bg-red-500' : score >= 60 ? 'bg-amber-500' : 'bg-emerald-500'
  return (
    <div className="flex items-center gap-2">
      <div className="w-16 h-1.5 bg-surface-200 dark:bg-white/10 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${score}%` }} />
      </div>
      <span className={`text-xs font-bold ${score >= 80 ? 'text-red-600 dark:text-red-400' : score >= 60 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
        {score}
      </span>
    </div>
  )
}

export function FraudPage() {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [selectedEvent, setSelectedEvent] = useState<FraudRecord | null>(null)
  const [events, setEvents] = useState<FraudRecord[]>([])

  useEffect(() => {
    let isMounted = true
    fraudApi.getAll().then((res) => {
      if (!isMounted) return
      const data = Array.isArray(res.data) ? res.data.map(normalizeFraudEvent) : []
      setEvents(data)
    }).catch(() => {
      if (isMounted) setEvents([])
    })

    return () => {
      isMounted = false
    }
  }, [])

  const filteredData = events.filter((event) => {
    if (filters.status && event.status !== filters.status) return false
    if (filters.type && event.type !== filters.type) return false
    return true
  })

  const columns = [
    {
      key: 'event_id',
      label: 'Event ID',
      render: (item: FraudRecord) => (
        <span className="font-mono text-xs text-brand-600 dark:text-brand-400">{item.event_id}</span>
      ),
    },
    {
      key: 'type',
      label: 'Type',
      render: (item: FraudRecord) => (
        <span className="text-xs font-medium capitalize text-surface-700 dark:text-surface-300">{item.type.replace(/_/g, ' ')}</span>
      ),
    },
    {
      key: 'risk_score',
      label: 'Risk Score',
      sortable: true,
      render: (item: FraudRecord) => <RiskScoreBar score={item.risk_score} />,
    },
    {
      key: 'payment_id',
      label: 'Payment / Ref',
      render: (item: FraudRecord) => (
        <span className="font-mono text-xs text-surface-500">{item.payment_id || '—'}</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (item: FraudRecord) => <StatusBadge status={item.status} />,
    },
    {
      key: 'country',
      label: 'Country',
      render: (item: FraudRecord) => (
        <span className="text-xs font-mono text-surface-500">{item.country}</span>
      ),
    },
    {
      key: 'created_at',
      label: 'Date',
      sortable: true,
      render: (item: FraudRecord) => (
        <span className="text-xs text-surface-500 dark:text-surface-400">{formatDate(item.created_at)}</span>
      ),
    },
  ]

  const flaggedCount = events.filter((event) => event.status === 'flagged').length
  const blockedCount = events.filter((event) => event.status === 'blocked').length
  const reviewingCount = events.filter((event) => event.status === 'reviewing').length
  const avgRisk = events.length > 0 ? Math.round(events.reduce((sum, event) => sum + event.risk_score, 0) / events.length) : 0

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="hidden lg:block">
        <h1 className="text-2xl font-bold text-surface-900 dark:text-white">Fraud Monitoring</h1>
        <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">
          Monitor suspicious activity and manage fraud alerts
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <AnalyticsCard
          title="Flagged"
          value={flaggedCount.toString()}
          icon={<AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />}
          iconBg="bg-amber-50 dark:bg-amber-500/10"
        />
        <AnalyticsCard
          title="Blocked"
          value={blockedCount.toString()}
          icon={<Ban className="w-5 h-5 text-red-600 dark:text-red-400" />}
          iconBg="bg-red-50 dark:bg-red-500/10"
        />
        <AnalyticsCard
          title="Under Review"
          value={reviewingCount.toString()}
          icon={<Eye className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
          iconBg="bg-blue-50 dark:bg-blue-500/10"
        />
        <AnalyticsCard
          title="Avg Risk Score"
          value={avgRisk.toString()}
          icon={<ShieldAlert className="w-5 h-5 text-surface-600 dark:text-surface-400" />}
          iconBg="bg-surface-100 dark:bg-white/5"
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div />
        <SearchFilter
          filters={[
            {
              key: 'status',
              label: 'All Statuses',
              options: [
                { value: 'flagged', label: 'Flagged' },
                { value: 'blocked', label: 'Blocked' },
                { value: 'resolved', label: 'Resolved' },
              ],
            },
            {
              key: 'type',
              label: 'All Types',
              options: Array.from(new Set(events.map((event) => event.type))).map((type) => ({
                value: type,
                label: type.replace(/_/g, ' '),
              })),
            },
          ]}
          values={filters}
          onChange={(key, value) => setFilters((prev) => ({ ...prev, [key]: value }))}
        />
      </div>

      <DataTable
        columns={columns as any}
        data={filteredData as any}
        searchKey="event_id"
        searchPlaceholder="Search by event ID..."
        pageSize={10}
        onRowClick={(item: any) => setSelectedEvent(item)}
      />

      <SlideOver
        isOpen={!!selectedEvent}
        onClose={() => setSelectedEvent(null)}
        title="Fraud Event Details"
      >
        {selectedEvent && (
          <div className="space-y-6">
            <div className="glass-card p-4 border-l-4 border-red-500">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold capitalize text-surface-900 dark:text-white">
                  {selectedEvent.type.replace(/_/g, ' ')}
                </span>
                <StatusBadge status={selectedEvent.status} />
              </div>
              <p className="text-sm text-surface-500 dark:text-surface-400 mt-2">
                {selectedEvent.description}
              </p>
              <div className="mt-4 pt-4 border-t border-surface-200 dark:border-white/10">
                <p className="text-xs text-surface-500 mb-1">Risk Score</p>
                <RiskScoreBar score={selectedEvent.risk_score} />
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-surface-900 dark:text-white tracking-wider">
                Event Details
              </h3>
              <div className="bg-surface-50 dark:bg-white/5 rounded-xl p-4 space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-surface-500">Event ID</span>
                  <span className="text-sm font-mono text-surface-900 dark:text-white">
                    {selectedEvent.event_id}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-surface-500">Detected At</span>
                  <span className="text-sm text-surface-900 dark:text-white">
                    {formatDate(selectedEvent.created_at)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </SlideOver>
    </div>
  )
}
