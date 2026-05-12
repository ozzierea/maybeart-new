import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  ExternalLink,
  TrendingUp,
  Coins,
  Copy,
} from 'lucide-react'
import { toast } from '../../components/ui/Toast'
import { api } from '../../services/api'
import { useTable } from '../../hooks/useTable'
import Card from '../../components/ui/Card'
import Tabs from '../../components/ui/Tabs'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Tooltip from '../../components/ui/Tooltip'
import { DataTable } from '../../components/shared'
import { formatDate } from '../../utils/formatters'
import { copyToClipboard, getImageUrl } from '../../utils/helpers'

// Transaction types with labels and colors
const transactionTypes = [
  { value: 'sale', label: 'Sale', color: 'success' },
  { value: 'purchase', label: 'Purchase', color: 'primary' },
  { value: 'withdrawal', label: 'Withdrawal', color: 'warning' },
  { value: 'deposit', label: 'Deposit', color: 'info' },
  { value: 'refund', label: 'Refund', color: 'error' },
  { value: 'royalty', label: 'Royalty', color: 'secondary' },
  { value: 'mint', label: 'Mint', color: 'primary' },
  { value: 'payout', label: 'Payout', color: 'success' },
]

// Transaction statuses
const transactionStatuses = [
  { value: 'completed', label: 'Completed', color: 'success' },
  { value: 'pending', label: 'Pending', color: 'warning' },
  { value: 'processing', label: 'Processing', color: 'info' },
  { value: 'failed', label: 'Failed', color: 'error' },
]

const getTransactionTypeColor = (type) => {
  const found = transactionTypes.find((t) => t.value === type)
  return found ? found.color : 'default'
}

const getTransactionStatusColor = (status) => {
  const found = transactionStatuses.find((s) => s.value === status)
  return found ? found.color : 'default'
}

const getTransactionTypeLabel = (type) => {
  const found = transactionTypes.find((t) => t.value === type)
  return found ? found.label : type
}

