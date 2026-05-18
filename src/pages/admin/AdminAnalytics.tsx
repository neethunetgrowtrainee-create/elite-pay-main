import { useEffect, useState, useMemo } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'
import { Line, Bar } from 'react-chartjs-2'
import { ChartWidget } from '@/components/charts/ChartWidget'
import { AnalyticsCard } from '@/components/cards/AnalyticsCard'
import { formatCurrency, formatNumber } from '@/lib/utils'
import { DollarSign, CheckCircle2, XCircle, Clock, Loader2 } from 'lucide-react'
import { adminApi } from '@/services/api'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
)

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: '#1a1a2e',
      titleFont: { size: 12, family: 'Inter' },
      bodyFont: { size: 11, family: 'Inter' },
      padding: 12,
      cornerRadius: 8,
      displayColors: false,
    },
  },
  scales: {
    x: { grid: { display: false }, ticks: { font: { size: 11, family: 'Inter' }, color: '#868e96' }, border: { display: false } },
    y: { grid: { color: 'rgba(134,142,150,0.1)' }, ticks: { font: { size: 11, family: 'Inter' }, color: '#868e96' }, border: { display: false } },
  },
}

export function AdminAnalytics() {
  const [payments, setPayments] = useState<any[]>([])
  const [dailyStats, setDailyStats] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    setLoading(true)
    Promise.all([
      adminApi.listTransactions({ limit: 1000 }).then((res) => (Array.isArray(res.data) ? res.data : [])),
      adminApi.getAnalytics().then((res: any) => res.data || []),
    ]).then(([paymentRows, statsRows]) => {
      if (!isMounted) return
      setPayments(paymentRows)
      setDailyStats(Array.isArray(statsRows) ? statsRows : [])
      setLoading(false)
    })

    return () => {
      isMounted = false
    }
  }, [])

  const stats = useMemo(() => {
    const completed = payments.filter(p => p.status === 'completed' || p.status === 'success')
    const failed = payments.filter(p => p.status === 'failed' || p.status === 'cancelled')
    const pending = payments.filter(p => ['pending', 'processing', 'created'].includes(p.status))
    
    // Admin transactions amount is typically amount_cents
    const totalVolume = completed.reduce((sum, p) => sum + ((p.amount_cents || p.amount || 0) / 100), 0)
    const successRate = payments.length > 0 ? ((completed.length / payments.length) * 100).toFixed(1) : '0.0'

    return { 
      completedCount: completed.length, 
      failedCount: failed.length, 
      pendingCount: pending.length, 
      totalVolume,
      successRate 
    }
  }, [payments])

  const revenueTrend = {
    labels: dailyStats.map((s: any) => s._id),
    data: dailyStats.map((s: any) => (s.grossReceivedCents || s.revenue || 0) / 100)
  }

  const successFailureTrend = {
    labels: dailyStats.map((s: any) => s._id),
    successful: dailyStats.map((s: any) => s.successfulCount || 0),
    failed: dailyStats.map((s: any) => s.failedCount || 0)
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
         <Loader2 className="w-10 h-10 animate-spin text-brand-500 mb-4" />
         <p className="text-sm text-surface-500 font-medium">Loading Global Analytics...</p>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Global Analytics</h1>
          <p className="text-sm text-surface-400 font-medium mt-1">
            Overview of overall platform performance and revenue
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <AnalyticsCard
          title="Total Processed"
          value={formatCurrency(stats.totalVolume)}
          icon={<DollarSign className="w-5 h-5 text-brand-400" />}
        />
        <AnalyticsCard
          title="Successful"
          value={formatNumber(stats.completedCount)}
          change={`${stats.successRate}% rate`}
          changeType="positive"
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-400" />}
          iconBg="bg-emerald-500/10"
        />
        <AnalyticsCard
          title="Failed"
          value={formatNumber(stats.failedCount)}
          icon={<XCircle className="w-5 h-5 text-red-400" />}
          iconBg="bg-red-500/10"
        />
        <AnalyticsCard
          title="Pending"
          value={formatNumber(stats.pendingCount)}
          icon={<Clock className="w-5 h-5 text-amber-400" />}
          iconBg="bg-amber-500/10"
        />
      </div>

      <ChartWidget title="Global Revenue Trend" subtitle="Daily gross revenue across all merchants">
        <div className="h-80">
          <Line
            data={{
              labels: revenueTrend.labels,
              datasets: [{
                label: 'Revenue',
                data: revenueTrend.data,
                borderColor: '#7c3aed',
                backgroundColor: 'rgba(124,58,237,0.1)',
                fill: true,
                tension: 0.4,
              }],
            }}
            options={chartOptions as any}
          />
        </div>
      </ChartWidget>

      <div className="grid lg:grid-cols-2 gap-6">
        <ChartWidget title="Success vs Failure" subtitle="Daily platform-wide outcomes">
          <div className="h-64">
            <Bar
              data={{
                labels: successFailureTrend.labels,
                datasets: [
                  {
                    label: 'Success',
                    data: successFailureTrend.successful,
                    backgroundColor: '#10b981',
                    borderRadius: 4,
                  },
                  {
                    label: 'Failed',
                    data: successFailureTrend.failed,
                    backgroundColor: '#ef4444',
                    borderRadius: 4,
                  },
                ],
              }}
              options={chartOptions as any}
            />
          </div>
        </ChartWidget>

        <ChartWidget title="System Activity" subtitle="Real-time global stats">
           <div className="space-y-4 py-2">
              {[
                { label: 'System Success Rate', value: `${stats.successRate}%`, color: 'text-emerald-500' },
                { label: 'Total Volume Processed', value: formatCurrency(stats.totalVolume), color: 'text-brand-500' },
                { label: 'Total Platform Requests', value: formatNumber(payments.length), color: 'text-surface-500' },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between p-4 rounded-xl border border-white/5 bg-white/5">
                   <span className="text-sm font-medium text-surface-400">{item.label}</span>
                   <span className={`${item.color} font-bold`}>{item.value}</span>
                </div>
              ))}
           </div>
        </ChartWidget>
      </div>
    </div>
  )
}
