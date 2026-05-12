import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Image,
  Users,
  DollarSign,
  Gavel,
  Award,
  Coins,
  RefreshCw,
  ShoppingCart,
  Calendar,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { toast } from '../components/ui/Toast'
import { api } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import { StatsCard } from '../components/shared'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'

// Loading Skeleton Component
const StatsSkeleton = () => (
  <div className="animate-pulse">
    <div className="h-4 bg-dark-700 rounded w-24 mb-2"></div>
    <div className="h-8 bg-dark-700 rounded w-16"></div>
  </div>
)

const ChartSkeleton = () => (
  <div className="animate-pulse h-[300px] bg-dark-700/50 rounded-xl flex items-center justify-center">
    <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
  </div>
)

const Dashboard = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [chartPeriod, setChartPeriod] = useState('7d')
  const [customDateRange, setCustomDateRange] = useState({ from: '', to: '' })
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [dashboardData, setDashboardData] = useState(null)
  const [chartData, setChartData] = useState(null)

  // Get days from period
  const getPeriodDays = () => {
    if (chartPeriod === '7d') return 7
    if (chartPeriod === '30d') return 30
    if (chartPeriod === '90d') return 90
    if (chartPeriod === 'custom' && customDateRange.from && customDateRange.to) {
      const from = new Date(customDateRange.from)
      const to = new Date(customDateRange.to)
      return Math.max(1, Math.ceil((to - from) / (1000 * 60 * 60 * 24)))
    }
    return 7
  }

  // Fetch dashboard data
  const fetchDashboardData = async (showRefreshToast = false) => {
    try {
      if (showRefreshToast) setRefreshing(true)
      else setLoading(true)

      const [statsRes, chartsRes] = await Promise.all([
        api.dashboard.getStats().catch(() => null),
        api.dashboard.getCharts(getPeriodDays()).catch(() => null),
      ])

      if (statsRes?.success) setDashboardData(statsRes.data)
      if (chartsRes?.success) setChartData(chartsRes.data)

      if (showRefreshToast) toast.success('Dashboard refreshed')
    } catch (error) {
      console.error('Failed to fetch dashboard:', error)
      if (showRefreshToast) toast.error('Failed to refresh dashboard')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchDashboardData()
  }, [])

  // Re-fetch chart data when period changes
  useEffect(() => {
    if (!loading) {
      const fetchCharts = async () => {
        try {
          const chartsRes = await api.dashboard.getCharts(getPeriodDays()).catch(() => null)
          if (chartsRes?.success) setChartData(chartsRes.data)
        } catch (e) {
          console.error('Failed to fetch chart data:', e)
        }
      }
      fetchCharts()
    }
  }, [chartPeriod, customDateRange.from, customDateRange.to])

  // Build stats from API data dynamically - map backend nested structure
  const d = dashboardData || {}
  const totalNFTs = d.nfts?.total || d.totalNFTs || 0
  const totalUsers = d.users?.total || d.totalUsers || 0
  const totalRevenue = d.revenue?.total || d.totalSales || 0
  const activeAuctions = d.auctions?.active || d.activeAuctions || 0
  const totalOrders = d.orders?.total || d.totalOrders || 0
  const totalBids = d.auctions?.totalBids || 0
  const grantRounds = d.grants?.totalRounds || 0
  const grantApps = d.grants?.totalApplications || 0

  const stats = [
    {
      title: 'Total NFTs',
      value: totalNFTs.toLocaleString(),
      change: d.nfts?.newThisMonth ? `+${d.nfts.newThisMonth} this month` : '',
      changeType: d.nfts?.newThisMonth > 0 ? 'positive' : 'neutral',
      icon: Image,
      color: 'primary',
      onClick: () => navigate('/nfts'),
    },
    {
      title: 'Total Users',
      value: totalUsers.toLocaleString(),
      change: d.users?.newThisMonth ? `+${d.users.newThisMonth} this month` : '',
      changeType: d.users?.newThisMonth > 0 ? 'positive' : 'neutral',
      icon: Users,
      color: 'secondary',
      onClick: () => navigate('/users'),
    },
    {
      title: 'Total Revenue',
      value: `$${totalRevenue.toLocaleString()}`,
      change: '',
      changeType: 'neutral',
      icon: DollarSign,
      color: 'success',
    },
    {
      title: 'Active Auctions',
      value: activeAuctions.toString(),
      change: totalBids > 0 ? `${totalBids} total bids` : '',
      changeType: 'neutral',
      icon: Gavel,
      color: 'purple',
      onClick: () => navigate('/auctions'),
    },
    {
      title: 'Total Orders',
      value: totalOrders.toString(),
      change: '',
      changeType: 'neutral',
      icon: ShoppingCart,
      color: 'warning',
      onClick: () => navigate('/orders'),
    },
    {
      title: 'Grant Rounds',
      value: grantRounds.toString(),
      change: grantApps > 0 ? `${grantApps} applications` : '',
      changeType: 'neutral',
      icon: Award,
      color: 'success',
      onClick: () => navigate('/grants'),
    },
    {
      title: 'Token Purchases',
      value: (d.tokens?.totalPurchases || 0).toString(),
      change: d.staking?.totalStakers ? `${d.staking.totalStakers} stakers` : '',
      changeType: 'neutral',
      icon: Coins,
      color: 'error',
      onClick: () => navigate('/transactions'),
    },
  ]

  // Format backend chart data (revenueGrowth: [{_id: "YYYY-MM-DD", total}]) into chart-ready format
  const formatChartData = () => {
    const revenueGrowth = chartData?.revenueGrowth || []
    const nftsGrowth = chartData?.nftsGrowth || []

    if (revenueGrowth.length === 0 && nftsGrowth.length === 0) return []

    // Collect all dates
    const dateMap = {}
    revenueGrowth.forEach(item => {
      dateMap[item._id] = { ...dateMap[item._id], sales: item.total || 0 }
    })
    nftsGrowth.forEach(item => {
      dateMap[item._id] = { ...dateMap[item._id], volume: item.count || 0 }
    })

    // Sort by date and format labels
    return Object.entries(dateMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dateStr, data]) => {
        const date = new Date(dateStr + 'T00:00:00')
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const yesterday = new Date(today)
        yesterday.setDate(yesterday.getDate() - 1)

        let label
        if (date.getTime() === today.getTime()) {
          label = 'Today'
        } else if (date.getTime() === yesterday.getTime()) {
          label = 'Yesterday'
        } else {
          label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        }

        return {
          name: label,
          sales: data.sales || 0,
          volume: data.volume || 0,
        }
      })
  }

  const salesChartData = formatChartData()

  // Quick actions
  const quickActions = [
    { label: 'Review Disputes', path: '/disputes', variant: 'danger' },
    { label: 'Process Pending Orders', path: '/orders?status=pending', variant: 'primary' },
    { label: 'View Grant Applications', path: '/grants', variant: 'outline' },
    { label: 'Manage Auctions', path: '/auctions', variant: 'outline' },
  ]

  return (
    <div className="space-y-6">
      {/* Refresh Button */}
      <div className="flex items-center justify-end">
        <Button
          variant="outline"
          icon={RefreshCw}
          size="sm"
          loading={refreshing}
          onClick={() => fetchDashboardData(true)}
        >
          Refresh
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          // Loading skeletons
          Array.from({ length: 7 }).map((_, index) => (
            <Card key={index} className="animate-pulse">
              <StatsSkeleton />
            </Card>
          ))
        ) : (
          stats.map((stat, index) => (
            <StatsCard key={index} {...stat} />
          ))
        )}
      </div>

      {/* Sales Overview Chart - Full Width */}
      <Card padding="none">
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3 className="text-lg font-semibold text-white">Sales Overview</h3>
              <p className="text-sm text-gray-400 mt-1">Revenue and volume trends</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {['7d', '30d', '90d'].map(period => (
                <button
                  key={period}
                  onClick={() => setChartPeriod(period)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    chartPeriod === period
                      ? 'bg-dark-600 text-white'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {period === '7d' ? 'Last 7 days' : period === '30d' ? 'Last 30 days' : 'Last 90 days'}
                </button>
              ))}
              <button
                onClick={() => setChartPeriod('custom')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  chartPeriod === 'custom'
                    ? 'bg-dark-600 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                Custom
              </button>
            </div>
          </div>
          {chartPeriod === 'custom' && (
            <div className="flex items-center gap-3 mt-4">
              <input
                type="date"
                value={customDateRange.from}
                onChange={(e) => setCustomDateRange(prev => ({ ...prev, from: e.target.value }))}
                className="px-3 py-2 bg-dark-700 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <span className="text-gray-400 text-sm">to</span>
              <input
                type="date"
                value={customDateRange.to}
                onChange={(e) => setCustomDateRange(prev => ({ ...prev, to: e.target.value }))}
                className="px-3 py-2 bg-dark-700 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          )}
        </div>
        <div className="p-6">
          {loading ? (
            <ChartSkeleton />
          ) : salesChartData.length === 0 ? (
            <div className="h-[300px] flex items-center justify-center">
              <p className="text-gray-500">No sales data available yet</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={salesChartData}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D91A85" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#D91A85" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00D4FF" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00D4FF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="name" stroke="#666" fontSize={12} />
                <YAxis stroke="#666" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1a1a1a',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                  }}
                  labelStyle={{ color: '#fff' }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#D91A85"
                  fillOpacity={1}
                  fill="url(#colorSales)"
                  name="Sales ($)"
                />
                <Area
                  type="monotone"
                  dataKey="volume"
                  stroke="#00D4FF"
                  fillOpacity={1}
                  fill="url(#colorVolume)"
                  name="Volume"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      {/* Quick Actions & Platform Health */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Actions */}
        <Card padding="none">
          <div className="p-6 border-b border-white/10">
            <h3 className="text-lg font-semibold text-white">Quick Actions</h3>
            <p className="text-sm text-gray-400 mt-1">Common admin tasks</p>
          </div>
          <div className="p-6 space-y-3">
            {quickActions.map((action, index) => (
              <Button
                key={index}
                variant={action.variant}
                fullWidth
                onClick={() => navigate(action.path)}
              >
                {action.label}
              </Button>
            ))}
          </div>
        </Card>

        {/* Platform Health */}
        <Card padding="none">
          <div className="p-6 border-b border-white/10">
            <h3 className="text-lg font-semibold text-white">Platform Health</h3>
            <p className="text-sm text-gray-400 mt-1">System status overview</p>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">API Status</span>
              <Badge variant="success" dot>Operational</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Blockchain Sync</span>
              <Badge variant="success" dot>Synced</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">IPFS Gateway</span>
              <Badge variant="success" dot>Online</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Database</span>
              <Badge variant="success" dot>Connected</Badge>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

export default Dashboard
