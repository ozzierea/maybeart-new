import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft,
  ExternalLink,
  Copy,
  Eye,
  Heart,
  CheckCircle,
  XCircle,
  EyeOff,
  Trash2,
  AlertTriangle,
  FileText,
  ShieldCheck,
  ShieldX,
  Music,
  Play,
  Pause,
  X,
} from 'lucide-react'
import { toast } from '../../components/ui/Toast'
import { api } from '../../services/api'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import { ConfirmModal } from '../../components/shared'
import { useModal } from '../../hooks/useModal'
import { formatDate, formatCurrency, formatSOL, formatAddress } from '../../utils/formatters'
import { getStatusVariant, copyToClipboard, getImageUrl } from '../../utils/helpers'
import { ChevronLeft, ChevronRight } from 'lucide-react'

// Gallery component for physical NFTs with multiple images
const MultiImageGallery = ({ images, title }) => {
  const [activeIndex, setActiveIndex] = useState(0)
  const imgs = images && images.length > 0 ? images : []

  if (imgs.length === 0) return null

  const prev = () => setActiveIndex(i => (i - 1 + imgs.length) % imgs.length)
  const next = () => setActiveIndex(i => (i + 1) % imgs.length)

  return (
    <div>
      {/* Main image */}
      <div className="relative overflow-hidden rounded-t-xl bg-dark-700">
        <img
          src={imgs[activeIndex]}
          alt={title}
          className="w-full aspect-[4/3] object-contain"
        />
        {imgs.length > 1 && (
          <>
            <button onClick={prev}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/60 hover:bg-black/80 text-white rounded-full flex items-center justify-center transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={next}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/60 hover:bg-black/80 text-white rounded-full flex items-center justify-center transition-colors">
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded-full">
              {activeIndex + 1}/{imgs.length}
            </div>
          </>
        )}
      </div>
      {/* Thumbnails */}
      {imgs.length > 1 && (
        <div className="flex gap-1.5 p-2 overflow-x-auto bg-dark-800">
          {imgs.map((img, i) => (
            <button key={i} onClick={() => setActiveIndex(i)}
              className={`flex-shrink-0 w-12 h-12 rounded-lg overflow-hidden border-2 transition-colors ${
                i === activeIndex ? 'border-primary' : 'border-transparent hover:border-white/30'
              }`}>
              <img src={img} alt={`Thumb ${i + 1}`} className="w-full h-full object-cover object-top" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const NFTDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [nft, setNft] = useState(null)
  const [fetchLoading, setFetchLoading] = useState(true)

  const deleteModal = useModal()
  const rejectModal = useModal()
  const [loading, setLoading] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [editingNote, setEditingNote] = useState(false)
  const [adminNoteText, setAdminNoteText] = useState('')
  const [agreementModalData, setAgreementModalData] = useState(null)
  const [audioPlaying, setAudioPlaying] = useState(false)
  const [audioRef] = useState({ current: null })

  // Normalize backend NFT data to match frontend expectations
  const normalizeNFT = (raw) => {
    if (!raw) return null
    return {
      ...raw,
      id: raw._id || raw.id,
      image: getImageUrl(raw.image),
      images: (raw.images && raw.images.length > 0)
        ? raw.images.map(img => getImageUrl(img))
        : raw.image ? [getImageUrl(raw.image)] : [],
      title: raw.title || 'Untitled',
      description: raw.description || '',
      category: raw.category || '',
      collection: raw.collection || '',
      type: raw.type || 'digital',
      currency: 'SOL',
      price: raw.price || 0,
      royalty: raw.royaltyPercent || raw.royalty || 0,
      mintAddress: raw.mintAddress || '',
      featured: raw.featured || false,
      status: raw.status || (raw.isSold ? 'sold' : !raw.isActive ? 'hidden' : raw.isListed ? 'active' : 'pending'),
      views: raw.stats?.views || raw.views || 0,
      likes: raw.stats?.likes || raw.likes || 0,
      dimensions: raw.dimensions || '',
      medium: raw.medium || '',
      creator: {
        id: raw.creator?._id || raw.creator?.id || '',
        name: raw.creator?.displayName || raw.creator?.name || 'Unknown',
        username: raw.creator?.displayName || raw.creator?.username || 'Unknown',
        avatar: getImageUrl(raw.creator?.avatar),
        verified: raw.creator?.isVerified || raw.creator?.verified || false,
      },
      owner: {
        id: raw.owner?._id || raw.owner?.id || raw.creator?._id || '',
        name: raw.owner?.displayName || raw.owner?.name || raw.creator?.displayName || 'Unknown',
        username: raw.owner?.displayName || raw.owner?.username || raw.creator?.displayName || 'Unknown',
        avatar: getImageUrl(raw.owner?.avatar || raw.creator?.avatar),
      },
      isMusic: raw.isMusic || false,
      audioFile: raw.audioFile ? getImageUrl(raw.audioFile) : '',
      audioFilePath: raw.audioFile || '',
      musicDetails: raw.musicDetails || {},
      ipfsAudioUrl: raw.ipfsAudioUrl || '',
      hasRoyaltyShares: raw.hasRoyaltyShares || false,
      royaltyShareConfig: raw.royaltyShareConfig || {},
      sellerAgreementSigned: raw.sellerAgreementSigned || false,
      buyerAgreementSigned: raw.buyerAgreementSigned || false,
      copyrightTransfer: raw.copyrightTransfer || 'license_only',
      agreements: (raw.agreements || []).map(a => ({
        id: a._id || a.id,
        type: a.agreementType,
        copyrightTransfer: a.copyrightTransfer,
        signerName: a.signerName,
        signatureWallet: a.signatureWallet,
        signedAt: a.signedAt || a.createdAt,
        agreementText: a.agreementText || '',
        signer: {
          id: a.signer?._id || a.signer?.id || '',
          name: a.signer?.displayName || 'Unknown',
          wallet: a.signer?.walletAddress || '',
          avatar: getImageUrl(a.signer?.avatar),
        },
      })),
      royaltyShares: (raw.royaltyShares || []).map(rs => ({
        id: rs._id || rs.id,
        shares: rs.shares,
        percentOwned: rs.percentOwned,
        pricePerShare: rs.pricePerShare,
        totalPrice: rs.totalPrice,
        status: rs.status,
        txSignature: rs.txSignature,
        createdAt: rs.createdAt,
        owner: {
          id: rs.owner?._id || rs.owner?.id || '',
          name: rs.owner?.displayName || 'Unknown',
          wallet: rs.owner?.walletAddress || '',
          avatar: getImageUrl(rs.owner?.avatar),
        },
      })),
    }
  }

  // Fetch NFT data from API
  useEffect(() => {
    const fetchNFT = async () => {
      setFetchLoading(true)
      try {
        const response = await api.nfts.getById(id)
        const raw = response.data || response.nft || response || null
        setNft(normalizeNFT(raw))
      } catch (error) {
        console.error('Failed to fetch NFT:', error)
        setNft(null)
      } finally {
        setFetchLoading(false)
      }
    }
    fetchNFT()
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
              <div className="space-y-4">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="flex justify-between">
                    <div className="h-4 bg-dark-700 rounded w-24"></div>
                    <div className="h-4 bg-dark-700 rounded w-32"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!nft) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-white">NFT not found</h2>
        <p className="text-gray-400 mt-2">The NFT you're looking for doesn't exist.</p>
        <Button variant="primary" className="mt-4" onClick={() => navigate('/nfts')}>
          Back to NFTs
        </Button>
      </div>
    )
  }

  const handleCopyAddress = async () => {
    const success = await copyToClipboard(nft.mintAddress)
    if (success) toast.success('Address copied!')
  }

  const handleApprove = async () => {
    setLoading(true)
    try {
      const response = await api.nfts.toggleActive(id)
      if (response.success) {
        toast.success('NFT approved successfully')
      }
    } catch (error) {
      toast.error(error.message || 'Failed to approve NFT')
    } finally {
      setLoading(false)
    }
  }

  const handleReject = async () => {
    setLoading(true)
    try {
      const response = await api.nfts.toggleActive(id, rejectReason || 'Rejected by admin')
      if (response.success) {
        toast.success('NFT rejected')
        rejectModal.close()
      }
    } catch (error) {
      toast.error(error.message || 'Failed to reject NFT')
    } finally {
      setLoading(false)
    }
  }

  const handleHide = async () => {
    setLoading(true)
    try {
      const response = await api.nfts.toggleActive(id, 'Hidden by admin')
      if (response.success) {
        toast.success('NFT hidden')
      }
    } catch (error) {
      toast.error(error.message || 'Failed to hide NFT')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    setLoading(true)
    try {
      const response = await api.nfts.delete(id)
      if (response.success) {
        toast.success('NFT deleted')
        deleteModal.close()
        navigate('/nfts')
      }
    } catch (error) {
      toast.error(error.message || 'Failed to delete NFT')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/nfts')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-dark-700 hover:bg-dark-600 text-white rounded-xl transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white">{nft.title}</h1>
            <p className="text-gray-400 mt-1">NFT Details</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {nft.status === 'pending' && (
            <>
              <Button
                variant="primary"
                icon={CheckCircle}
                onClick={handleApprove}
                loading={loading}
              >
                Approve
              </Button>
              <Button
                variant="danger"
                icon={XCircle}
                onClick={() => rejectModal.open()}
              >
                Reject
              </Button>
            </>
          )}
          {nft.status === 'active' && (
            <Button variant="outline" icon={EyeOff} onClick={handleHide}>
              Hide
            </Button>
          )}
          {nft.status === 'hidden' && (
            <Button variant="outline" icon={Eye} onClick={handleApprove}>
              Unhide
            </Button>
          )}
          <Button
            variant="danger"
            icon={Trash2}
            onClick={() => deleteModal.open()}
          >
            Delete
          </Button>
        </div>
      </div>

      {/* Status Alert for Rejected/Hidden */}
      {(nft.status === 'rejected' || nft.status === 'hidden') && (
        <div className={`p-4 rounded-xl border ${
          nft.status === 'rejected' ? 'bg-error/10 border-error/20' : 'bg-warning/10 border-warning/20'
        }`}>
          <div className="flex items-start gap-3">
            <AlertTriangle className={`w-5 h-5 mt-0.5 ${
              nft.status === 'rejected' ? 'text-error' : 'text-warning'
            }`} />
            <div>
              <p className={`font-medium ${
                nft.status === 'rejected' ? 'text-error' : 'text-warning'
              }`}>
                {nft.status === 'rejected' ? 'This NFT was rejected' : 'This NFT is hidden'}
              </p>
              <p className="text-sm text-gray-400 mt-1">
                {nft.adminNote || nft.rejectedReason || nft.hiddenReason || 'No reason provided'}
              </p>
              {nft.adminNote && (
                <div className="flex items-center gap-2 mt-2">
                  <button
                    onClick={() => {
                      setAdminNoteText(nft.adminNote)
                      setEditingNote(true)
                    }}
                    className="text-xs text-primary hover:underline"
                  >
                    Edit Note
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        await api.nfts.updateNote(nft.id, '')
                        toast.success('Admin note deleted')
                        window.location.reload()
                      } catch (err) {
                        toast.error('Failed to delete note')
                      }
                    }}
                    className="text-xs text-error hover:underline"
                  >
                    Delete Note
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Admin Note Modal */}
      {editingNote && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-dark-800 border border-white/10 rounded-2xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-white mb-4">Edit Admin Note</h3>
            <textarea
              value={adminNoteText}
              onChange={(e) => setAdminNoteText(e.target.value)}
              rows={3}
              className="w-full bg-dark-700 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
            />
            <div className="flex justify-end gap-3 mt-4">
              <Button variant="outline" onClick={() => setEditingNote(false)}>Cancel</Button>
              <Button
                variant="primary"
                onClick={async () => {
                  try {
                    await api.nfts.updateNote(nft.id, adminNoteText)
                    toast.success('Admin note updated')
                    setEditingNote(false)
                    window.location.reload()
                  } catch (err) {
                    toast.error('Failed to update note')
                  }
                }}
              >
                Save
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Image */}
        <Card padding="none" className="lg:col-span-1">
          <MultiImageGallery images={nft.images} title={nft.title} />
          <div className="p-4 flex items-center justify-between border-t border-white/10">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1 text-gray-400">
                <Eye className="w-4 h-4" />
                <span className="text-sm">{(nft.views || 0).toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-1 text-gray-400">
                <Heart className="w-4 h-4" />
                <span className="text-sm">{(nft.likes || 0).toLocaleString()}</span>
              </div>
            </div>
            {nft.images && nft.images.length > 1 && (
              <span className="text-xs text-gray-400">{nft.images.length} images</span>
            )}
          </div>
        </Card>

        {/* Right Column - Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info */}
          <Card>
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-white">{nft.title}</h3>
                {nft.collection && (
                  <p className="text-sm text-primary mt-1">{nft.collection}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={nft.type === 'digital' ? 'primary' : 'secondary'}>
                  {nft.type === 'digital' ? 'Digital' : 'Physical'}
                </Badge>
                <Badge variant={getStatusVariant(nft.status)} dot>
                  {(nft.status || 'unknown').charAt(0).toUpperCase() + (nft.status || 'unknown').slice(1)}
                </Badge>
              </div>
            </div>

            <p className="text-gray-400 mb-6">{nft.description}</p>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Category</p>
                <p className="text-white font-medium">{nft.category}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Price</p>
                <p className="text-white font-medium">
                  {nft.currency === 'SOL' ? formatSOL(nft.price) : formatCurrency(nft.price)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Royalty</p>
                <p className="text-white font-medium">{nft.royalty}%</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Created</p>
                <p className="text-white font-medium">{formatDate(nft.createdAt)}</p>
              </div>
              {nft.listedAt && (
                <div>
                  <p className="text-sm text-gray-500">Listed</p>
                  <p className="text-white font-medium">{formatDate(nft.listedAt)}</p>
                </div>
              )}
              {nft.dimensions && (
                <div>
                  <p className="text-sm text-gray-500">Dimensions</p>
                  <p className="text-white font-medium">{nft.dimensions}</p>
                </div>
              )}
              {nft.medium && (
                <div>
                  <p className="text-sm text-gray-500">Medium</p>
                  <p className="text-white font-medium">{nft.medium}</p>
                </div>
              )}
            </div>
          </Card>

          {/* Blockchain Info */}
          <Card title="Blockchain Info">
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500 mb-1">Mint Address</p>
                <div className="flex items-center gap-2">
                  <code className="text-sm text-white bg-dark-700 px-3 py-2 rounded-lg flex-1 truncate">
                    {nft.mintAddress || 'Not minted yet'}
                  </code>
                  {nft.mintAddress && (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Copy}
                        onClick={handleCopyAddress}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={ExternalLink}
                        onClick={() => window.open(`https://solscan.io/token/${nft.mintAddress}`, '_blank')}
                      />
                    </>
                  )}
                </div>
              </div>
              {nft.ipfsAudioUrl && (
                <div>
                  <p className="text-sm text-gray-500 mb-1">IPFS Audio URL</p>
                  <div className="flex items-center gap-2">
                    <code className="text-sm text-white bg-dark-700 px-3 py-2 rounded-lg flex-1 truncate">
                      {nft.ipfsAudioUrl}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={ExternalLink}
                      onClick={() => window.open(nft.ipfsAudioUrl, '_blank')}
                    />
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Creator & Owner */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card title="Creator">
              <Link
                to={`/users/${nft.creator.id}`}
                className="flex items-center gap-3 p-3 -m-3 rounded-lg hover:bg-white/5 transition-colors"
              >
                {getImageUrl(nft.creator.avatar) ? (
                  <img
                    src={getImageUrl(nft.creator.avatar)}
                    alt={nft.creator.name}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                    <span className="text-white font-bold text-lg">{nft.creator.name?.charAt(0) || '?'}</span>
                  </div>
                )}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-white">{nft.creator.name}</span>
                    {nft.creator.verified && (
                      <CheckCircle className="w-4 h-4 text-primary" />
                    )}
                  </div>
                  <span className="text-sm text-gray-400">{nft.creator.username}</span>
                </div>
              </Link>
            </Card>

            <Card title="Current Owner">
              <Link
                to={`/users/${nft.owner.id}`}
                className="flex items-center gap-3 p-3 -m-3 rounded-lg hover:bg-white/5 transition-colors"
              >
                <img
                  src={nft.owner.avatar}
                  alt={nft.owner.name}
                  className="w-12 h-12 rounded-full"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-white">{nft.owner.name}</span>
                  </div>
                  <span className="text-sm text-gray-400">{nft.owner.username}</span>
                </div>
              </Link>
            </Card>
          </div>

          {/* Agreement Status */}
          <Card title="Agreement Status">
            <div className="space-y-4">
              {/* Copyright Transfer Type */}
              <div className="flex items-center justify-between p-3 bg-dark-700 rounded-xl">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-400">Copyright Transfer</span>
                </div>
                <Badge variant={nft.copyrightTransfer === 'full_copyright' ? 'warning' : 'info'}>
                  {nft.copyrightTransfer === 'full_copyright' ? 'Full Copyright' : 'License Only'}
                </Badge>
              </div>

              {/* Seller Agreement */}
              <div className="flex items-center justify-between p-3 bg-dark-700 rounded-xl">
                <div className="flex items-center gap-2">
                  {nft.sellerAgreementSigned ? (
                    <ShieldCheck className="w-4 h-4 text-green-400" />
                  ) : (
                    <ShieldX className="w-4 h-4 text-red-400" />
                  )}
                  <span className="text-sm text-gray-400">Seller Agreement</span>
                </div>
                <Badge variant={nft.sellerAgreementSigned ? 'success' : 'danger'} dot>
                  {nft.sellerAgreementSigned ? 'Signed' : 'Not Signed'}
                </Badge>
              </div>

              {/* Buyer Agreement */}
              <div className="flex items-center justify-between p-3 bg-dark-700 rounded-xl">
                <div className="flex items-center gap-2">
                  {nft.buyerAgreementSigned ? (
                    <ShieldCheck className="w-4 h-4 text-green-400" />
                  ) : (
                    <ShieldX className="w-4 h-4 text-red-400" />
                  )}
                  <span className="text-sm text-gray-400">Buyer Agreement</span>
                </div>
                <Badge variant={nft.buyerAgreementSigned ? 'success' : 'danger'} dot>
                  {nft.buyerAgreementSigned ? 'Signed' : 'Not Signed'}
                </Badge>
              </div>

              {/* Individual Agreement Records */}
              {nft.agreements && nft.agreements.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-medium text-white mb-3">Agreement Records</p>
                  <div className="space-y-3">
                    {nft.agreements.map((agreement) => (
                      <div key={agreement.id} className="p-3 bg-dark-700 rounded-xl border border-white/5">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Badge variant={
                              agreement.type === 'seller_listing' ? 'primary' :
                              agreement.type === 'buyer_purchase' ? 'success' :
                              agreement.type === 'bidder_auction' ? 'warning' : 'info'
                            }>
                              {agreement.type === 'seller_listing' ? 'Seller' :
                               agreement.type === 'buyer_purchase' ? 'Buyer' :
                               agreement.type === 'bidder_auction' ? 'Bidder' : 'Token'}
                            </Badge>
                            {agreement.copyrightTransfer && agreement.copyrightTransfer !== 'not_applicable' && (
                              <Badge variant={agreement.copyrightTransfer === 'full_copyright' ? 'warning' : 'info'}>
                                {agreement.copyrightTransfer === 'full_copyright' ? 'Full ©' : 'License'}
                              </Badge>
                            )}
                          </div>
                          <span className="text-xs text-gray-500">
                            {agreement.signedAt ? formatDate(agreement.signedAt) : 'N/A'}
                          </span>
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            {agreement.signer.avatar ? (
                              <img src={agreement.signer.avatar} alt="" className="w-5 h-5 rounded-full" />
                            ) : (
                              <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center">
                                <span className="text-[10px] text-primary">{agreement.signerName?.charAt(0) || '?'}</span>
                              </div>
                            )}
                            <span className="text-sm text-white">{agreement.signerName}</span>
                            {agreement.signer.id && (
                              <Link to={`/users/${agreement.signer.id}`} className="text-xs text-primary hover:underline">
                                Profile
                              </Link>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 font-mono truncate">
                            Wallet: {agreement.signatureWallet ? `${agreement.signatureWallet.slice(0, 8)}...${agreement.signatureWallet.slice(-6)}` : 'N/A'}
                          </p>
                          {/* View Agreement Button */}
                          <button
                            onClick={() => setAgreementModalData(agreement)}
                            className="mt-1 text-xs text-primary hover:text-primary/80 hover:underline flex items-center gap-1 transition-colors"
                          >
                            <FileText className="w-3 h-3" /> View Agreement
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* No agreements message */}
              {(!nft.agreements || nft.agreements.length === 0) && (
                <p className="text-sm text-gray-500 text-center py-2">No agreement records found</p>
              )}
            </div>
          </Card>

          {/* Music Details (only for music NFTs) */}
          {nft.isMusic && (
            <Card title="Music Details">
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-dark-700 rounded-xl">
                  <span className="text-sm text-gray-400">Type</span>
                  <Badge variant="secondary">Music NFT</Badge>
                </div>
                {nft.musicDetails?.genre && (
                  <div className="flex items-center justify-between p-3 bg-dark-700 rounded-xl">
                    <span className="text-sm text-gray-400">Genre</span>
                    <span className="text-sm text-white">{nft.musicDetails.genre}</span>
                  </div>
                )}
                {nft.musicDetails?.duration > 0 && (
                  <div className="flex items-center justify-between p-3 bg-dark-700 rounded-xl">
                    <span className="text-sm text-gray-400">Duration</span>
                    <span className="text-sm text-white">{Math.floor(nft.musicDetails.duration / 60)}:{String(Math.floor(nft.musicDetails.duration % 60)).padStart(2, '0')}</span>
                  </div>
                )}
                {nft.audioFile && (
                  <div className="p-3 bg-dark-700 rounded-xl">
                    <p className="text-sm text-gray-400 mb-2">Audio Preview</p>
                    <audio
                      ref={(el) => { audioRef.current = el }}
                      src={nft.audioFile}
                      preload="metadata"
                      onPlay={() => setAudioPlaying(true)}
                      onPause={() => setAudioPlaying(false)}
                      onEnded={() => setAudioPlaying(false)}
                      className="w-full"
                      controls
                    />
                    <p className="text-xs text-gray-500 font-mono mt-2 truncate">{nft.audioFilePath}</p>
                  </div>
                )}
                {nft.ipfsAudioUrl && (
                  <div className="flex items-center justify-between p-3 bg-dark-700 rounded-xl">
                    <span className="text-sm text-gray-400">IPFS Audio</span>
                    <a href={nft.ipfsAudioUrl} target="_blank" rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline flex items-center gap-1 truncate max-w-[200px]">
                      View on IPFS <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* Royalty Shares (only for music NFTs with shares) */}
          {nft.hasRoyaltyShares && nft.royaltyShareConfig && (
            <Card title="Royalty Shares">
              <div className="space-y-3">
                {/* Config Summary */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-dark-700 rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold text-white">{nft.royaltyShareConfig.totalShares || 10}</p>
                    <p className="text-xs text-gray-400">Total Shares</p>
                  </div>
                  <div className="bg-dark-700 rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold text-green-400">{nft.royaltyShareConfig.sharesSold || 0}</p>
                    <p className="text-xs text-gray-400">Sold</p>
                  </div>
                  <div className="bg-dark-700 rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold text-primary">{nft.royaltyShareConfig.sharesAvailable || 0}</p>
                    <p className="text-xs text-gray-400">Available</p>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-dark-700 rounded-xl">
                  <span className="text-sm text-gray-400">Price Per Share</span>
                  <span className="text-sm text-white font-semibold">{nft.royaltyShareConfig.pricePerShare} SOL</span>
                </div>

                {/* Progress Bar */}
                <div className="p-3 bg-dark-700 rounded-xl">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-400">Sold</span>
                    <span className="text-white">{((nft.royaltyShareConfig.sharesSold || 0) / (nft.royaltyShareConfig.totalShares || 10) * 100).toFixed(0)}%</span>
                  </div>
                  <div className="w-full h-2 bg-dark-600 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary to-green-400 rounded-full"
                      style={{ width: `${((nft.royaltyShareConfig.sharesSold || 0) / (nft.royaltyShareConfig.totalShares || 10) * 100)}%` }}
                    ></div>
                  </div>
                </div>

                {/* Share Holders */}
                {nft.royaltyShares && nft.royaltyShares.length > 0 && (
                  <div className="mt-3">
                    <p className="text-sm font-medium text-white mb-2">Share Holders</p>
                    <div className="space-y-2">
                      {nft.royaltyShares.map((rs) => (
                        <div key={rs.id} className="flex items-center justify-between p-2 bg-dark-700 rounded-lg border border-white/5">
                          <div className="flex items-center gap-2">
                            {rs.owner.avatar ? (
                              <img src={rs.owner.avatar} alt="" className="w-6 h-6 rounded-full" />
                            ) : (
                              <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center">
                                <span className="text-[10px] text-primary">{rs.owner.name?.charAt(0) || '?'}</span>
                              </div>
                            )}
                            <div>
                              <span className="text-sm text-white">{rs.owner.name}</span>
                              <p className="text-xs text-gray-500">{rs.shares} shares ({rs.percentOwned}%)</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-sm text-white font-semibold">{rs.totalPrice} SOL</span>
                            <p className="text-xs text-gray-500">{rs.createdAt ? formatDate(rs.createdAt) : ''}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(!nft.royaltyShares || nft.royaltyShares.length === 0) && (
                  <p className="text-sm text-gray-500 text-center py-2">No shares purchased yet</p>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Delete Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={deleteModal.close}
        onConfirm={handleDelete}
        title="Delete NFT"
        message={`Are you sure you want to delete "${nft.title}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
        loading={loading}
      />

      {/* Reject Modal */}
      <ConfirmModal
        isOpen={rejectModal.isOpen}
        onClose={rejectModal.close}
        onConfirm={handleReject}
        title="Reject NFT"
        message="Please provide a reason for rejecting this NFT. This will be visible to the creator."
        confirmText="Reject"
        variant="danger"
        loading={loading}
      />

      {/* Agreement View Modal */}
      {agreementModalData && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-dark-800 border border-white/10 rounded-2xl p-6 w-full max-w-2xl mx-4 max-h-[80vh] overflow-hidden flex flex-col">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" />
                  {agreementModalData.type === 'seller_listing' ? 'Seller Listing Agreement' :
                   agreementModalData.type === 'buyer_purchase' ? 'Buyer Purchase Agreement' :
                   agreementModalData.type === 'bidder_auction' ? 'Bidder Auction Agreement' : 'Token Purchase Agreement'}
                </h3>
                <p className="text-sm text-gray-400 mt-1">
                  Signed by {agreementModalData.signerName} on {agreementModalData.signedAt ? formatDate(agreementModalData.signedAt) : 'N/A'}
                </p>
              </div>
              <button onClick={() => setAgreementModalData(null)} className="p-1 text-gray-400 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Agreement Details */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-dark-700 rounded-xl p-3">
                <p className="text-xs text-gray-500">Signer Name</p>
                <p className="text-sm text-white font-medium">{agreementModalData.signerName}</p>
              </div>
              <div className="bg-dark-700 rounded-xl p-3">
                <p className="text-xs text-gray-500">Copyright</p>
                <p className="text-sm text-white font-medium">
                  {agreementModalData.copyrightTransfer === 'full_copyright' ? 'Full Copyright Transfer' :
                   agreementModalData.copyrightTransfer === 'not_applicable' ? 'N/A' : 'License Only'}
                </p>
              </div>
              <div className="bg-dark-700 rounded-xl p-3 col-span-2">
                <p className="text-xs text-gray-500">Wallet Address</p>
                <p className="text-sm text-white font-mono break-all">{agreementModalData.signatureWallet || 'N/A'}</p>
              </div>
            </div>

            {/* Agreement Text */}
            <div className="flex-1 overflow-y-auto bg-dark-700 rounded-xl p-4 mb-4">
              <p className="text-xs font-semibold text-gray-400 mb-2 uppercase">Agreement Text</p>
              {agreementModalData.agreementText ? (
                <div className="text-sm text-gray-300 whitespace-pre-wrap leading-relaxed">
                  {agreementModalData.agreementText}
                </div>
              ) : (
                <p className="text-sm text-gray-500 italic">Agreement text not stored for this record. Only agreements signed after the agreement system update contain full text.</p>
              )}
            </div>

            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setAgreementModalData(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default NFTDetail
