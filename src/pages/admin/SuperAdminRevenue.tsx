import { useEffect, useMemo, useState } from 'react'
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
import { formatCurrency, formatNumber } from '@/lib/utils'
import { adminApi } from '@/services/api'
import { Loader2, Wallet, TrendingUp, Building2, Info } from 'lucide-react'
import toast from 'react-hot-toast'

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

type DayRow = {
  _id?: string
  grossReceivedCents?: number
  platformFeeCents?: number
  netEarningsCents?: number
  successfulCount?: number
}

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
    x: {
      grid: { display: false },
      ticks: { font: { size: 10, family: 'Inter' }, color: '#868e96' },
      border: { display: false },
    },
    y: {
      grid: { color: 'rgba(134,142,150,0.1)' },
      ticks: { font: { size: 10, family: 'Inter' }, color: '#868e96' },
      border: { display: false },
    },
  },
}

const barOptions = {
  ...chartOptions,
  plugins: {
    ...chartOptions.plugins,
    legend: { display: true, position: 'top' as const, labels: { color: '#868e96', font: { size: 10 } } },
  },
}

export function SuperAdminRevenue() {
  const [dailyStats, setDailyStats] = useState<DayRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    setLoading(true)
    adminApi
      .getAnalytics()
      .then((res: any) => {
        if (!mounted) return
        setDailyStats(Array.isArray(res.data) ? res.data : [])
      })
      .catch(() => {
        toast.error('Could not load revenue data')
        if (mounted) setDailyStats([])
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const totals = useMemo(() => {
    const init = {
      grossReceivedCents: 0,
      platformFeeCents: 0,
      netEarningsCents: 0,
      successfulCount: 0,
    }
    return dailyStats.reduce((acc, d) => {
      return {
        grossReceivedCents: acc.grossReceivedCents + Number(d.grossReceivedCents || 0),
        platformFeeCents: acc.platformFeeCents + Number(d.platformFeeCents || 0),
        netEarningsCents: acc.netEarningsCents + Number(d.netEarningsCents || 0),
        successfulCount: acc.successfulCount + Number(d.successfulCount || 0),
      }
    }, init)
  }, [dailyStats])

  const currency = 'USD'

  const feeTrend = {
    labels: dailyStats.map((s) => s._id || ''),
    data: dailyStats.map((s) => (Number(s.platformFeeCents || 0) / 100)),
  }

  const grossTrend = {
    labels: dailyStats.map((s) => s._id || ''),
    data: dailyStats.map((s) => (Number(s.grossReceivedCents || 0) / 100)),
  }

  const merchantNetTrend = {
    labels: dailyStats.map((s) => s._id || ''),
    data: dailyStats.map((s) => (Number(s.netEarningsCents || 0) / 100)),
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <Loader2 className="w-10 h-10 animate-spin text-brand-500 mb-4" />
        <p className="text-sm text-surface-500 font-medium">Loading ElitePay revenue…</p>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in pb-24">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-white tracking-tight">ElitePay revenue</h1>
          <p className="text-sm text-surface-400 font-medium mt-1 max-w-xl">
            Platform-wide totals: what customers paid, what ElitePay earns from fees, and what merchants receive
            (last 30 days, same rules as per-organization overview).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-6 border border-white/10 rounded-2xl bg-white/[0.02]">
          <div className="flex items-center gap-2 text-surface-500 text-[10px] font-black tracking-widest mb-2">
            <TrendingUp className="w-4 h-4 text-brand-400" />
            Total collected
          </div>
          <p className="text-xl font-black text-white">
            {formatCurrency(totals.grossReceivedCents / 100, currency)}
          </p>
          <p className="text-xs text-surface-500 mt-2">Gross from completed payments (incl. fees).</p>
        </div>

        <div className="glass-card p-6 border border-emerald-500/20 rounded-2xl bg-emerald-500/[0.06]">
          <div className="flex items-center gap-2 text-emerald-400/90 text-[10px] font-black tracking-widest mb-2">
            <Wallet className="w-4 h-4" />
            ElitePay revenue (fees)
          </div>
          <p className="text-xl font-black text-emerald-300">
            {formatCurrency(totals.platformFeeCents / 100, currency)}
          </p>
          <p className="text-xs text-surface-400 mt-2">Sum of fee revenue across all organizations.</p>
        </div>

        <div className="glass-card p-6 border border-white/10 rounded-2xl bg-white/[0.02]">
          <div className="flex items-center gap-2 text-surface-500 text-[10px] font-black tracking-widest mb-2">
            <Building2 className="w-4 h-4 text-surface-400" />
            Merchants receive
          </div>
          <p className="text-xl font-black text-white">
            {formatCurrency(totals.netEarningsCents / 100, currency)}
          </p>
          <p className="text-xs text-surface-500 mt-2">
            Completed tx (30d): {formatNumber(totals.successfulCount)} successful payments in window.
          </p>
        </div>
      </div>

      <div className="p-4 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 flex gap-3 items-start">
        <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
        <p className="text-xs text-surface-400 leading-relaxed">
          <span className="font-bold text-surface-300">Fee</span> here is{' '}
          <code className="text-brand-300">fee_breakdown.total_fee_cents</code> — typically provider + ElitePay
          markup. For a single org, use <strong>Overview</strong>; this page is the <strong>all-platform</strong>{' '}
          rollup.
        </p>
      </div>

      <ChartWidget title="Daily ElitePay fee revenue" subtitle="Fee cents summed per day (all merchants)">
        <div className="h-72">
          <Bar
            data={{
              labels: feeTrend.labels,
              datasets: [
                {
                  label: 'ElitePay fees ($)',
                  data: feeTrend.data,
                  backgroundColor: 'rgba(16, 185, 129, 0.65)',
                  borderRadius: 6,
                },
              ],
            }}
            options={barOptions as any}
          />
        </div>
      </ChartWidget>

      <div className="grid lg:grid-cols-2 gap-6">
        <ChartWidget title="Total collected (daily)" subtitle="Gross customer amounts">
          <div className="h-64">
            <Line
              data={{
                labels: grossTrend.labels,
                datasets: [
                  {
                    label: 'Collected',
                    data: grossTrend.data,
                    borderColor: '#7c3aed',
                    backgroundColor: 'rgba(124,58,237,0.12)',
                    fill: true,
                    tension: 0.35,
                  },
                ],
              }}
              options={chartOptions as any}
            />
          </div>
        </ChartWidget>

        <ChartWidget title="Merchant net (daily)" subtitle="After fees — what merchants keep">
          <div className="h-64">
            <Line
              data={{
                labels: merchantNetTrend.labels,
                datasets: [
                  {
                    label: 'Merchant net',
                    data: merchantNetTrend.data,
                    borderColor: '#38bdf8',
                    backgroundColor: 'rgba(56,189,248,0.12)',
                    fill: true,
                    tension: 0.35,
                  },
                ],
              }}
              options={chartOptions as any}
            />
          </div>
        </ChartWidget>
      </div>
    </div>
  )
}
