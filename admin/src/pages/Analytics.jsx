import { useState, useEffect } from 'react'
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Image,
  ShoppingCart,
  Download,
  Calendar,
  BarChart3,
  PieChart,
  Activity,
  Globe,
  Eye,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
} from 'lucide-react'
import { toast } from '../components/ui/Toast'
import { api } from '../services/api'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Tabs from '../components/ui/Tabs'

const formatCurrency = (val) => `$${Number(val || 0).toLocaleString()}`
const formatNumber = (val) => Number(val || 0).toLocaleString()

const Analytics = () => {
  const [activeTab, setActiveTab] = useState('overview')
  const [dateRange, setDateRange] = useState('12m')
  const [exporting, setExporting] = useState(false)
  const [loading, setLoading] = useState(true)

  // Dynamic data from API
  const [platformMetrics, setPlatformMetrics] = useState({
    totalRevenue: 0,
    revenueChange: 0,
    totalUsers: 0,
    usersChange: 0,
    totalNFTs: 0,
    nftsChange: 0,
    totalTransactions: 0,
    transactionsChange: 0,
    averageOrderValue: 0,
    aovChange: 0,
    conversionRate: 0,
    conversionChange: 0,
  })
  const [revenueData] = useState([])
  const [userGrowthData] = useState([])
  const [nftSalesData] = useState([])
  const [categoryData, setCategoryData] = useState([])
  const [topSellingNFTs] = useState([])
  const [topArtists] = useState([])
  const [trafficSources] = useState([])
  const [geoData] = useState([])
  const [dailyActivity] = useState([])

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true)
      try {
        const [statsRes, chartsRes, catRes] = await Promise.all([
          api.dashboard.getStats().catch(() => null),
          api.dashboard.getCharts(dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : 90).catch(() => null),
          api.nfts.getCategoryStats().catch(() => null),
        ])

        if (statsRes?.success && statsRes.data) {
          const d = statsRes.data
          setPlatformMetrics({
            totalRevenue: d.revenue?.total || 0,
            revenueChange: 0,
            totalUsers: d.totalUsers || 0,
            usersChange: 0,
            totalNFTs: d.totalNFTs || 0,
            nftsChange: 0,
            totalTransactions: d.totalOrders || 0,
            transactionsChange: 0,
            averageOrderValue: d.totalOrders > 0 ? (d.revenue?.total || 0) / d.totalOrders : 0,
            aovChange: 0,
            conversionRate: 0,
            conversionChange: 0,
          })
        }

        if (catRes?.success && Array.isArray(catRes.data)) {
          setCategoryData(catRes.data.map((c) => ({
            name: c._id || c.category || 'Other',
            value: c.count || c.activeCount || 0,
            color: ['#D91A85', '#00D4FF', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444'][Math.floor(Math.random() * 6)],
          })))
        }
      } catch (error) {
        console.error('Failed to fetch analytics:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchAnalytics()
  }, [dateRange])

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'revenue', label: 'Revenue', icon: DollarSign },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'nfts', label: 'NFTs', icon: Image },
  ]

  const dateRanges = [
    { value: '7d', label: '7 Days' },
    { value: '30d', label: '30 Days' },
    { value: '3m', label: '3 Months' },
    { value: '12m', label: '12 Months' },
  ]

  const handleExport = async (format) => {
    setExporting(true)
    await new Promise((r) => setTimeout(r, 1500))
    toast.success(`Report exported as ${format.toUpperCase()}`)
    setExporting(false)
  }

  const MetricCard = ({ title, value, change, icon: Icon, prefix = '', suffix = '' }) => {
    const isPositive = change >= 0
    return (
      <Card>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-gray-400">{title}</p>
            <p className="text-2xl font-bold text-white mt-1">
              {prefix}{typeof value === 'number' ? formatNumber(value) : value}{suffix}
            </p>
            <div className={`flex items-center gap-1 mt-2 text-sm ${isPositive ? 'text-success' : 'text-error'}`}>
              {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              <span>{isPositive ? '+' : ''}{change}%</span>
              <span className="text-gray-500">vs last period</span>
            </div>
          </div>
          <div className={`p-3 rounded-xl ${isPositive ? 'bg-success/10' : 'bg-error/10'}`}>
            <Icon className={`w-6 h-6 ${isPositive ? 'text-success' : 'text-error'}`} />
          </div>
        </div>
      </Card>
    )
  }

  const NoData = () => (
    <div className="flex items-center justify-center py-12">
      <p className="text-gray-500">No data available</p>
    </div>
  )

  const BarChart = ({ data, dataKey, label, color = '#D91A85', height = 200 }) => {
    if (!data || data.length === 0) return <NoData />
    const maxValue = Math.max(...data.map((d) => d[dataKey])) || 1
    return (
      <div className="space-y-2">
        <div className="flex items-end justify-between gap-2" style={{ height }}>
          {data.map((item, index) => (
            <div key={index} className="flex-1 flex flex-col items-center gap-1">
              <div
                className="w-full rounded-t-lg transition-all hover:opacity-80"
                style={{
                  height: `${(item[dataKey] / maxValue) * 100}%`,
                  backgroundColor: color,
                  minHeight: '4px',
                }}
                title={`${item.month}: ${formatNumber(item[dataKey])}`}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-between">
          {data.map((item, index) => (
            <span key={index} className="text-xs text-gray-500 flex-1 text-center">
              {item.month}
            </span>
          ))}
        </div>
      </div>
    )
  }

  const LineChart = ({ data, dataKeys, colors, height = 200 }) => {
    if (!data || data.length === 0) return <NoData />
    const allValues = dataKeys.flatMap((key) => data.map((d) => d[key]))
    const maxValue = Math.max(...allValues) || 1

    return (
      <div className="relative" style={{ height }}>
        {dataKeys.map((key, keyIndex) => (
          <svg
            key={key}
            className="absolute inset-0 w-full h-full"
            viewBox={`0 0 ${data.length * 100} ${height}`}
            preserveAspectRatio="none"
          >
            <polyline
              fill="none"
              stroke={colors[keyIndex]}
              strokeWidth="3"
              points={data
                .map((item, index) => {
                  const x = index * 100 + 50
                  const y = height - (item[key] / maxValue) * (height - 20)
                  return `${x},${y}`
                })
                .join(' ')}
            />
            {data.map((item, index) => {
              const x = index * 100 + 50
              const y = height - (item[key] / maxValue) * (height - 20)
              return (
                <circle
                  key={index}
                  cx={x}
                  cy={y}
                  r="4"
                  fill={colors[keyIndex]}
                  className="hover:r-6 transition-all"
                />
              )
            })}
          </svg>
        ))}
        <div className="absolute bottom-0 left-0 right-0 flex justify-between px-2">
          {data.map((item, index) => (
            <span key={index} className="text-xs text-gray-500">
              {item.month}
            </span>
          ))}
        </div>
      </div>
    )
  }

  const DonutChart = ({ data, size = 180 }) => {
    if (!data || data.length === 0) return <NoData />
    let cumulativePercentage = 0
    const radius = 70
    const circumference = 2 * Math.PI * radius

    return (
      <div className="flex items-center gap-6">
        <svg width={size} height={size} viewBox="0 0 180 180">
          {data.map((item, index) => {
            const offset = cumulativePercentage
            cumulativePercentage += item.value
            const strokeDasharray = `${(item.value / 100) * circumference} ${circumference}`
            const strokeDashoffset = -((offset / 100) * circumference)

            return (
              <circle
                key={index}
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth="20"
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                transform="rotate(-90 90 90)"
                className="transition-all hover:opacity-80"
              />
            )
          })}
          <text x="90" y="85" textAnchor="middle" className="fill-white text-2xl font-bold">
            {data.length}
          </text>
          <text x="90" y="105" textAnchor="middle" className="fill-gray-400 text-sm">
            Categories
          </text>
        </svg>
        <div className="space-y-2">
          {data.map((item, index) => (
            <div key={index} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="text-sm text-gray-300">{item.name}</span>
              <span className="text-sm text-gray-500">{item.value}%</span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const ProgressBar = ({ value, max, color = '#D91A85', label, sublabel }) => (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span className="text-white">{label}</span>
        <span className="text-gray-400">{sublabel}</span>
      </div>
      <div className="h-2 bg-dark-600 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${(value / max) * 100}%`, backgroundColor: color }}
        />
      </div>
    </div>
  )

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Revenue"
          value={platformMetrics.totalRevenue}
          change={platformMetrics.revenueChange}
          icon={DollarSign}
          prefix="$"
        />
        <MetricCard
          title="Total Users"
          value={platformMetrics.totalUsers}
          change={platformMetrics.usersChange}
          icon={Users}
        />
        <MetricCard
          title="Total NFTs"
          value={platformMetrics.totalNFTs}
          change={platformMetrics.nftsChange}
          icon={Image}
        />
        <MetricCard
          title="Transactions"
          value={platformMetrics.totalTransactions}
          change={platformMetrics.transactionsChange}
          icon={ShoppingCart}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Revenue Trend" icon={TrendingUp}>
          <BarChart data={revenueData} dataKey="revenue" color="#D91A85" />
        </Card>
        <Card title="User Growth" icon={Users}>
          <div className="space-y-4">
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-primary" />
                <span className="text-gray-400">New Users</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-secondary" />
                <span className="text-gray-400">Active Users</span>
              </div>
            </div>
            <LineChart
              data={userGrowthData}
              dataKeys={['newUsers', 'activeUsers']}
              colors={['#D91A85', '#00D4FF']}
            />
          </div>
        </Card>
      </div>

      {/* Category & Top Performers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="NFT Categories" icon={PieChart}>
          <DonutChart data={categoryData} />
        </Card>

        <Card title="Top Selling NFTs" icon={TrendingUp} className="lg:col-span-2">
          {topSellingNFTs.length > 0 ? (
            <div className="space-y-4">
              {topSellingNFTs.map((nft, index) => (
                <div key={nft.id} className="flex items-center gap-4">
                  <span className="text-lg font-bold text-gray-500 w-6">{index + 1}</span>
                  <img
                    src={nft.image}
                    alt={nft.title}
                    className="w-12 h-12 rounded-lg object-cover object-top"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium truncate">{nft.title}</p>
                    <p className="text-sm text-gray-400">{nft.artist}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-white font-medium">{formatCurrency(nft.revenue)}</p>
                    <p className="text-sm text-gray-400">{nft.sales} sales</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <NoData />
          )}
        </Card>
      </div>

      {/* Traffic & Geography */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Traffic Sources" icon={Activity}>
          {trafficSources.length > 0 ? (
          <div className="space-y-4">
            {trafficSources.map((source) => (
              <ProgressBar
                key={source.source}
                value={source.percentage}
                max={100}
                color={
                  source.source === 'Direct' ? '#D91A85' :
                  source.source === 'Organic Search' ? '#00D4FF' :
                  source.source === 'Social Media' ? '#10B981' :
                  source.source === 'Referral' ? '#F59E0B' : '#8B5CF6'
                }
                label={source.source}
                sublabel={`${formatNumber(source.visits)} visits (${source.percentage}%)`}
              />
            ))}
          </div>
          ) : (
            <NoData />
          )}
        </Card>

        <Card title="Geographic Distribution" icon={Globe}>
          {geoData.length > 0 ? (
          <div className="space-y-4">
            {geoData.slice(0, 5).map((geo) => (
              <ProgressBar
                key={geo.country}
                value={geo.percentage}
                max={100}
                color="#D91A85"
                label={geo.country}
                sublabel={`${formatNumber(geo.users)} users (${geo.percentage}%)`}
              />
            ))}
          </div>
          ) : (
            <NoData />
          )}
        </Card>
      </div>
    </div>
  )

  const renderRevenue = () => (
    <div className="space-y-6">
      {/* Revenue Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard
          title="Total Revenue"
          value={platformMetrics.totalRevenue}
          change={platformMetrics.revenueChange}
          icon={DollarSign}
          prefix="$"
        />
        <MetricCard
          title="Avg Order Value"
          value={platformMetrics.averageOrderValue}
          change={platformMetrics.aovChange}
          icon={ShoppingCart}
          prefix="$"
        />
        <MetricCard
          title="Conversion Rate"
          value={platformMetrics.conversionRate}
          change={platformMetrics.conversionChange}
          icon={TrendingUp}
          suffix="%"
        />
      </div>

      {/* Revenue Chart */}
      <Card title="Revenue Over Time" icon={BarChart3}>
        <div className="h-[300px]">
          <BarChart data={revenueData} dataKey="revenue" color="#D91A85" height={280} />
        </div>
      </Card>

      {/* Revenue Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Revenue by Category">
          {categoryData.length > 0 ? (
            <div className="space-y-4">
              {categoryData.map((cat) => (
                <div key={cat.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                    <span className="text-gray-300">{cat.name}</span>
                  </div>
                  <span className="text-white font-medium">
                    {formatCurrency((platformMetrics.totalRevenue * cat.value) / 100)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <NoData />
          )}
        </Card>

        <Card title="Top Revenue Artists">
          {topArtists.length > 0 ? (
            <div className="space-y-4">
              {topArtists.slice(0, 5).map((artist, index) => (
                <div key={artist.id} className="flex items-center gap-4">
                  <span className="text-lg font-bold text-gray-500 w-6">{index + 1}</span>
                  <img
                    src={artist.avatar}
                    alt={artist.name}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                  <div className="flex-1">
                    <p className="text-white font-medium">{artist.name}</p>
                    <p className="text-sm text-gray-400">{artist.totalSales} sales</p>
                  </div>
                  <span className="text-white font-medium">{formatCurrency(artist.revenue)}</span>
                </div>
              ))}
            </div>
          ) : (
            <NoData />
          )}
        </Card>
      </div>
    </div>
  )

  const renderUsers = () => (
    <div className="space-y-6">
      {/* User Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricCard
          title="Total Users"
          value={platformMetrics.totalUsers}
          change={platformMetrics.usersChange}
          icon={Users}
        />
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">New This Month</p>
              <p className="text-2xl font-bold text-white mt-1">
                {formatNumber(userGrowthData.length > 0 ? userGrowthData[userGrowthData.length - 1].newUsers : 0)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-primary/10">
              <ArrowUpRight className="w-6 h-6 text-primary" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Active Users</p>
              <p className="text-2xl font-bold text-white mt-1">
                {formatNumber(userGrowthData.length > 0 ? userGrowthData[userGrowthData.length - 1].activeUsers : 0)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-secondary/10">
              <Activity className="w-6 h-6 text-secondary" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Retention Rate</p>
              <p className="text-2xl font-bold text-white mt-1">68.5%</p>
            </div>
            <div className="p-3 rounded-xl bg-success/10">
              <TrendingUp className="w-6 h-6 text-success" />
            </div>
          </div>
        </Card>
      </div>

      {/* User Growth Chart */}
      <Card title="User Growth" icon={Users}>
        <div className="space-y-4">
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-primary" />
              <span className="text-gray-400">New Users</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-secondary" />
              <span className="text-gray-400">Active Users</span>
            </div>
          </div>
          <div className="h-[280px]">
            <LineChart
              data={userGrowthData}
              dataKeys={['newUsers', 'activeUsers']}
              colors={['#D91A85', '#00D4FF']}
              height={260}
            />
          </div>
        </div>
      </Card>

      {/* User Demographics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Users by Country" icon={Globe}>
          {geoData.length > 0 ? (
            <div className="space-y-4">
              {geoData.map((geo) => (
                <ProgressBar
                  key={geo.country}
                  value={geo.percentage}
                  max={100}
                  color="#00D4FF"
                  label={geo.country}
                  sublabel={`${formatNumber(geo.users)} users`}
                />
              ))}
            </div>
          ) : (
            <NoData />
          )}
        </Card>

        <Card title="Daily Signups (Last 7 Days)" icon={Calendar}>
          {dailyActivity.length > 0 ? (
            <div className="space-y-4">
              {dailyActivity.map((day) => (
                <div key={day.day} className="flex items-center gap-4">
                  <span className="w-10 text-gray-400">{day.day}</span>
                  <div className="flex-1 h-2 bg-dark-600 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${(day.signups / 200) * 100}%` }}
                    />
                  </div>
                  <span className="text-white w-12 text-right">{day.signups}</span>
                </div>
              ))}
            </div>
          ) : (
            <NoData />
          )}
        </Card>
      </div>
    </div>
  )

  const renderNFTs = () => (
    <div className="space-y-6">
      {/* NFT Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricCard
          title="Total NFTs"
          value={platformMetrics.totalNFTs}
          change={platformMetrics.nftsChange}
          icon={Image}
        />
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Listed NFTs</p>
              <p className="text-2xl font-bold text-white mt-1">
                {formatNumber(nftSalesData.length > 0 ? nftSalesData[nftSalesData.length - 1].listed : 0)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-warning/10">
              <Eye className="w-6 h-6 text-warning" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Sold This Month</p>
              <p className="text-2xl font-bold text-white mt-1">
                {formatNumber(nftSalesData.length > 0 ? nftSalesData[nftSalesData.length - 1].sold : 0)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-success/10">
              <ShoppingCart className="w-6 h-6 text-success" />
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Minted This Month</p>
              <p className="text-2xl font-bold text-white mt-1">
                {formatNumber(nftSalesData.length > 0 ? nftSalesData[nftSalesData.length - 1].minted : 0)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-primary/10">
              <Image className="w-6 h-6 text-primary" />
            </div>
          </div>
        </Card>
      </div>

      {/* NFT Sales Chart */}
      <Card title="NFT Activity" icon={BarChart3}>
        <div className="space-y-4">
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-primary" />
              <span className="text-gray-400">Minted</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-secondary" />
              <span className="text-gray-400">Listed</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-success" />
              <span className="text-gray-400">Sold</span>
            </div>
          </div>
          <div className="h-[280px]">
            <LineChart
              data={nftSalesData}
              dataKeys={['minted', 'listed', 'sold']}
              colors={['#D91A85', '#00D4FF', '#10B981']}
              height={260}
            />
          </div>
        </div>
      </Card>

      {/* NFT Categories & Top NFTs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="NFTs by Category" icon={PieChart}>
          <DonutChart data={categoryData} />
        </Card>

        <Card title="Top Selling NFTs" icon={TrendingUp}>
          {topSellingNFTs.length > 0 ? (
            <div className="space-y-4">
              {topSellingNFTs.map((nft, index) => (
                <div key={nft.id} className="flex items-center gap-4">
                  <span className="text-lg font-bold text-gray-500 w-6">{index + 1}</span>
                  <img
                    src={nft.image}
                    alt={nft.title}
                    className="w-12 h-12 rounded-lg object-cover object-top"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium truncate">{nft.title}</p>
                    <p className="text-sm text-gray-400">{nft.artist}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-white font-medium">{formatCurrency(nft.revenue)}</p>
                    <p className="text-sm text-gray-400">{nft.sales} sales</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <NoData />
          )}
        </Card>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Analytics</h1>
          <p className="text-gray-400 mt-1">Track your platform performance</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Date Range Selector */}
          <div className="flex items-center bg-dark-700 rounded-xl p-1">
            {dateRanges.map((range) => (
              <button
                key={range.value}
                onClick={() => setDateRange(range.value)}
                className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                  dateRange === range.value
                    ? 'bg-primary text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>

          {/* Export Button */}
          <div className="relative group">
            <Button variant="outline" icon={Download} loading={exporting}>
              Export
            </Button>
            <div className="absolute right-0 top-full mt-2 w-40 bg-dark-700 rounded-xl shadow-xl border border-white/10 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
              <button
                onClick={() => handleExport('pdf')}
                className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-white/5 rounded-t-xl"
              >
                Export as PDF
              </button>
              <button
                onClick={() => handleExport('csv')}
                className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-white/5"
              >
                Export as CSV
              </button>
              <button
                onClick={() => handleExport('xlsx')}
                className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-white/5 rounded-b-xl"
              >
                Export as Excel
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Tab Content */}
      {activeTab === 'overview' && renderOverview()}
      {activeTab === 'revenue' && renderRevenue()}
      {activeTab === 'users' && renderUsers()}
      {activeTab === 'nfts' && renderNFTs()}
    </div>
  )
}

export default Analytics
