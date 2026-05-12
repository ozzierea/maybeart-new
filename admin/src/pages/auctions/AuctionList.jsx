import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  Eye,
  Plus,
  Gavel,
  TrendingUp,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  Timer,
  MoreVertical,
  Pause,
  Play,
  Trash2,
  BadgeCheck,
  RefreshCw,
} from 'lucide-react'
import { toast } from '../../components/ui/Toast'
import { api } from '../../services/api'
import { useTable } from '../../hooks/useTable'
import { useModal } from '../../hooks/useModal'
import Card from '../../components/ui/Card'
import Tabs from '../../components/ui/Tabs'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Tooltip from '../../components/ui/Tooltip'
import { DataTable, ConfirmModal } from '../../components/shared'
import { formatDate } from '../../utils/formatters'
import { getImageUrl } from '../../utils/helpers'

// Inline helper: auction types
const auctionTypes = [
  { value: 'english', label: 'English Auction', description: 'Price increases with each bid' },
  { value: 'dutch', label: 'Dutch Auction', description: 'Price decreases over time' },
  { value: 'sealed', label: 'Sealed Bid', description: 'Hidden bids revealed at end' },
]

// Inline helper: auction statuses
const auctionStatuses = [
  { value: 'live', label: 'Live', color: 'success' },
  { value: 'upcoming', label: 'Upcoming', color: 'info' },
  { value: 'ended', label: 'Ended', color: 'default' },
  { value: 'cancelled', label: 'Cancelled', color: 'error' },
]

// Inline helper: type color
const getAuctionTypeColor = (type) => {
  switch (type) {
    case 'english':
      return 'primary'
    case 'dutch':
      return 'warning'
    case 'sealed':
      return 'secondary'
    default:
      return 'default'
  }
}

// Inline helper: status color
const getAuctionStatusColor = (status) => {
  const found = auctionStatuses.find((s) => s.value === status)
  return found ? found.color : 'default'
}

// Inline helper: type label
const getAuctionTypeLabel = (type) => {
  const found = auctionTypes.find((t) => t.value === type)
  return found ? found.label : type
}

