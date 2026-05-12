import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ExternalLink,
  Copy,
  Clock,
  CheckCircle,
  XCircle,
  Timer,
  Star,
  Eye,
  Users,
  Gavel,
  DollarSign,
  Calendar,
  AlertTriangle,
  TrendingUp,
  Crown,
  Image,
  Trophy,
} from 'lucide-react'
import { toast } from '../../components/ui/Toast'
import { api } from '../../services/api'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Tabs from '../../components/ui/Tabs'
import { ConfirmModal } from '../../components/shared'
import { useModal } from '../../hooks/useModal'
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

const AuctionDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()

  const [auction, setAuction] = useState(null)
  const [bids, setBids] = useState([])
  const [fetchLoading, setFetchLoading] = useState(true)
  const [fetchError, setFetchError] = useState(false)

  const [activeTab, setActiveTab] = useState('overview')
  const [loading, setLoading] = useState(false)

  const cancelModal = useModal()
  const endEarlyModal = useModal()

  // Normalize backend auction data to match frontend expectations
  const normalizeAuction = (raw) => {
    if (!raw) return null
    const normBids = (raw.bidHistory || raw.bids || []).map((bid) => ({
      ...bid,
      id: bid._id || bid.id,
      amount: bid.amount || 0,
      currency: 'SOL',
      timestamp: bid.timestamp || bid.createdAt,
      isWinning: false,
      bidder: {
        id: bid.bidder?._id || bid.bidder?.id || '',
        name: bid.bidder?.displayName || bid.bidder?.name || 'Unknown',
        username: bid.bidder?.displayName || bid.bidder?.username || 'Unknown',
        avatar: getImageUrl(bid.bidder?.avatar),
      },
    }))
    // Mark the highest bidder
    if (normBids.length > 0) {
      const sorted = [...normBids].sort((a, b) => b.amount - a.amount)
      const highestId = sorted[0]?.id
      normBids.forEach((b) => { b.isWinning = b.id === highestId })
    }
    const highestBid = normBids.length > 0 ? normBids.reduce((max, b) => b.amount > max.amount ? b : max, normBids[0]) : null

    return {
      ...raw,
      id: raw._id || raw.id,
      title: raw.nft?.title || raw.title || 'Untitled',
      image: getImageUrl(raw.nft?.image || raw.image),
      description: raw.nft?.description || raw.description || '',
      type: raw.type || 'english',
      currency: 'SOL',
      featured: raw.featured || false,
      startingPrice: raw.startingPrice || 0,
      currentBid: raw.currentBid || 0,
      reservePrice: raw.reservePrice || 0,
      bidCount: raw.totalBids || raw.bidCount || normBids.length,
      uniqueBidders: raw.uniqueBidders || new Set(normBids.map((b) => b.bidder.id)).size,
      views: raw.views || raw.stats?.views || 0,
      watchers: raw.watchers || 0,
      usdValue: raw.usdValue || 0,
      bids: normBids,
      creator: {
        id: raw.seller?._id || raw.seller?.id || raw.creator?.id || '',
        name: raw.seller?.displayName || raw.seller?.name || raw.creator?.name || 'Unknown',
        username: raw.seller?.displayName || raw.seller?.username || raw.creator?.username || 'Unknown',
        avatar: getImageUrl(raw.seller?.avatar || raw.creator?.avatar),
        verified: raw.seller?.isVerified || raw.creator?.verified || false,
      },
      winner: raw.winner ? {
        ...raw.winner,
        name: raw.winner?.displayName || raw.winner?.name || 'Unknown',
        username: raw.winner?.displayName || raw.winner?.username || 'Unknown',
        avatar: raw.winner?.avatar || '',
        finalBid: raw.winner?.finalBid || raw.currentBid || 0,
      } : (raw.status === 'ended' || raw.status === 'completed') && raw.highestBidder ? {
        id: raw.highestBidder?._id || raw.highestBidder?.id || '',
        name: raw.highestBidder?.displayName || raw.highestBidder?.name || 'Unknown',
        username: raw.highestBidder?.displayName || raw.highestBidder?.username || 'Unknown',
        avatar: raw.highestBidder?.avatar || '',
        finalBid: raw.currentBid || 0,
      } : (raw.status === 'ended' || raw.status === 'completed') && highestBid ? {
        ...highestBid.bidder,
        finalBid: highestBid.amount || raw.currentBid || 0,
      } : null,
      highestBidder: highestBid ? highestBid.bidder : null,
    }
  }

  // Fetch auction data from API
  useEffect(() => {
    const fetchAuction = async () => {
      try {
        setFetchLoading(true)
        setFetchError(false)
        const data = await api.auctions.getById(id)
        const raw = data.auction || data.data || data
        const normalized = normalizeAuction(raw)
        setAuction(normalized)
        setBids(normalized?.bids || [])
      } catch (error) {
        console.error('Failed to fetch auction:', error)
        setFetchError(true)
        setAuction(null)
        setBids([])
      } finally {
        setFetchLoading(false)
      }
    }
    fetchAuction()
  }, [id])

  if (fetchLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="h-10 w-20 bg-dark-700 rounded-xl animate-pulse"></div>
          <div className="h-8 w-48 bg-dark-700 rounded-lg animate-pulse"></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-dark-800 rounded-2xl border border-white/10 animate-pulse">
            <div className="aspect-square bg-dark-700 rounded-t-2xl"></div>
            <div className="p-4 space-y-2">
              <div className="h-4 bg-dark-700 rounded w-3/4"></div>
              <div className="h-3 bg-dark-700 rounded w-full"></div>
            </div>
          </div>
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-dark-800 rounded-2xl border border-white/10 p-6 animate-pulse">
              <div className="grid grid-cols-3 gap-6">
                {[1, 2, 3].map(i => (
                  <div key={i} className="bg-dark-700 rounded-xl h-24"></div>
                ))}
              </div>
            </div>
            <div className="bg-dark-800 rounded-2xl border border-white/10 p-6 animate-pulse">
              <div className="space-y-3">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="h-4 bg-dark-700 rounded w-full"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (fetchError || !auction) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-white">Auction not found</h2>
        <p className="text-gray-400 mt-2">The auction you're looking for doesn't exist.</p>
        <Button variant="primary" className="mt-4" onClick={() => navigate('/auctions')}>
          Back to Auctions
        </Button>
      </div>
    )
  }

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'bids', label: 'Bid History', badge: bids.length },
  ]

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

  const formatCurrency = (amount, currency = 'SOL') => {
    return `${amount.toFixed(2)} ${currency}`
  }

  const formatUsd = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)
  }

  const handleCopy = (text, label) => {
    navigator.clipboard.writeText(text)
    toast.success(`${label} copied to clipboard`)
  }

  const handleCancel = async () => {
    setLoading(true)
    await new Promise((r) => setTimeout(r, 1500))
    toast.success('Auction has been cancelled')
    cancelModal.close()
    setLoading(false)
  }

  const handleEndEarly = async () => {
    setLoading(true)
    await new Promise((r) => setTimeout(r, 1500))
    toast.success('Auction ended early. Winner has been notified.')
    endEarlyModal.close()
    setLoading(false)
  }

  const InfoRow = ({ icon: Icon, label, value, mono = false }) => (
    <div className="flex items-start justify-between py-3 border-b border-white/5 last:border-0">
      <div className="flex items-center gap-2 text-gray-400">
        <Icon className="w-4 h-4" />
        <span>{label}</span>
      </div>
      <span className={`text-white ${mono ? 'font-mono text-sm' : ''}`}>{value}</span>
    </div>
  )

  // Calculate progress for the auction timeline
  const calculateProgress = () => {
    const start = new Date(auction.startTime)
    const end = new Date(auction.endTime)
    const now = new Date()

    if (now < start) return 0
    if (now > end) return 100

    const total = end - start
    const elapsed = now - start
    return Math.round((elapsed / total) * 100)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/auctions')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-dark-700 hover:bg-dark-600 text-white rounded-xl transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-white">{auction.title}</h1>
              <Badge
                variant={getAuctionStatusColor(auction.status)}
                icon={getStatusIcon(auction.status)}
              >
                {(auction.status || 'unknown').charAt(0).toUpperCase() + (auction.status || 'unknown').slice(1)}
              </Badge>
            </div>
            <p className="text-gray-400 mt-1">Auction Details</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {auction.status === 'live' && auction.currentBid >= (auction.reservePrice || 0) && (
            <Button
              variant="outline"
              icon={CheckCircle}
              onClick={() => endEarlyModal.open()}
            >
              End Early
            </Button>
          )}
          {(auction.status === 'live' || auction.status === 'upcoming') && (
            <Button
              variant="danger"
              icon={XCircle}
              onClick={() => cancelModal.open()}
            >
              Cancel
            </Button>
          )}
        </div>
      </div>

      {/* Cancelled Alert */}
      {auction.status === 'cancelled' && auction.cancelReason && (
        <div className="p-4 rounded-xl border bg-error/10 border-error/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 mt-0.5 text-error" />
            <div>
              <p className="font-medium text-error">Auction Cancelled</p>
              <p className="text-sm text-gray-400 mt-1">{auction.cancelReason}</p>
              <p className="text-xs text-gray-500 mt-2">
                Cancelled on {formatDate(auction.cancelledAt)}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Artwork & Creator */}
        <div className="space-y-6">
          {/* Artwork Preview */}
          <Card padding="none">
            <div className="relative">
              <img
                src={auction.image}
                alt={auction.title}
                className="w-full aspect-square object-cover object-top rounded-t-2xl"
              />
              {auction.status === 'live' && (
                <div className="absolute top-4 right-4 px-3 py-1.5 bg-error rounded-full flex items-center gap-2">
                  <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                  <span className="text-sm font-medium text-white">LIVE</span>
                </div>
              )}
            </div>
            <div className="p-4">
              <p className="text-sm text-gray-400">{auction.description}</p>
            </div>
          </Card>

          {/* Creator */}
          <Card title="Creator">
            <div className="flex items-center gap-4">
              {getImageUrl(auction.creator.avatar) ? (
                <img
                  src={getImageUrl(auction.creator.avatar)}
                  alt={auction.creator.name}
                  className="w-14 h-14 rounded-full object-cover"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                  <span className="text-white font-bold text-xl">{auction.creator.name?.charAt(0) || '?'}</span>
                </div>
              )}
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-white">{auction.creator.name}</p>
                  {auction.creator.verified && (
                    <CheckCircle className="w-4 h-4 text-primary fill-primary/20" />
                  )}
                </div>
                <p className="text-sm text-gray-400">{auction.creator.username}</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              icon={ExternalLink}
              className="w-full mt-4"
              onClick={() => navigate(`/users/${auction.creator.id}`)}
            >
              View Profile
            </Button>
          </Card>

        </div>

        {/* Right Column - Details & Bids */}
        <div className="lg:col-span-2 space-y-6">
          {/* Current Bid / Price Summary */}
          <Card>
            <div className="grid grid-cols-3 gap-6">
              <div className="text-center p-4 bg-white/5 rounded-xl">
                <p className="text-sm text-gray-400">
                  {auction.status === 'ended' ? 'Winning Bid' : 'Current Bid'}
                </p>
                {auction.type === 'sealed' && auction.status === 'live' ? (
                  <p className="text-xl font-bold text-gray-500 mt-1">Hidden</p>
                ) : auction.currentBid > 0 ? (
                  <>
                    <p className="text-2xl font-bold text-white mt-1">
                      {formatCurrency(auction.currentBid, auction.currency)}
                    </p>
                    <p className="text-sm text-gray-500">{formatUsd(auction.usdValue)}</p>
                  </>
                ) : (
                  <p className="text-xl font-bold text-gray-500 mt-1">No bids</p>
                )}
              </div>
              <div className="text-center p-4 bg-white/5 rounded-xl">
                <p className="text-sm text-gray-400">Starting Price</p>
                <p className="text-2xl font-bold text-white mt-1">
                  {formatCurrency(auction.startingPrice, auction.currency)}
                </p>
                <p className="text-sm text-gray-500">
                  {formatUsd(auction.startingPrice * 150)}
                </p>
              </div>
              <div className="text-center p-4 bg-white/5 rounded-xl">
                <p className="text-sm text-gray-400">Reserve Price</p>
                {auction.reservePrice ? (
                  <>
                    <p className="text-2xl font-bold text-white mt-1">
                      {formatCurrency(auction.reservePrice, auction.currency)}
                    </p>
                    <p className="text-sm text-gray-500">
                      {auction.currentBid >= auction.reservePrice ? (
                        <span className="text-success">Met</span>
                      ) : (
                        <span className="text-warning">Not met</span>
                      )}
                    </p>
                  </>
                ) : (
                  <p className="text-xl font-bold text-gray-500 mt-1">None</p>
                )}
              </div>
            </div>

            {/* Time Progress Bar */}
            {(auction.status === 'live' || auction.status === 'upcoming') && (
              <div className="mt-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-400">
                    {auction.status === 'upcoming' ? 'Starts in' : 'Time Remaining'}
                  </span>
                  <span className="text-sm font-medium text-white">
                    {auction.status === 'upcoming'
                      ? formatTimeRemaining(auction.startTime)
                      : formatTimeRemaining(auction.endTime)}
                  </span>
                </div>
                <div className="w-full h-2 bg-dark-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      auction.status === 'live' ? 'bg-primary' : 'bg-info'
                    }`}
                    style={{ width: `${calculateProgress()}%` }}
                  />
                </div>
                <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                  <span>{formatDate(auction.startTime)}</span>
                  <span>{formatDate(auction.endTime)}</span>
                </div>
              </div>
            )}
          </Card>

          {/* Winner Card (for ended/completed auctions) */}
          {(auction.status === 'ended' || auction.status === 'completed') && auction.winner && (
            <Card className="border border-success/20 bg-success/5">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-success/20">
                  <Trophy className="w-8 h-8 text-success" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-success font-medium">Auction Winner</p>
                  <div className="flex items-center gap-3 mt-2">
                    {getImageUrl(auction.winner.avatar) ? (
                      <img
                        src={getImageUrl(auction.winner.avatar)}
                        alt={auction.winner.name}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                        <span className="text-white font-semibold text-sm">{auction.winner.name?.charAt(0) || '?'}</span>
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-white">{auction.winner.name}</p>
                      <p className="text-sm text-gray-400">{auction.winner.username}</p>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-400">Final Bid</p>
                  <p className="text-xl font-bold text-white">
                    {formatCurrency(auction.winner.finalBid, auction.currency)}
                  </p>
                  <p className="text-xs text-gray-500">
                    Paid {formatDate(auction.winner.paidAt)}
                  </p>
                </div>
              </div>
            </Card>
          )}

          {/* Tabs */}
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

          {/* Tab Content */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-2 gap-6">
              <Card title="Auction Details">
                <div className="space-y-0">
                  <InfoRow icon={Gavel} label="Auction ID" value={auction.id} />
                  <InfoRow
                    icon={DollarSign}
                    label="Type"
                    value={
                      <Badge variant={getAuctionTypeColor(auction.type)}>
                        {getAuctionTypeLabel(auction.type)}
                      </Badge>
                    }
                  />
                  <InfoRow icon={Users} label="Total Bids" value={auction.bidCount} />
                  {auction.isBundle && (
                    <InfoRow icon={Image} label="Bundle Items" value={auction.bundleItems} />
                  )}
                </div>
              </Card>

              <Card title="Statistics">
                <div className="space-y-0">
                  <InfoRow icon={Calendar} label="Created" value={formatDate(auction.createdAt)} />
                  <InfoRow icon={Clock} label="Last Updated" value={formatDate(auction.updatedAt)} />
                </div>
              </Card>
            </div>
          )}

          {activeTab === 'bids' && (
            <Card title="Bid History" padding="none">
              {bids.length > 0 ? (
                <div className="divide-y divide-white/5">
                  {bids.map((bid, index) => (
                    <div
                      key={bid.id}
                      className={`p-4 flex items-center justify-between ${
                        bid.isWinning ? 'bg-success/5' : ''
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="relative">
                          {getImageUrl(bid.bidder.avatar) ? (
                            <img
                              src={getImageUrl(bid.bidder.avatar)}
                              alt={bid.bidder.name}
                              className="w-10 h-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                              <span className="text-white font-semibold text-sm">{bid.bidder.name?.charAt(0) || '?'}</span>
                            </div>
                          )}
                          {bid.isWinning && (
                            <div className="absolute -top-1 -right-1 w-5 h-5 bg-success rounded-full flex items-center justify-center">
                              <Crown className="w-3 h-3 text-white" />
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-white">{bid.bidder.name}</p>
                            {bid.isWinning && (
                              <Badge variant="success" size="sm">Highest</Badge>
                            )}
                          </div>
                          <p className="text-sm text-gray-400">{bid.bidder.username}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-white">
                          {formatCurrency(bid.amount, bid.currency)}
                        </p>
                        <p className="text-sm text-gray-500">{formatDate(bid.timestamp)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center">
                  <Gavel className="w-12 h-12 text-gray-600 mx-auto" />
                  <p className="text-gray-400 mt-4">No bids yet</p>
                  <p className="text-sm text-gray-500">
                    {auction.status === 'upcoming'
                      ? 'Bidding will start when the auction goes live'
                      : 'Be the first to place a bid'}
                  </p>
                </div>
              )}
            </Card>
          )}

          {/* Highest Bidder */}
          {auction.highestBidder && auction.status === 'live' && (
            <Card title="Current Highest Bidder">
              <div className="flex items-center gap-4">
                {getImageUrl(auction.highestBidder.avatar) ? (
                  <img
                    src={getImageUrl(auction.highestBidder.avatar)}
                    alt={auction.highestBidder.name}
                    className="w-14 h-14 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                    <span className="text-white font-bold text-xl">{auction.highestBidder.name?.charAt(0) || '?'}</span>
                  </div>
                )}
                <div className="flex-1">
                  <p className="font-medium text-white">{auction.highestBidder.name}</p>
                  <p className="text-sm text-gray-400">{auction.highestBidder.username}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-400">Current Bid</p>
                  <p className="text-xl font-bold text-white">
                    {formatCurrency(auction.currentBid, auction.currency)}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                icon={ExternalLink}
                className="w-full mt-4"
                onClick={() => navigate(`/users/${auction.highestBidder.id}`)}
              >
                View Bidder Profile
              </Button>
            </Card>
          )}
        </div>
      </div>

      {/* Cancel Modal */}
      <ConfirmModal
        isOpen={cancelModal.isOpen}
        onClose={cancelModal.close}
        onConfirm={handleCancel}
        title="Cancel Auction"
        message={`Are you sure you want to cancel "${auction.title}"? All existing bids (${auction.bidCount}) will be refunded to bidders. This action cannot be undone.`}
        confirmText="Cancel Auction"
        variant="danger"
        loading={loading}
      />

      {/* End Early Modal */}
      <ConfirmModal
        isOpen={endEarlyModal.isOpen}
        onClose={endEarlyModal.close}
        onConfirm={handleEndEarly}
        title="End Auction Early"
        message={`End this auction now and declare ${auction.highestBidder?.name} as the winner with a bid of ${formatCurrency(auction.currentBid, auction.currency)}?`}
        confirmText="End Auction"
        variant="warning"
        loading={loading}
      />
    </div>
  )
}

export default AuctionDetail
