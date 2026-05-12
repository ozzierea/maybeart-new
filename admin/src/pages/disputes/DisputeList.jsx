import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Eye,
  CheckCircle,
  Clock,
  DollarSign,
  Package,
  Calendar,
  RefreshCw,
} from 'lucide-react'
import { toast } from '../../components/ui/Toast'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/Badge'
import { StatsCard } from '../../components/shared'
import { formatDate, formatCurrency } from '../../utils/formatters'
import { api } from '../../services/api'
import { getImageUrl } from '../../utils/helpers'

const DisputeList = () => {
  const [disputes, setDisputes] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')

  // Normalize backend dispute data to match frontend expectations
  const normalizeDispute = (dispute) => ({
    ...dispute,
    id: dispute._id || dispute.id,
    orderNumber: dispute.order?.orderNumber || '',
    buyer: {
      name: dispute.order?.buyer?.displayName || dispute.order?.buyer?.walletAddress || 'Unknown',
      avatar: getImageUrl(dispute.order?.buyer?.avatar),
    },
    seller: {
      name: dispute.order?.seller?.displayName || dispute.order?.seller?.walletAddress || 'Unknown',
      avatar: getImageUrl(dispute.order?.seller?.avatar),
    },
    item: {
      title: dispute.order?.nft?.title || 'Unknown',
      image: getImageUrl(dispute.order?.nft?.image),
    },
    amount: dispute.order?.price || 0,
    currency: 'SOL',
    category: dispute.reason || 'general',
    type: dispute.order?.nft?.type || 'digital',
  })

  const fetchDisputes = async (showToast = false) => {
    if (showToast) setRefreshing(true)
    else setLoading(true)
    try {
      const data = await api.orders.getAllDisputes()
      const raw = Array.isArray(data) ? data : data.data || []
      setDisputes(raw.map(normalizeDispute))
      if (showToast) toast.success('Disputes refreshed')
    } catch (error) {
      console.error('Failed to fetch disputes:', error)
      setDisputes([])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchDisputes()
  }, [])

  const stats = useMemo(() => {
    const open = disputes.filter((d) => d.status === 'open').length
    const investigating = disputes.filter((d) => d.status === 'investigating').length
    const resolved = disputes.filter((d) => d.status === 'resolved').length
    return { total: disputes.length, open, investigating, resolved }
  }, [disputes])

  const filteredDisputes = useMemo(() => {
    return disputes.filter((dispute) => {
      const matchesStatus = statusFilter === 'all' || dispute.status === statusFilter
      const matchesCategory = categoryFilter === 'all' || dispute.category === categoryFilter
      return matchesStatus && matchesCategory
    })
  }, [disputes, statusFilter, categoryFilter])

  const getStatusBadge = (status) => {
    const styles = {
      open: 'warning',
      investigating: 'info',
      resolved: 'success',
    }
    return <Badge variant={styles[status]}>{(status || 'unknown').charAt(0).toUpperCase() + (status || 'unknown').slice(1)}</Badge>
  }

  const getCategoryLabel = (category) => {
    const labels = {
      item_not_as_described: 'Item Not As Described',
      damaged_item: 'Damaged Item',
      item_not_received: 'Item Not Received',
      buyer_remorse: 'Buyer Remorse',
      copyright: 'Copyright Issue',
    }
    return labels[category] || category
  }

  return (
    <div className="space-y-6">
      {/* Header with Refresh */}
      <div className="flex items-center justify-end">
        <Button variant="outline" icon={RefreshCw} size="sm" loading={refreshing} onClick={() => fetchDisputes(true)}>
          Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Disputes"
          value={stats.total}
          icon={AlertTriangle}
          color="primary"
        />
        <StatsCard
          title="Open"
          value={stats.open}
          icon={Clock}
          color="warning"
        />
        <StatsCard
          title="Investigating"
          value={stats.investigating}
          icon={Eye}
          color="info"
        />
        <StatsCard
          title="Resolved"
          value={stats.resolved}
          icon={CheckCircle}
          color="success"
        />
      </div>

      {/* Filters only - no search bar (navbar handles it) */}
      <Card>
        <div className="flex flex-wrap gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-3 pr-10 bg-dark-700 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <option value="all">All Status</option>
            <option value="open">Open</option>
            <option value="investigating">Investigating</option>
            <option value="resolved">Resolved</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-3 pr-10 bg-dark-700 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <option value="all">All Categories</option>
            <option value="item_not_as_described">Item Not As Described</option>
            <option value="damaged_item">Damaged Item</option>
            <option value="item_not_received">Item Not Received</option>
            <option value="buyer_remorse">Buyer Remorse</option>
            <option value="copyright">Copyright Issue</option>
          </select>
        </div>
      </Card>

      {/* Disputes List */}
      <div className="space-y-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={`skeleton-${i}`}>
              <div className="flex flex-col lg:flex-row gap-4 animate-pulse">
                <div className="w-20 h-20 rounded-xl bg-white/10" />
                <div className="flex-1 space-y-3">
                  <div className="h-4 w-1/3 rounded bg-white/10" />
                  <div className="h-3 w-2/3 rounded bg-white/10" />
                  <div className="h-3 w-1/2 rounded bg-white/10" />
                </div>
                <div className="lg:w-48 space-y-3">
                  <div className="h-8 w-full rounded bg-white/10" />
                  <div className="h-8 w-full rounded bg-white/10" />
                </div>
              </div>
            </Card>
          ))
        ) : filteredDisputes.length === 0 ? (
          <Card>
            <div className="text-center py-8">
              <AlertTriangle className="w-12 h-12 text-gray-500 mx-auto mb-3" />
              <p className="text-gray-400">No disputes found</p>
            </div>
          </Card>
        ) : filteredDisputes.map((dispute) => (
          <Card key={dispute.id} className="hover:border-primary/30 transition-colors">
            <div className="flex flex-col lg:flex-row gap-4">
              {/* Item Image */}
              <div className="flex-shrink-0">
                <img
                  src={dispute.item.image}
                  alt={dispute.item.title}
                  className="w-20 h-20 rounded-xl object-cover object-top"
                />
              </div>

              {/* Main Info */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="font-semibold text-white">{dispute.id}</span>
                  {getStatusBadge(dispute.status)}
                  <Badge variant={dispute.type === 'digital' ? 'info' : 'warning'}>
                    {dispute.type}
                  </Badge>
                </div>

                <p className="text-gray-300 mb-2">{dispute.reason}</p>
                <p className="text-sm text-gray-500 mb-3">
                  Category: {getCategoryLabel(dispute.category)}
                </p>

                <div className="flex flex-wrap gap-4 text-sm">
                  <div className="flex items-center gap-2 text-gray-400">
                    <Package className="w-4 h-4" />
                    <span>{dispute.item.title}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-400">
                    <DollarSign className="w-4 h-4" />
                    <span>{formatCurrency(dispute.amount, dispute.currency)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-400">
                    <Calendar className="w-4 h-4" />
                    <span>{formatDate(dispute.createdAt)}</span>
                  </div>
                </div>
              </div>

              {/* Buyer & Seller */}
              <div className="flex flex-col gap-3 lg:w-48">
                <div className="flex items-center gap-2">
                  {dispute.buyer.avatar ? (
                    <img
                      src={dispute.buyer.avatar}
                      alt={dispute.buyer.name}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                      <span className="text-white font-semibold text-xs">{dispute.buyer.name?.charAt(0) || '?'}</span>
                    </div>
                  )}
                  <div>
                    <p className="text-xs text-gray-500">Buyer</p>
                    <p className="text-sm text-white">{dispute.buyer.name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {dispute.seller.avatar ? (
                    <img
                      src={dispute.seller.avatar}
                      alt={dispute.seller.name}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                      <span className="text-white font-semibold text-xs">{dispute.seller.name?.charAt(0) || '?'}</span>
                    </div>
                  )}
                  <div>
                    <p className="text-xs text-gray-500">Seller</p>
                    <p className="text-sm text-white">{dispute.seller.name}</p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                <Link to={`/disputes/${dispute.id}`}>
                  <Button variant="outline" size="sm" icon={Eye}>
                    View
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}

export default DisputeList