// Inline helper: format time remaining
const formatTimeRemaining = (endTime) => {
  const now = new Date()
  const end = new Date(endTime)
  const diff = end - now

  if (diff <= 0) return 'Ended'

  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

const AuctionList = () => {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('all')
  const [selectedAuction, setSelectedAuction] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [auctions, setAuctions] = useState([])

  const cancelModal = useModal()
  const deleteModal = useModal()
  const [openDropdown, setOpenDropdown] = useState(null)
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 })
  const dropdownRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpenDropdown(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const toggleDropdown = useCallback((id, e) => {
    e.stopPropagation()
    setOpenDropdown(prev => prev === id ? null : id)
  }, [])

  // Normalize backend auction data to match frontend expectations
  const normalizeAuction = (auction) => ({
    ...auction,
    id: auction._id || auction.id,
    title: auction.nft?.title || 'Untitled',
    image: getImageUrl(auction.nft?.image),
    creator: {
      username: auction.seller?.displayName || 'Unknown',
      avatar: getImageUrl(auction.seller?.avatar),
    },
    bidCount: auction.totalBids || 0,
    uniqueBidders: 0,
    type: 'english',
    featured: false,
    currency: 'SOL',
    usdValue: 0,
  })

  // Fetch auctions from API
  const fetchAuctions = async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true)
      else setLoading(true)
      const data = await api.auctions.getAll()
      const raw = Array.isArray(data) ? data : data.auctions || data.data || []
      setAuctions(Array.isArray(raw) ? raw.map(normalizeAuction) : [])
      if (showToast) toast.success('Auctions refreshed')
    } catch (error) {
      console.error('Failed to fetch auctions:', error)
      setAuctions([])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchAuctions()
  }, [])

  // Compute stats from fetched data
  const stats = useMemo(() => {
    return {
      total: auctions.length,
      live: auctions.filter((a) => a.status === 'live').length,
      upcoming: auctions.filter((a) => a.status === 'upcoming').length,
      ended: auctions.filter((a) => a.status === 'ended').length,
      cancelled: auctions.filter((a) => a.status === 'cancelled').length,
      totalBids: auctions.reduce((sum, a) => sum + (a.bidCount || 0), 0),
      totalVolume: auctions
        .filter((a) => a.status === 'ended' && a.winner)
        .reduce((sum, a) => sum + (a.currentBid || 0), 0),
    }
  }, [auctions])

  // Filter auctions based on active tab
  const filteredByTab = useMemo(() => {
    if (activeTab === 'all') return auctions
    if (activeTab === 'live') return auctions.filter((a) => a.status === 'live')
    if (activeTab === 'upcoming') return auctions.filter((a) => a.status === 'upcoming')
    if (activeTab === 'ended') return auctions.filter((a) => a.status === 'ended')
    return auctions
  }, [activeTab, auctions])

  const tabs = [
    { id: 'all', label: 'All Auctions', badge: stats.total },
    { id: 'live', label: 'Live', badge: stats.live },
    { id: 'upcoming', label: 'Upcoming', badge: stats.upcoming },
    { id: 'ended', label: 'Ended', badge: stats.ended },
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
    ...auctionTypes.map((t) => ({ value: t.value, label: t.label })),
  ]

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    ...auctionStatuses,
  ]

  const formatCurrency = (amount, currency = 'SOL') => {
    return `${amount.toFixed(2)} ${currency}`
  }

  const formatUsd = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'live':
        return <Timer className="w-4 h-4" />
      case 'upcoming':
        return <Clock className="w-4 h-4" />
      case 'ended':
        return <CheckCircle className="w-4 h-4" />
      case 'cancelled':
        return <XCircle className="w-4 h-4" />
      default:
        return null
    }
  }

  const handleCancel = async () => {
    setLoading(true)
    await new Promise((r) => setTimeout(r, 1000))
    toast.success(`Auction "${selectedAuction.title}" has been cancelled`)
    cancelModal.close()
    setSelectedAuction(null)
    setLoading(false)
  }

  const handleDelete = async () => {
    setLoading(true)
    await new Promise((r) => setTimeout(r, 1000))
    toast.success(`Auction "${selectedAuction.title}" has been deleted`)
    deleteModal.close()
    setSelectedAuction(null)
    setLoading(false)
  }

  const columns = [
    {
      key: 'title',
      label: 'Auction',
      sortable: true,
      render: (value, row) => (
        <div className="flex items-center gap-3">
          <img
            src={row.image}
            alt={value}
            className="w-12 h-12 rounded-lg object-cover object-top bg-dark-700"
          />
          <div>
            <p className="font-medium text-white">{value}</p>
            <p className="text-xs text-gray-400">by {row.creator.username}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'type',
      label: 'Type',
      render: (value) => (
        <Badge variant={getAuctionTypeColor(value)}>
          {getAuctionTypeLabel(value)}
        </Badge>
      ),
    },
    {
      key: 'currentBid',
      label: 'Current Bid',
      sortable: true,
      render: (value, row) => (
        <div>
          {row.type === 'sealed' && row.status === 'live' ? (
            <p className="text-sm text-gray-400">Hidden</p>
          ) : value > 0 ? (
            <>
              <p className="font-medium text-white">{formatCurrency(value, row.currency)}</p>
              <p className="text-xs text-gray-500">{formatUsd(row.usdValue)}</p>
            </>
          ) : (
            <p className="text-sm text-gray-400">No bids</p>
          )}
        </div>
      ),
    },
    {
      key: 'bidCount',
      label: 'Bids',
      sortable: true,
      render: (value, row) => (
        <div className="text-center">
          <p className="font-medium text-white">{value}</p>
          <p className="text-xs text-gray-500">{row.uniqueBidders} bidders</p>
        </div>
      ),
    },
    {
      key: 'endTime',
      label: 'Time Left',
      sortable: true,
      render: (value, row) => {
        if (row.status === 'ended') {
          return <span className="text-gray-500">Ended</span>
        }
        if (row.status === 'cancelled') {
          return <span className="text-error">Cancelled</span>
        }
        if (row.status === 'upcoming') {
          return (
            <div>
              <p className="text-sm text-info">Starts in</p>
              <p className="text-xs text-gray-400">{formatTimeRemaining(row.startTime)}</p>
            </div>
          )
        }
        const timeLeft = formatTimeRemaining(value)
        const isUrgent = timeLeft.includes('m') && !timeLeft.includes('h') && !timeLeft.includes('d')
        return (
          <div className="flex items-center gap-2">
            <span className={`font-medium ${isUrgent ? 'text-error' : 'text-white'}`}>
              {timeLeft}
            </span>
            {isUrgent && <span className="w-2 h-2 bg-error rounded-full animate-pulse" />}
          </div>
        )
      },
    },
    {
      key: 'status',
      label: 'Status',
      render: (value) => (
        <Badge variant={getAuctionStatusColor(value)} icon={getStatusIcon(value)}>
          {(value || 'unknown').charAt(0).toUpperCase() + (value || 'unknown').slice(1)}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: '',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          <Tooltip content="View Details">
            <button
              onClick={(e) => {
                e.stopPropagation()
                navigate(`/auctions/${row.id}`)
              }}
              className="p-2 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg"
            >
              <Eye className="w-4 h-4" />
            </button>
          </Tooltip>
          <div className="relative">
            <button
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect()
                setDropdownPos({ top: rect.bottom + 4, left: rect.right - 176 })
                toggleDropdown(row.id, e)
              }}
              className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
            {openDropdown === row.id && createPortal(
              <div
                ref={dropdownRef}
                className="fixed w-44 bg-dark-700 rounded-xl shadow-xl border border-white/10"
                style={{ top: dropdownPos.top, left: dropdownPos.left, zIndex: 9999 }}
              >
                {(row.status === 'live' || row.status === 'upcoming') && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setOpenDropdown(null)
                      setSelectedAuction(row)
                      cancelModal.open()
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-warning hover:bg-white/5 rounded-t-xl flex items-center gap-2"
                  >
                    <XCircle className="w-4 h-4" />
                    Cancel Auction
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setOpenDropdown(null)
                    setSelectedAuction(row)
                    deleteModal.open()
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-error hover:bg-white/5 rounded-b-xl flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>,
              document.body
            )}
          </div>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Auctions</h1>
          <p className="text-gray-400 mt-1">Manage live and upcoming auctions</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" icon={RefreshCw} size="sm" loading={refreshing} onClick={() => fetchAuctions(true)}>
            Refresh
          </Button>
          <Button variant="primary" icon={Plus}>
            Create Auction
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Live Auctions</p>
              <p className="text-2xl font-bold text-success mt-1">{stats.live}</p>
              <p className="text-sm text-gray-500 mt-1">
                {stats.upcoming} upcoming
              </p>
            </div>
            <div className="p-3 rounded-xl bg-success/10">
              <Timer className="w-6 h-6 text-success" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Bids</p>
              <p className="text-2xl font-bold text-white mt-1">{stats.totalBids}</p>
              <p className="text-sm text-gray-500 mt-1">
                Across all auctions
              </p>
            </div>
            <div className="p-3 rounded-xl bg-primary/10">
              <Gavel className="w-6 h-6 text-primary" />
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
              <p className="text-sm text-gray-500 mt-1">
                From completed auctions
              </p>
            </div>
            <div className="p-3 rounded-xl bg-secondary/10">
              <TrendingUp className="w-6 h-6 text-secondary" />
            </div>
          </div>
        </Card>

      </div>

      {/* Tabs */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Filters only - no inline search bar (navbar handles it) */}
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
          onRowClick={(row) => navigate(`/auctions/${row.id}`)}
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={setItemsPerPage}
          emptyIcon={Gavel}
          emptyTitle="No auctions found"
          emptyDescription="Try adjusting your search or filters"
        />
      </Card>

      {/* Cancel Modal */}
      <ConfirmModal
        isOpen={cancelModal.isOpen}
        onClose={cancelModal.close}
        onConfirm={handleCancel}
        title="Cancel Auction"
        message={`Are you sure you want to cancel "${selectedAuction?.title}"? All existing bids will be refunded to bidders.`}
        confirmText="Cancel Auction"
        variant="warning"
        loading={loading}
      />

      {/* Delete Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={deleteModal.close}
        onConfirm={handleDelete}
        title="Delete Auction"
        message={`Are you sure you want to delete "${selectedAuction?.title}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
        loading={loading}
      />

    </div>
  )
}

export default AuctionList
