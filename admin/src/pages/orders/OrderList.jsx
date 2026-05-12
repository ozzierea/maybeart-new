import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Eye,
  Package,
  Truck,
  CheckCircle,
  XCircle,
  AlertTriangle,
  CreditCard,
  Wallet,
  ShoppingBag,
  RefreshCw,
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
import { formatDate, formatCurrency, formatSOL } from '../../utils/formatters'
import { getImageUrl } from '../../utils/helpers'

const OrderList = () => {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('all')
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  // Normalize backend order data to match frontend expectations
  const normalizeOrder = (order) => ({
    ...order,
    id: order._id || order.id,
    items: [{
      image: getImageUrl(order.nft?.image),
      title: order.nft?.title || 'Unknown',
      type: order.nft?.type || 'digital',
    }],
    buyer: {
      name: order.buyer?.displayName || order.buyer?.walletAddress || 'Unknown',
      username: order.buyer?.displayName || 'Unknown',
      avatar: getImageUrl(order.buyer?.avatar),
    },
    seller: {
      name: order.seller?.displayName || order.seller?.walletAddress || 'Unknown',
      username: order.seller?.displayName || 'Unknown',
      avatar: getImageUrl(order.seller?.avatar),
    },
    total: order.price || 0,
    type: order.nft?.type || 'digital',
    currency: 'SOL',
    paymentStatus: order.escrow?.status === 'released' ? 'completed' : order.escrow?.status || 'pending',
  })

  const fetchOrders = async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true)
      else setLoading(true)
      const data = await api.orders.getAll()
      const raw = Array.isArray(data) ? data : data.orders || data.data || []
      setOrders(raw.map(normalizeOrder))
      if (showToast) toast.success('Orders refreshed')
    } catch (error) {
      console.error('Failed to fetch orders:', error)
      setOrders([])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  const getOrderStatusColor = (status) => {
    const colors = { pending: 'warning', processing: 'info', shipped: 'secondary', delivered: 'success', cancelled: 'error', refunded: 'error' }
    return colors[status] || 'default'
  }

  const getPaymentStatusColor = (status) => {
    const colors = { pending: 'warning', completed: 'success', failed: 'error', refunded: 'warning' }
    return colors[status] || 'default'
  }

  // Filter orders based on active tab
  const filteredByTab = useMemo(() => {
    if (activeTab === 'all') return orders
    if (activeTab === 'physical') return orders.filter((o) => o.type === 'physical')
    if (activeTab === 'digital') return orders.filter((o) => o.type === 'digital')
    if (activeTab === 'pending') return orders.filter((o) => o.status === 'pending' || o.status === 'processing')
    if (activeTab === 'shipped') return orders.filter((o) => o.status === 'shipped')
    if (activeTab === 'disputed') return orders.filter((o) => o.status === 'disputed')
    return orders
  }, [activeTab, orders])

  const stats = useMemo(() => {
    if (!orders.length) return { total: 0, physical: 0, digital: 0, pending: 0, processing: 0, shipped: 0, disputed: 0 }
    return {
      total: orders.length,
      physical: orders.filter((o) => o.type === 'physical').length,
      digital: orders.filter((o) => o.type === 'digital').length,
      pending: orders.filter((o) => o.status === 'pending').length,
      processing: orders.filter((o) => o.status === 'processing').length,
      shipped: orders.filter((o) => o.status === 'shipped').length,
      disputed: orders.filter((o) => o.status === 'disputed').length,
    }
  }, [orders])

  const tabs = [
    { id: 'all', label: 'All Orders', badge: stats.total },
    { id: 'physical', label: 'Physical', badge: stats.physical },
    { id: 'digital', label: 'Digital', badge: stats.digital },
    { id: 'pending', label: 'Pending', badge: stats.pending + stats.processing },
    { id: 'shipped', label: 'Shipped', badge: stats.shipped },
    { id: 'disputed', label: 'Disputed', badge: stats.disputed },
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

  const statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'pending', label: 'Pending' },
    { value: 'processing', label: 'Processing' },
    { value: 'shipped', label: 'Shipped' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'disputed', label: 'Disputed' },
  ]

  const paymentOptions = [
    { value: 'all', label: 'All Payment Status' },
    { value: 'paid', label: 'Paid' },
    { value: 'pending', label: 'Pending' },
    { value: 'refunded', label: 'Refunded' },
    { value: 'held', label: 'Held' },
  ]

  const typeOptions = [
    { value: 'all', label: 'All Types' },
    { value: 'physical', label: 'Physical' },
    { value: 'digital', label: 'Digital' },
  ]

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <Package className="w-4 h-4" />
      case 'processing':
        return <Package className="w-4 h-4" />
      case 'shipped':
        return <Truck className="w-4 h-4" />
      case 'delivered':
        return <CheckCircle className="w-4 h-4" />
      case 'completed':
        return <CheckCircle className="w-4 h-4" />
      case 'cancelled':
        return <XCircle className="w-4 h-4" />
      case 'disputed':
        return <AlertTriangle className="w-4 h-4" />
      default:
        return null
    }
  }

  const columns = [
    {
      key: 'orderNumber',
      label: 'Order',
      sortable: true,
      render: (value, row) => (
        <div>
          <p className="font-medium text-white">{value}</p>
          <p className="text-xs text-gray-400">{formatDate(row.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'items',
      label: 'Item',
      render: (value) => (
        <div className="flex items-center gap-3">
          <img
            src={value[0]?.image}
            alt={value[0]?.title}
            className="w-10 h-10 rounded-lg object-cover object-top bg-dark-700"
          />
          <div>
            <p className="text-sm text-white truncate max-w-[150px]">{value[0]?.title}</p>
            <p className="text-xs text-gray-400">
              {value[0]?.type === 'digital' ? 'Digital' : 'Physical'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'buyer',
      label: 'Buyer',
      render: (value) => (
        <div className="flex items-center gap-2">
          {getImageUrl(value.avatar) ? (
            <img
              src={getImageUrl(value.avatar)}
              alt={value.name}
              className="w-6 h-6 rounded-full object-cover"
            />
          ) : (
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <span className="text-white font-semibold text-xs">{value.name?.charAt(0) || '?'}</span>
            </div>
          )}
          <span className="text-sm text-gray-300">{value.username}</span>
        </div>
      ),
    },
    {
      key: 'seller',
      label: 'Seller',
      render: (value) => (
        <div className="flex items-center gap-2">
          {getImageUrl(value.avatar) ? (
            <img
              src={getImageUrl(value.avatar)}
              alt={value.name}
              className="w-6 h-6 rounded-full object-cover"
            />
          ) : (
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <span className="text-white font-semibold text-xs">{value.name?.charAt(0) || '?'}</span>
            </div>
          )}
          <span className="text-sm text-gray-300">{value.username}</span>
        </div>
      ),
    },
    {
      key: 'total',
      label: 'Total',
      sortable: true,
      render: (value, row) => (
        <span className="font-medium text-white">
          {row.currency === 'SOL' ? formatSOL(value) : formatCurrency(value)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (value) => (
        <Badge variant={getOrderStatusColor(value)} icon={getStatusIcon(value)}>
          {(value || 'unknown').charAt(0).toUpperCase() + (value || 'unknown').slice(1)}
        </Badge>
      ),
    },
    {
      key: 'paymentStatus',
      label: 'Payment',
      render: (value, row) => (
        <div className="flex items-center gap-2">
          {row.transaction?.method === 'card' ? (
            <CreditCard className="w-4 h-4 text-gray-500" />
          ) : (
            <Wallet className="w-4 h-4 text-gray-500" />
          )}
          <Badge variant={getPaymentStatusColor(value)} size="sm">
            {(value || 'unknown').charAt(0).toUpperCase() + (value || 'unknown').slice(1)}
          </Badge>
        </div>
      ),
    },
    {
      key: 'actions',
      label: '',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          <Tooltip content="View Order">
            <button
              onClick={(e) => {
                e.stopPropagation()
                navigate(`/orders/${row.id}`)
              }}
              className="p-2 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg"
            >
              <Eye className="w-4 h-4" />
            </button>
          </Tooltip>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Tabs + Refresh */}
      <div className="flex items-center justify-between gap-4">
        <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
        <Button variant="outline" icon={RefreshCw} size="sm" loading={refreshing} onClick={() => fetchOrders(true)}>
          Refresh
        </Button>
      </div>

      {/* Filters only - no inline search bar (navbar handles it) */}
      <Card>
        <div className="flex flex-wrap gap-3">
          <select
            value={filters.status || 'all'}
            onChange={(e) => setFilters({ ...filters, status: e.target.value === 'all' ? '' : e.target.value })}
            className="px-4 py-2.5 pr-10 bg-dark-700 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            {statusOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <select
            value={filters.paymentStatus || 'all'}
            onChange={(e) => setFilters({ ...filters, paymentStatus: e.target.value === 'all' ? '' : e.target.value })}
            className="px-4 py-2.5 pr-10 bg-dark-700 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            {paymentOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <select
            value={filters.type || 'all'}
            onChange={(e) => setFilters({ ...filters, type: e.target.value === 'all' ? '' : e.target.value })}
            className="px-4 py-2.5 pr-10 bg-dark-700 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            {typeOptions.map(opt => (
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
          onRowClick={(row) => navigate(`/orders/${row.id}`)}
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={setItemsPerPage}
          emptyIcon={ShoppingBag}
          emptyTitle="No orders found"
          emptyDescription="Try adjusting your search or filters"
        />
      </Card>
    </div>
  )
}

export default OrderList
