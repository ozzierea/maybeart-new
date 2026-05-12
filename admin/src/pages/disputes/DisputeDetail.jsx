import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle,
  Clock,
  User,
  Package,
  ExternalLink,
  Image,
} from 'lucide-react'
import { toast } from '../../components/ui/Toast'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/Badge'
import Modal from '../../components/ui/Modal'
import { formatDate, formatCurrency } from '../../utils/formatters'
import { api } from '../../services/api'
import { getImageUrl, getInitials } from '../../utils/helpers'

const AvatarWithFallback = ({ src, name, size = 'w-12 h-12', textSize = 'text-lg' }) => {
  const imgSrc = getImageUrl(src)
  if (imgSrc) {
    return (
      <div className="relative flex-shrink-0">
        <img
          src={imgSrc}
          alt={name || 'User'}
          className={`${size} rounded-full object-cover`}
          onError={(e) => { e.target.style.display = 'none'; e.target.nextElementSibling.style.display = 'flex' }}
        />
        <div className={`${size} rounded-full bg-gradient-to-br from-primary to-secondary items-center justify-center hidden`}>
          <span className={`text-white font-semibold ${textSize}`}>{getInitials(name)}</span>
        </div>
      </div>
    )
  }
  return (
    <div className={`${size} rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center flex-shrink-0`}>
      <span className={`text-white font-semibold ${textSize}`}>{getInitials(name)}</span>
    </div>
  )
}

const DisputeDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [dispute, setDispute] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showResolveModal, setShowResolveModal] = useState(false)
  const [resolution, setResolution] = useState('')
  const [adminNotes, setAdminNotes] = useState('')
  const [resolveLoading, setResolveLoading] = useState(false)

  // Normalize backend dispute data
  const normalizeDispute = (raw) => {
    if (!raw) return null
    return {
      ...raw,
      id: raw._id || raw.id,
      orderNumber: raw.orderNumber || raw.order?.orderNumber || '',
      reason: raw.reason || '',
      description: raw.description || raw.reason || '',
      amount: raw.amount || raw.order?.price || 0,
      currency: raw.currency || 'SOL',
      type: raw.type || raw.order?.nft?.type || 'digital',
      category: raw.category || raw.reason || 'general',
      item: raw.item || {
        image: getImageUrl(raw.order?.nft?.image),
        title: raw.order?.nft?.title || 'Unknown',
        collection: raw.order?.nft?.collection || '',
        tokenId: raw.order?.nft?.mintAddress || '',
      },
      buyer: raw.buyer || {
        id: raw.order?.buyer?._id || '',
        name: raw.order?.buyer?.displayName || 'Unknown',
        username: raw.order?.buyer?.displayName || 'Unknown',
        avatar: raw.order?.buyer?.avatar || '',
        walletAddress: raw.order?.buyer?.walletAddress || '',
      },
      seller: raw.seller || {
        id: raw.order?.seller?._id || '',
        name: raw.order?.seller?.displayName || 'Unknown',
        username: raw.order?.seller?.displayName || 'Unknown',
        avatar: raw.order?.seller?.avatar || '',
        walletAddress: raw.order?.seller?.walletAddress || '',
      },
      evidence: raw.evidence || raw.proofImages || [],
      timeline: raw.timeline || [
        { action: 'Dispute opened', date: raw.createdAt },
      ],
    }
  }

  useEffect(() => {
    const fetchDispute = async () => {
      setLoading(true)
      try {
        const data = await api.orders.getAllDisputes()
        const raw = Array.isArray(data) ? data : data.data || []
        const found = raw.find((d) => (d._id || d.id) === id)
        setDispute(normalizeDispute(found))
      } catch (error) {
        console.error('Failed to fetch dispute:', error)
        setDispute(null)
      } finally {
        setLoading(false)
      }
    }
    fetchDispute()
  }, [id])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="h-10 w-20 bg-dark-700 rounded-xl animate-pulse"></div>
          <div className="h-8 w-48 bg-dark-700 rounded-lg animate-pulse"></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-4">
            {[1, 2].map(i => (
              <div key={i} className="bg-dark-800 rounded-2xl border border-white/10 p-6 animate-pulse">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-dark-700 rounded-full"></div>
                  <div className="space-y-2 flex-1">
                    <div className="h-4 bg-dark-700 rounded w-24"></div>
                    <div className="h-3 bg-dark-700 rounded w-32"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="lg:col-span-2 bg-dark-800 rounded-2xl border border-white/10 p-6 animate-pulse">
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="h-4 bg-dark-700 rounded w-full"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!dispute) {
    return (
      <div className="space-y-6">
        <button
          onClick={() => navigate('/disputes')}
          className="inline-flex items-center gap-2 px-4 py-2 bg-dark-700 hover:bg-dark-600 text-white rounded-xl transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Disputes
        </button>
        <Card>
          <div className="text-center py-12">
            <AlertTriangle className="w-12 h-12 text-gray-500 mx-auto mb-4" />
            <p className="text-gray-400">Dispute not found</p>
          </div>
        </Card>
      </div>
    )
  }

  const getStatusBadge = (status) => {
    const styles = { open: 'warning', investigating: 'info', resolved: 'success' }
    return <Badge variant={styles[status]} size="lg">{(status || 'unknown').charAt(0).toUpperCase() + (status || 'unknown').slice(1)}</Badge>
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

  const handleResolve = async () => {
    if (!resolution) {
      toast.error('Please select a resolution')
      return
    }
    if (!adminNotes.trim()) {
      toast.error('Please enter resolution notes')
      return
    }
    setResolveLoading(true)
    try {
      const data = {
        resolution: adminNotes.trim(),
        action: resolution,
      }
      await api.orders.resolveDispute(dispute.id, data)

      let successMsg = 'Dispute resolved successfully'
      if (resolution === 'favor_buyer') {
        successMsg = 'Dispute resolved in favour of buyer. Full refund issued.'
      } else if (resolution === 'favor_seller') {
        successMsg = 'Dispute resolved in favour of seller. Payment released to seller.'
      } else if (resolution === 'partial') {
        successMsg = 'Dispute resolved with split payment.'
      }

      toast.success(successMsg)
      setShowResolveModal(false)
      setDispute({ ...dispute, status: 'resolved' })
    } catch (error) {
      toast.error(error.message || 'Failed to resolve dispute')
    } finally {
      setResolveLoading(false)
    }
  }

  const handleMarkInvestigating = () => {
    toast.success('Status updated to investigating')
    setDispute({ ...dispute, status: 'investigating' })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/disputes')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-dark-700 hover:bg-dark-600 text-white rounded-xl transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-white">Dispute #{typeof dispute.id === 'string' ? dispute.id.slice(-8) : dispute.id}</h1>
              {getStatusBadge(dispute.status)}
            </div>
            <p className="text-gray-400 mt-1">Order: {dispute.orderNumber}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {dispute.status !== 'resolved' && (
            <Button variant="primary" icon={CheckCircle} onClick={() => setShowResolveModal(true)}>
              Resolve Dispute
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Buyer's Complaint */}
          <Card title="Buyer's Complaint" icon={AlertTriangle}>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Issue Category</p>
                  <Badge variant="warning" size="lg">{getCategoryLabel(dispute.category)}</Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">Amount at Stake</p>
                  <p className="text-xl font-bold text-primary">
                    {formatCurrency(dispute.amount, dispute.currency)}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">Description</p>
                <p className="text-gray-300 bg-dark-700 p-4 rounded-xl">{dispute.description || 'No description provided'}</p>
              </div>
            </div>
          </Card>

          {/* Proof Images */}
          <Card title="Proof / Evidence Images" icon={Image}>
            {(dispute.evidence || []).length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {dispute.evidence.map((ev, index) => {
                  const imageUrl = typeof ev === 'string' ? getImageUrl(ev) : getImageUrl(ev.url || ev.image)
                  return (
                    <div key={ev.id || index} className="relative group">
                      <img
                        src={imageUrl}
                        alt={ev.description || `Evidence ${index + 1}`}
                        className="w-full h-32 rounded-xl object-cover object-top border border-white/10"
                      />
                      <a
                        href={imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl"
                      >
                        <ExternalLink className="w-6 h-6 text-white" />
                      </a>
                      {ev.description && <p className="text-xs text-gray-400 mt-1">{ev.description}</p>}
                      {ev.from && <p className="text-xs text-gray-500">From: {ev.from}</p>}
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="text-center py-8">
                <Image className="w-12 h-12 text-gray-500 mx-auto mb-2" />
                <p className="text-gray-500">No proof images uploaded</p>
              </div>
            )}
          </Card>

          {/* Item Details */}
          <Card title="Disputed Item" icon={Package}>
            <div className="flex gap-4">
              {dispute.item.image ? (
                <img src={dispute.item.image} alt={dispute.item.title} className="w-32 h-32 rounded-xl object-cover object-top" />
              ) : (
                <div className="w-32 h-32 rounded-xl bg-dark-700 flex items-center justify-center">
                  <Image className="w-8 h-8 text-gray-600" />
                </div>
              )}
              <div>
                <h3 className="text-lg font-semibold text-white">{dispute.item.title}</h3>
                {dispute.item.collection && <p className="text-gray-400 text-sm mb-2">{dispute.item.collection}</p>}
                {dispute.item.tokenId && <p className="text-gray-500 text-sm">Token ID: {dispute.item.tokenId}</p>}
                <Badge variant={dispute.type === 'digital' ? 'info' : 'warning'} className="mt-2">{dispute.type}</Badge>
              </div>
            </div>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card title="Buyer" icon={User}>
            <div className="flex items-center gap-3 mb-4">
              <AvatarWithFallback src={dispute.buyer.avatar} name={dispute.buyer.name} />
              <div>
                <p className="font-semibold text-white">{dispute.buyer.name}</p>
                <p className="text-sm text-gray-400">{dispute.buyer.username}</p>
              </div>
            </div>
            {dispute.buyer.walletAddress && <p className="text-xs text-gray-500 font-mono break-all mb-3">{dispute.buyer.walletAddress}</p>}
            <Link to={`/users/${dispute.buyer.id}`}>
              <Button variant="outline" size="sm" className="w-full">View Profile</Button>
            </Link>
          </Card>

          <Card title="Seller" icon={User}>
            <div className="flex items-center gap-3 mb-4">
              <AvatarWithFallback src={dispute.seller.avatar} name={dispute.seller.name} />
              <div>
                <p className="font-semibold text-white">{dispute.seller.name}</p>
                <p className="text-sm text-gray-400">{dispute.seller.username}</p>
              </div>
            </div>
            {dispute.seller.walletAddress && <p className="text-xs text-gray-500 font-mono break-all mb-3">{dispute.seller.walletAddress}</p>}
            <Link to={`/users/${dispute.seller.id}`}>
              <Button variant="outline" size="sm" className="w-full">View Profile</Button>
            </Link>
          </Card>

          <Card title="Timeline" icon={Clock}>
            <div className="space-y-4">
              {(dispute.timeline || []).map((item, index) => (
                <div key={index} className="flex gap-3">
                  <div className="w-2 h-2 rounded-full bg-primary mt-2" />
                  <div>
                    <p className="text-sm text-white">{item.action}</p>
                    <p className="text-xs text-gray-500">{formatDate(item.date)}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Resolve Modal */}
      <Modal isOpen={showResolveModal} onClose={() => setShowResolveModal(false)} title="Resolve Dispute" size="md">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Resolution Decision</label>
            <select
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              className="w-full px-4 py-3 bg-dark-700 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="">Select resolution...</option>
              <option value="favor_buyer">Favour Buyer — Full refund to buyer</option>
              <option value="favor_seller">Favour Seller — Full payment to seller</option>
              <option value="partial">Split Payment — Custom amounts</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Admin Notes</label>
            <textarea
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Enter resolution notes..."
              rows={4}
              className="w-full px-4 py-3 bg-dark-700 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
            />
          </div>
          {resolution && (
            <div className={`p-4 rounded-xl border ${
              resolution === 'favor_buyer' ? 'bg-info/10 border-info/20' :
              resolution === 'favor_seller' ? 'bg-warning/10 border-warning/20' :
              'bg-purple-500/10 border-purple-500/20'
            }`}>
              <p className="text-sm font-medium text-white mb-1">
                {resolution === 'favor_buyer' && 'Favour Buyer'}
                {resolution === 'favor_seller' && 'Favour Seller'}
                {resolution === 'partial' && 'Split Payment'}
              </p>
              <p className="text-xs text-gray-400">
                {resolution === 'favor_buyer' && 'Full refund will be issued to the buyer. The NFT will be returned to the seller.'}
                {resolution === 'favor_seller' && 'Full payment released to seller\'s wallet. No refund to buyer.'}
                {resolution === 'partial' && 'Payment will be split between buyer and seller based on the amounts you specify.'}
              </p>
            </div>
          )}
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setShowResolveModal(false)}>Cancel</Button>
            <Button variant="primary" icon={CheckCircle} onClick={handleResolve} loading={resolveLoading}>Resolve</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default DisputeDetail