const TransactionList = () => {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('all')
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchTransactions = async (showToast = false) => {
      if (showToast) setRefreshing(true)
      else setLoading(true)
      try {
        const [ordersRes, tokenRes] = await Promise.all([
          api.orders.getAll().catch(() => null),
          api.tokens.getAllPurchases().catch(() => null),
        ])

        const txns = []

        const orders = Array.isArray(ordersRes?.data) ? ordersRes.data : []
        orders.forEach((order) => {
          txns.push({
            id: order._id || order.id,
            type: 'sale',
            status: order.status === 'delivered' || order.status === 'completed' ? 'completed' : order.status === 'cancelled' ? 'failed' : 'pending',
            amount: order.price || 0,
            currency: 'SOL',
            from: {
              name: order.buyer?.displayName || 'Buyer',
              avatar: order.buyer?.avatar || '',
              wallet: order.buyer?.walletAddress || '',
            },
            to: {
              name: order.seller?.displayName || 'Seller',
              avatar: order.seller?.avatar || '',
              wallet: order.seller?.walletAddress || '',
            },
            description: `Order #${order.orderNumber || ''}`,
            createdAt: order.createdAt,
            txHash: order.paymentTransactionHash || '',
          })
        })

        const purchases = Array.isArray(tokenRes?.data) ? tokenRes.data : []
        purchases.forEach((purchase) => {
          txns.push({
            id: purchase._id || purchase.id,
            type: 'purchase',
            status: purchase.status === 'completed' ? 'completed' : purchase.status === 'failed' ? 'failed' : 'pending',
            amount: purchase.totalCost || 0,
            currency: 'USD',
            from: {
              name: purchase.user?.displayName || 'User',
              avatar: purchase.user?.avatar || '',
              wallet: purchase.user?.walletAddress || '',
            },
            to: {
              name: 'Platform',
              avatar: '',
              wallet: '',
            },
            description: `Token Purchase - ${purchase.tokenAmount || 0} tokens`,
            createdAt: purchase.createdAt,
            txHash: purchase.transactionHash || '',
          })
        })

        txns.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
        setTransactions(txns)
      } catch (error) {
        console.error('Failed to fetch transactions:', error)
        setTransactions([])
      if (showToast) toast.success('Transactions refreshed')
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    }

  useEffect(() => {
    fetchTransactions()
  }, [])

  // Filter transactions based on active tab
  const filteredByTab = useMemo(() => {
    if (activeTab === 'all') return transactions
    if (activeTab === 'completed') return transactions.filter((t) => t.status === 'completed')
    if (activeTab === 'pending') return transactions.filter((t) => t.status === 'pending')
    if (activeTab === 'failed') return transactions.filter((t) => t.status === 'failed')
    return transactions
  }, [activeTab, transactions])

  const stats = useMemo(() => ({
    total: transactions.length,
    completed: transactions.filter((t) => t.status === 'completed').length,
    pending: transactions.filter((t) => t.status === 'pending').length,
    failed: transactions.filter((t) => t.status === 'failed').length,
    totalVolume: transactions.reduce((sum, t) => sum + (t.amount || 0), 0),
    totalFees: 0,
  }), [transactions])

  const tabs = [
    { id: 'all', label: 'All Transactions', badge: stats.total },
    { id: 'completed', label: 'Completed', badge: stats.completed },
    { id: 'pending', label: 'Pending', badge: stats.pending },
    { id: 'failed', label: 'Failed', badge: stats.failed },
  ]

  const {
    paginatedData,
    totalItems,
    totalPages,
    currentPage,
    setCurrentPage,
    itemsPerPage,
    setItemsPerPage,
    searchQuery,
    setSearchQuery,
    filters,
    setFilters,
    sortConfig,
    handleSort,
  } = useTable(filteredByTab)

  const typeOptions = [
    { value: 'all', label: 'All Types' },
    ...transactionTypes,
  ]

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    ...transactionStatuses,
  ]

  const getTypeIcon = (type) => {
    switch (type) {
      case 'sale':
      case 'payout':
        return <ArrowUpRight className="w-4 h-4" />
      case 'deposit':
      case 'royalty':
        return <ArrowDownLeft className="w-4 h-4" />
      case 'withdrawal':
        return <ArrowUpRight className="w-4 h-4" />
      case 'refund':
        return <RefreshCw className="w-4 h-4" />
      case 'mint':
        return <Coins className="w-4 h-4" />
      default:
        return <DollarSign className="w-4 h-4" />
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4" />
      case 'pending':
        return <Clock className="w-4 h-4" />
      case 'processing':
        return <RefreshCw className="w-4 h-4" />
      case 'failed':
        return <XCircle className="w-4 h-4" />
      default:
        return null
    }
  }

  const formatCurrency = (amount, decimals = 2) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(amount)
  }

  const columns = [
    {
      key: 'id',
      label: 'Transaction',
      sortable: true,
      render: (value, row) => (
        <div className="max-w-[140px]">
          <p className="font-medium text-white text-xs font-mono truncate">{value}</p>
          <p className="text-xs text-gray-400">{formatDate(row.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'type',
      label: 'Type',
      render: (value) => (
        <Badge variant={getTransactionTypeColor(value)} icon={getTypeIcon(value)}>
          {getTransactionTypeLabel(value)}
        </Badge>
      ),
    },
    {
      key: 'from',
      label: 'From',
      render: (value) => (
        <div className="flex items-center gap-2">
          {value.avatar ? (
            <img
              src={getImageUrl(value.avatar)}
              alt={value.name}
              className="w-8 h-8 rounded-full object-cover"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
              <Wallet className="w-4 h-4 text-primary" />
            </div>
          )}
          <div>
            <p className="text-sm text-white truncate max-w-[100px]">{value.name}</p>
            {value.wallet && (
              <div className="flex items-center gap-1">
                <p className="text-xs text-gray-500 font-mono">
                  {value.wallet.slice(0, 4)}...{value.wallet.slice(-4)}
                </p>
                <button
                  onClick={async (e) => {
                    e.stopPropagation()
                    const ok = await copyToClipboard(value.wallet)
                    if (ok) toast.success('Address copied!')
                  }}
                  className="p-0.5 text-gray-500 hover:text-white"
                >
                  <Copy className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'to',
      label: 'To',
      render: (value) => (
        <div className="flex items-center gap-2">
          {value.avatar ? (
            <img
              src={getImageUrl(value.avatar)}
              alt={value.name}
              className="w-8 h-8 rounded-full object-cover"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-secondary/20 flex items-center justify-center">
              <Wallet className="w-4 h-4 text-secondary" />
            </div>
          )}
          <div>
            <p className="text-sm text-white truncate max-w-[100px]">{value.name}</p>
            {value.wallet && (
              <div className="flex items-center gap-1">
                <p className="text-xs text-gray-500 font-mono">
                  {value.wallet.slice(0, 4)}...{value.wallet.slice(-4)}
                </p>
                <button
                  onClick={async (e) => {
                    e.stopPropagation()
                    const ok = await copyToClipboard(value.wallet)
                    if (ok) toast.success('Address copied!')
                  }}
                  className="p-0.5 text-gray-500 hover:text-white"
                >
                  <Copy className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      sortable: true,
      render: (value, row) => (
        <div className="text-right">
          <p className="font-medium text-white">{(value || 0).toFixed(2)} {row.currency}</p>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (value) => (
        <Badge variant={getTransactionStatusColor(value)} icon={getStatusIcon(value)}>
          {(value || 'unknown').charAt(0).toUpperCase() + (value || 'unknown').slice(1)}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: '',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          {row.txHash && (
            <Tooltip content="View on Explorer">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  window.open(`https://solscan.io/tx/${row.txHash}`, '_blank')
                }}
                className="p-2 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg"
              >
                <ExternalLink className="w-4 h-4" />
              </button>
            </Tooltip>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header with Refresh */}
      <div className="flex items-center justify-end">
        <Button
          variant="outline"
          icon={RefreshCw}
          size="sm"
          loading={refreshing}
          onClick={() => fetchTransactions(true)}
        >
          Refresh
        </Button>
      </div>

      {/* Wallet Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Transactions</p>
              <p className="text-2xl font-bold text-white mt-1">
                {stats.total}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {stats.completed} completed
              </p>
            </div>
            <div className="p-3 rounded-xl bg-primary/10">
              <Wallet className="w-6 h-6 text-primary" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Volume</p>
              <p className="text-2xl font-bold text-white mt-1">
                {stats.totalVolume.toFixed(2)} SOL
              </p>
              <p className="text-sm text-success mt-1 flex items-center gap-1">
                <TrendingUp className="w-4 h-4" />
                From all transactions
              </p>
            </div>
            <div className="p-3 rounded-xl bg-success/10">
              <DollarSign className="w-6 h-6 text-success" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Completed</p>
              <p className="text-2xl font-bold text-success mt-1">
                {stats.completed}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Successful transactions
              </p>
            </div>
            <div className="p-3 rounded-xl bg-secondary/10">
              <CheckCircle className="w-6 h-6 text-success" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Failed</p>
              <p className="text-2xl font-bold text-error mt-1">
                {stats.failed}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Failed transactions
              </p>
            </div>
            <div className="p-3 rounded-xl bg-error/10">
              <XCircle className="w-6 h-6 text-error" />
            </div>
          </div>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Filters only - no inline search (navbar handles it) */}
      <Card>
        <div className="flex flex-wrap gap-3">
          <select
            value={filters.type || 'all'}
            onChange={(e) => setFilters({ ...filters, type: e.target.value === 'all' ? '' : e.target.value })}
            className="px-4 py-2.5 pr-10 bg-dark-700 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            {typeOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <select
            value={filters.status || 'all'}
            onChange={(e) => setFilters({ ...filters, status: e.target.value === 'all' ? '' : e.target.value })}
            className="px-4 py-2.5 pr-10 bg-dark-700 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            {statusOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </Card>

      {/* Table */}
      <Card padding="none">
        <DataTable
          columns={columns}
          data={paginatedData}
          loading={loading}
          sortConfig={sortConfig}
          onSort={handleSort}
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={setItemsPerPage}
          emptyIcon={Wallet}
          emptyTitle="No transactions found"
          emptyDescription="Try adjusting your search or filters"
        />
      </Card>
    </div>
  )
}

export default TransactionList
