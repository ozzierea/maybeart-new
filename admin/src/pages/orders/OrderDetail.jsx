import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft,
  ExternalLink,
  Copy,
  Package,
  Truck,
  CheckCircle,
  XCircle,
  AlertTriangle,
  CreditCard,
  Wallet,
  MapPin,
  Calendar,
  Clock,
  RefreshCw,
  Ban,
  Shield,
  DollarSign,
  Image,
} from 'lucide-react'
import { toast } from '../../components/ui/Toast'
import { api } from '../../services/api'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import { ConfirmModal } from '../../components/shared'
import { useModal } from '../../hooks/useModal'
import { formatDate, formatCurrency, formatSOL } from '../../utils/formatters'
import { copyToClipboard, getImageUrl } from '../../utils/helpers'

const OrderDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [fetchLoading, setFetchLoading] = useState(true)

  const cancelModal = useModal()
  const [loading, setLoading] = useState(false)

  // Dispute resolution state
  const [disputeModal, setDisputeModal] = useState({ isOpen: false, action: '' })
  const [disputeResolution, setDisputeResolution] = useState('')
  const [partialBuyerAmount, setPartialBuyerAmount] = useState('')
  const [partialSellerAmount, setPartialSellerAmount] = useState('')

  // Normalize backend order data to match frontend expectations
  const normalizeOrder = (raw) => {
    if (!raw) return null
    return {
      ...raw,
      id: raw._id || raw.id,
      orderNumber: raw.orderNumber || '',
      type: raw.nft?.type || raw.type || 'digital',
      currency: 'SOL',
      items: raw.items || [{
        id: raw.nft?._id || 'item-1',
        image: getImageUrl(raw.nft?.image),
        title: raw.nft?.title || 'Unknown',
        type: raw.nft?.type || 'digital',
        quantity: 1,
        price: raw.price || 0,
        currency: 'SOL',
      }],
      buyer: {
        id: raw.buyer?._id || raw.buyer?.id || '',
        name: raw.buyer?.displayName || raw.buyer?.name || 'Unknown',
        username: raw.buyer?.displayName || raw.buyer?.username || 'Unknown',
        avatar: getImageUrl(raw.buyer?.avatar),
        email: raw.buyer?.email || '',
      },
      seller: {
        id: raw.seller?._id || raw.seller?.id || '',
        name: raw.seller?.displayName || raw.seller?.name || 'Unknown',
        username: raw.seller?.displayName || raw.seller?.username || 'Unknown',
        avatar: getImageUrl(raw.seller?.avatar),
      },
      subtotal: raw.price || raw.subtotal || 0,
      total: raw.price || raw.total || 0,
      shippingCost: raw.shippingCost || 0,
      tax: raw.tax || 0,
      paymentStatus: raw.paidAt ? 'paid' : (raw.paymentStatus || raw.escrow?.status || 'pending'),
      shipping: raw.shipping || (raw.shippingAddress ? {
        address: {
          name: raw.shippingAddress?.fullName || '',
          street: [raw.shippingAddress?.addressLine1, raw.shippingAddress?.addressLine2].filter(Boolean).join(', '),
          city: raw.shippingAddress?.city || '',
          state: raw.shippingAddress?.state || '',
          zip: raw.shippingAddress?.postalCode || '',
          country: raw.shippingAddress?.country || '',
          phone: raw.shippingAddress?.phone || '',
        },
        method: raw.tracking?.carrier ? 'Tracked' : 'Standard',
        carrier: raw.tracking?.carrier || '',
        trackingNumber: raw.tracking?.trackingNumber || '',
        trackingUrl: raw.tracking?.trackingUrl || '',
        estimatedDelivery: raw.tracking?.estimatedDelivery || null,
        shippedAt: raw.tracking?.shippedAt || null,
        deliveredAt: raw.deliveredAt || null,
      } : null),
      escrow: raw.escrow || null,
      fees: raw.fees || null,
      dispute: raw.dispute || null,
      transaction: raw.transaction || {
        method: raw.paymentMethod || 'crypto',
        hash: raw.paymentTransactionHash || '',
        last4: '',
      },
    }
  }

  const fetchOrder = async () => {
    try {
      setFetchLoading(true)
      const data = await api.orders.getById(id)
      const raw = data.order || data.data || data
      setOrder(normalizeOrder(raw))
    } catch (error) {
      console.error('Failed to fetch order:', error)
      setOrder(null)
    } finally {
      setFetchLoading(false)
    }
  }

  useEffect(() => {
    fetchOrder()
  }, [id])

  const getOrderStatusColor = (status) => {
    const colors = { pending: 'warning', processing: 'info', shipped: 'secondary', delivered: 'success', cancelled: 'error', refunded: 'error' }
    return colors[status] || 'default'
  }

  const getPaymentStatusColor = (status) => {
    const colors = { pending: 'warning', paid: 'success', completed: 'success', held: 'info', released: 'success', failed: 'error', refunded: 'warning' }
    return colors[status] || 'default'
  }

  if (fetchLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="h-10 w-20 bg-dark-700 rounded-xl animate-pulse"></div>
          <div className="h-8 w-48 bg-dark-700 rounded-lg animate-pulse"></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-dark-800 rounded-2xl border border-white/10 p-6 animate-pulse">
            <div className="w-full h-40 bg-dark-700 rounded-xl mb-4"></div>
            <div className="h-5 bg-dark-700 rounded w-3/4 mb-2"></div>
            <div className="h-4 bg-dark-700 rounded w-1/2"></div>
          </div>
          <div className="lg:col-span-2 bg-dark-800 rounded-2xl border border-white/10 p-6 animate-pulse">
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="flex justify-between">
                  <div className="h-4 bg-dark-700 rounded w-24"></div>
                  <div className="h-4 bg-dark-700 rounded w-32"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-white">Order not found</h2>
        <p className="text-gray-400 mt-2">The order you're looking for doesn't exist.</p>
        <Button variant="primary" className="mt-4" onClick={() => navigate('/orders')}>
          Back to Orders
        </Button>
      </div>
    )
  }

  const handleCopyOrderNumber = async () => {
    const success = await copyToClipboard(order.orderNumber)
    if (success) toast.success('Order number copied!')
  }

  const handleCopyTrackingNumber = async () => {
    if (order.shipping?.trackingNumber) {
      const success = await copyToClipboard(order.shipping.trackingNumber)
      if (success) toast.success('Tracking number copied!')
    }
  }

  const handleMarkShipped = async () => {
    setLoading(true)
    try {
      await api.orders.updateStatus(order.id, 'shipped')
      toast.success('Order marked as shipped')
      await fetchOrder()
    } catch (err) {
      toast.error(err.message || 'Failed to update status')
    } finally {
      setLoading(false)
    }
  }

  const handleMarkDelivered = async () => {
    setLoading(true)
    try {
      await api.orders.updateStatus(order.id, 'delivered')
      toast.success('Order marked as delivered. Escrow released to seller.')
      await fetchOrder()
    } catch (err) {
      toast.error(err.message || 'Failed to update status')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = async () => {
    setLoading(true)
    try {
      await api.orders.updateStatus(order.id, 'cancelled', 'Cancelled by admin')
      toast.success('Order cancelled. Escrow refunded to buyer.')
      cancelModal.close()
      await fetchOrder()
    } catch (err) {
      toast.error(err.message || 'Failed to cancel order')
    } finally {
      setLoading(false)
    }
  }

  const handleResolveDispute = async () => {
    if (!disputeResolution.trim()) {
      toast.error('Please enter resolution notes')
      return
    }
    setLoading(true)
    try {
      const disputeId = order.dispute?._id || order.dispute
      const data = {
        resolution: disputeResolution,
        action: disputeModal.action,
      }
      if (disputeModal.action === 'partial') {
        data.buyerAmount = parseFloat(partialBuyerAmount) || 0
        data.sellerAmount = parseFloat(partialSellerAmount) || 0
      }
      await api.orders.resolveDispute(disputeId, data)
      const labels = { favor_buyer: 'Refunded to buyer', favor_seller: 'Released to seller', partial: 'Split payment processed' }
      toast.success(`Dispute resolved: ${labels[disputeModal.action]}`)
      setDisputeModal({ isOpen: false, action: '' })
      setDisputeResolution('')
      setPartialBuyerAmount('')
      setPartialSellerAmount('')
      await fetchOrder()
    } catch (err) {
      toast.error(err.message || 'Failed to resolve dispute')
    } finally {
      setLoading(false)
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <Package className="w-5 h-5" />
      case 'processing':
        return <Package className="w-5 h-5" />
      case 'shipped':
        return <Truck className="w-5 h-5" />
      case 'delivered':
        return <CheckCircle className="w-5 h-5" />
      case 'completed':
        return <CheckCircle className="w-5 h-5" />
      case 'cancelled':
        return <XCircle className="w-5 h-5" />
      case 'disputed':
        return <AlertTriangle className="w-5 h-5" />
      default:
        return null
    }
  }

  const orderTimeline = [
    { status: 'Order Placed', date: order.createdAt, completed: true },
    { status: 'Payment Confirmed', date: order.createdAt, completed: order.paymentStatus === 'paid' },
    ...(order.type === 'physical'
      ? [
          { status: 'Processing', date: order.updatedAt, completed: ['processing', 'shipped', 'delivered'].includes(order.status) },
          { status: 'Shipped', date: order.shipping?.trackingNumber ? order.updatedAt : null, completed: ['shipped', 'delivered'].includes(order.status) },
          { status: 'Delivered', date: order.shipping?.deliveredAt, completed: order.status === 'delivered' },
        ]
      : [{ status: 'NFT Transferred', date: order.updatedAt, completed: order.status === 'completed' }]),
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/orders')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-dark-700 hover:bg-dark-600 text-white rounded-xl transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-white">{order.orderNumber}</h1>
              <Button variant="ghost" size="sm" icon={Copy} onClick={handleCopyOrderNumber} />
            </div>
            <p className="text-gray-400 mt-1">Order Details</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {order.status === 'processing' && order.type === 'physical' && (
            <Button
              variant="primary"
              icon={Truck}
              onClick={handleMarkShipped}
              loading={loading}
            >
              Mark Shipped
            </Button>
          )}
          {order.status === 'shipped' && (
            <Button
              variant="primary"
              icon={CheckCircle}
              onClick={handleMarkDelivered}
              loading={loading}
            >
              Mark Delivered
            </Button>
          )}
          {order.status === 'disputed' && (
            <>
              <Button
                variant="warning"
                icon={DollarSign}
                onClick={() => setDisputeModal({ isOpen: true, action: 'favor_buyer' })}
              >
                Favor Buyer
              </Button>
              <Button
                variant="primary"
                icon={CheckCircle}
                onClick={() => setDisputeModal({ isOpen: true, action: 'favor_seller' })}
              >
                Favor Seller
              </Button>
              <Button
                variant="outline"
                icon={DollarSign}
                onClick={() => setDisputeModal({ isOpen: true, action: 'partial' })}
              >
                Split Payment
              </Button>
            </>
          )}
          {['pending', 'processing'].includes(order.status) && (
            <Button
              variant="danger"
              icon={Ban}
              onClick={() => cancelModal.open()}
            >
              Cancel Order
            </Button>
          )}
          <Button
            variant="outline"
            icon={RefreshCw}
            size="sm"
            onClick={fetchOrder}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Status Alerts */}
      {order.status === 'cancelled' && (
        <div className="p-4 rounded-xl border bg-error/10 border-error/20">
          <div className="flex items-start gap-3">
            <XCircle className="w-5 h-5 mt-0.5 text-error" />
            <div>
              <p className="font-medium text-error">This order was cancelled</p>
              <p className="text-sm text-gray-400 mt-1">
                {order.cancelReason || 'No reason provided'}
              </p>
            </div>
          </div>
        </div>
      )}

      {order.status === 'disputed' && (
        <div className="p-4 rounded-xl border bg-warning/10 border-warning/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 mt-0.5 text-warning" />
            <div>
              <p className="font-medium text-warning">This order is under dispute</p>
              <p className="text-sm text-gray-400 mt-1">
                {order.disputeReason || 'No reason provided'}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Items */}
          <Card title="Order Items">
            <div className="space-y-4">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center gap-4 p-4 bg-dark-700 rounded-xl">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-20 h-20 rounded-lg object-cover object-top"
                  />
                  <div className="flex-1">
                    <h4 className="font-medium text-white">{item.title}</h4>
                    <p className="text-sm text-gray-400 mt-1">
                      {item.type === 'digital' ? 'Digital NFT' : 'Physical Artwork'}
                    </p>
                    <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-white">
                      {item.currency === 'SOL' ? formatSOL(item.price) : formatCurrency(item.price)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div className="mt-6 pt-6 border-t border-white/10 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Subtotal</span>
                <span className="text-white">
                  {order.currency === 'SOL' ? formatSOL(order.subtotal) : formatCurrency(order.subtotal)}
                </span>
              </div>
              {order.shippingCost > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Shipping</span>
                  <span className="text-white">{formatCurrency(order.shippingCost)}</span>
                </div>
              )}
              {order.tax > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Tax</span>
                  <span className="text-white">{formatCurrency(order.tax)}</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-semibold pt-2 border-t border-white/10">
                <span className="text-white">Total</span>
                <span className="text-primary">
                  {order.currency === 'SOL' ? formatSOL(order.total) : formatCurrency(order.total)}
                </span>
              </div>
            </div>
          </Card>

          {/* Shipping Info (Physical Orders) */}
          {order.type === 'physical' && order.shipping && (
            <Card title="Shipping Information">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-gray-500 mb-2">Shipping Address</p>
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-gray-500 mt-1" />
                    <div className="text-sm text-white">
                      <p>{order.shipping.address.name}</p>
                      <p className="text-gray-400">{order.shipping.address.street}</p>
                      <p className="text-gray-400">
                        {order.shipping.address.city}, {order.shipping.address.state} {order.shipping.address.zip}
                      </p>
                      <p className="text-gray-400">{order.shipping.address.country}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-500">Shipping Method</p>
                    <p className="text-white">{order.shipping.method} - {order.shipping.carrier}</p>
                  </div>

                  {order.shipping.trackingNumber && (
                    <div>
                      <p className="text-sm text-gray-500">Tracking Number</p>
                      <div className="flex items-center gap-2">
                        <code className="text-sm text-white bg-dark-600 px-2 py-1 rounded">
                          {order.shipping.trackingNumber}
                        </code>
                        <Button variant="ghost" size="sm" icon={Copy} onClick={handleCopyTrackingNumber} />
                        {order.shipping.trackingUrl && (
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={ExternalLink}
                            onClick={() => window.open(order.shipping.trackingUrl, '_blank')}
                          />
                        )}
                      </div>
                    </div>
                  )}

                  {order.shipping.shippedAt && (
                    <div>
                      <p className="text-sm text-gray-500">Shipped</p>
                      <p className="text-white">{formatDate(order.shipping.shippedAt)}</p>
                    </div>
                  )}

                  {order.shipping.estimatedDelivery && (
                    <div>
                      <p className="text-sm text-gray-500">Estimated Delivery</p>
                      <p className="text-white">{formatDate(order.shipping.estimatedDelivery)}</p>
                    </div>
                  )}

                  {order.shipping.deliveredAt && (
                    <div>
                      <p className="text-sm text-gray-500">Delivered</p>
                      <p className="text-success">{formatDate(order.shipping.deliveredAt)}</p>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          )}

          {/* Transaction Info */}
          <Card title="Payment Information">
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500">Payment Method</p>
                  <div className="flex items-center gap-2 mt-1">
                    {order.transaction?.method === 'card' ? (
                      <>
                        <CreditCard className="w-5 h-5 text-gray-400" />
                        <span className="text-white">Card ending in {order.transaction.last4}</span>
                      </>
                    ) : (
                      <>
                        <Wallet className="w-5 h-5 text-gray-400" />
                        <span className="text-white">Crypto Wallet</span>
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Payment Status</p>
                  <Badge variant={getPaymentStatusColor(order.paymentStatus)} className="mt-1">
                    {(order.paymentStatus || 'unknown').charAt(0).toUpperCase() + (order.paymentStatus || 'unknown').slice(1)}
                  </Badge>
                </div>
              </div>

              <div className="space-y-4">
                {order.transaction?.hash && (
                  <div>
                    <p className="text-sm text-gray-500">Transaction Hash</p>
                    <div className="flex items-center gap-2">
                      <code className="text-xs text-white bg-dark-600 px-2 py-1 rounded truncate max-w-[200px]">
                        {order.transaction.hash}
                      </code>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={ExternalLink}
                        onClick={() => window.open(`https://solscan.io/tx/${order.transaction.hash}`, '_blank')}
                      />
                    </div>
                  </div>
                )}

                {order.transaction?.refundedAt && (
                  <div>
                    <p className="text-sm text-gray-500">Refunded At</p>
                    <p className="text-white">{formatDate(order.transaction.refundedAt)}</p>
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Escrow Status (Physical Orders) */}
          {order.type === 'physical' && order.escrow && (
            <Card title="Escrow Status">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-400">Status</span>
                  <Badge variant={
                    order.escrow.status === 'released' ? 'success' :
                    order.escrow.status === 'refunded' ? 'warning' :
                    order.escrow.status === 'held' ? 'info' : 'default'
                  }>
                    {(order.escrow.status || 'none').charAt(0).toUpperCase() + (order.escrow.status || 'none').slice(1)}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-400">Amount (Seller 75%)</span>
                  <span className="text-sm text-white font-medium">{formatSOL(order.escrow.amount || 0)}</span>
                </div>
                {order.escrow.heldAt && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-400">Held Since</span>
                    <span className="text-sm text-white">{formatDate(order.escrow.heldAt)}</span>
                  </div>
                )}
                {order.escrow.releasedAt && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-400">
                      {order.escrow.status === 'refunded' ? 'Refunded At' : 'Released At'}
                    </span>
                    <span className="text-sm text-white">{formatDate(order.escrow.releasedAt)}</span>
                  </div>
                )}
                {order.escrow.releaseTransactionHash && (
                  <div>
                    <p className="text-sm text-gray-400 mb-1">Transaction</p>
                    <div className="flex items-center gap-2">
                      <code className="text-xs text-white bg-dark-600 px-2 py-1 rounded truncate max-w-[180px]">
                        {order.escrow.releaseTransactionHash}
                      </code>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={ExternalLink}
                        onClick={() => window.open(`https://solscan.io/tx/${order.escrow.releaseTransactionHash}`, '_blank')}
                      />
                    </div>
                  </div>
                )}
              </div>
              {order.fees && (
                <div className="mt-4 pt-4 border-t border-white/10 space-y-2">
                  <p className="text-xs text-gray-500 font-medium">Fee Breakdown</p>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">Seller (75%)</span>
                    <span className="text-white">{formatSOL(order.fees.sellerAmount || 0)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">Grants (10%)</span>
                    <span className="text-white">{formatSOL(order.fees.grantsAmount || 0)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">Operations (10%)</span>
                    <span className="text-white">{formatSOL(order.fees.operationsAmount || 0)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">Treasury (5%)</span>
                    <span className="text-white">{formatSOL(order.fees.treasuryAmount || 0)}</span>
                  </div>
                </div>
              )}
            </Card>
          )}

          {/* Dispute Info */}
          {order.dispute && (
            <Card title="Dispute Details">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-400">Status</span>
                  <Badge variant={
                    order.dispute.status === 'resolved' ? 'success' :
                    order.dispute.status === 'open' ? 'warning' : 'info'
                  }>
                    {(order.dispute.status || 'open').charAt(0).toUpperCase() + (order.dispute.status || 'open').slice(1)}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-400 mb-1">Reason</p>
                  <p className="text-sm text-white">{order.dispute.reason}</p>
                </div>
                {order.dispute.resolution && (
                  <div>
                    <p className="text-sm text-gray-400 mb-1">Resolution</p>
                    <p className="text-sm text-white">{order.dispute.resolution}</p>
                  </div>
                )}
                {order.dispute.resolvedAt && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-400">Resolved At</span>
                    <span className="text-sm text-white">{formatDate(order.dispute.resolvedAt)}</span>
                  </div>
                )}
                {order.dispute.refundIssued && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-400">Refund Amount</span>
                    <span className="text-sm text-success font-medium">{formatSOL(order.dispute.refundAmount || 0)}</span>
                  </div>
                )}

                {/* Dispute Evidence/Proof Images (F20) */}
                {order.dispute.evidence && order.dispute.evidence.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-white/10">
                    <p className="text-sm text-gray-400 mb-2 flex items-center gap-1">
                      <Image className="w-4 h-4" />
                      Evidence ({order.dispute.evidence.length})
                    </p>
                    <div className="space-y-2">
                      {order.dispute.evidence.map((ev, idx) => (
                        <div key={idx} className="bg-dark-700 rounded-lg p-3">
                          {ev.fileUrl && (
                            <img
                              src={getImageUrl(ev.fileUrl)}
                              alt={`Evidence ${idx + 1}`}
                              className="w-full max-h-48 object-contain rounded-lg mb-2 cursor-pointer"
                              onClick={() => window.open(getImageUrl(ev.fileUrl), '_blank')}
                            />
                          )}
                          {ev.description && (
                            <p className="text-xs text-gray-300">{ev.description}</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">{formatDate(ev.uploadedAt)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Order Status */}
          <Card>
            <div className="flex items-center gap-3 mb-6">
              <div className={`p-3 rounded-xl ${
                order.status === 'cancelled' || order.status === 'disputed'
                  ? 'bg-error/20 text-error'
                  : order.status === 'delivered' || order.status === 'completed'
                  ? 'bg-success/20 text-success'
                  : 'bg-warning/20 text-warning'
              }`}>
                {getStatusIcon(order.status)}
              </div>
              <div>
                <p className="text-sm text-gray-400">Order Status</p>
                <Badge variant={getOrderStatusColor(order.status)} size="lg">
                  {(order.status || 'unknown').charAt(0).toUpperCase() + (order.status || 'unknown').slice(1)}
                </Badge>
              </div>
            </div>

            {/* Timeline */}
            <div className="space-y-4">
              {orderTimeline.map((step, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className={`w-3 h-3 rounded-full mt-1 ${
                    step.completed ? 'bg-success' : 'bg-dark-600'
                  }`} />
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${step.completed ? 'text-white' : 'text-gray-500'}`}>
                      {step.status}
                    </p>
                    {step.date && step.completed && (
                      <p className="text-xs text-gray-500">{formatDate(step.date)}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Buyer Info */}
          <Card title="Buyer">
            <Link
              to={`/users/${order.buyer.id}`}
              className="flex items-center gap-3 p-3 -m-3 rounded-lg hover:bg-white/5 transition-colors"
            >
              {getImageUrl(order.buyer.avatar) ? (
                <img
                  src={getImageUrl(order.buyer.avatar)}
                  alt={order.buyer.name}
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                  <span className="text-white font-bold text-lg">{order.buyer.name?.charAt(0) || '?'}</span>
                </div>
              )}
              <div className="flex-1">
                <p className="font-medium text-white">{order.buyer.name}</p>
                <p className="text-sm text-gray-400">{order.buyer.username}</p>
                <p className="text-xs text-gray-500">{order.buyer.email}</p>
              </div>
            </Link>
          </Card>

          {/* Seller Info */}
          <Card title="Seller">
            <Link
              to={`/users/${order.seller.id}`}
              className="flex items-center gap-3 p-3 -m-3 rounded-lg hover:bg-white/5 transition-colors"
            >
              {getImageUrl(order.seller.avatar) ? (
                <img
                  src={getImageUrl(order.seller.avatar)}
                  alt={order.seller.name}
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                  <span className="text-white font-bold text-lg">{order.seller.name?.charAt(0) || '?'}</span>
                </div>
              )}
              <div className="flex-1">
                <p className="font-medium text-white">{order.seller.name}</p>
                <p className="text-sm text-gray-400">{order.seller.username}</p>
              </div>
            </Link>
          </Card>

          {/* Order Dates */}
          <Card title="Dates">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-500" />
                <div>
                  <p className="text-xs text-gray-500">Created</p>
                  <p className="text-sm text-white">{formatDate(order.createdAt)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-gray-500" />
                <div>
                  <p className="text-xs text-gray-500">Last Updated</p>
                  <p className="text-sm text-white">{formatDate(order.updatedAt)}</p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Cancel Modal */}
      <ConfirmModal
        isOpen={cancelModal.isOpen}
        onClose={cancelModal.close}
        onConfirm={handleCancel}
        title="Cancel Order"
        message={`Are you sure you want to cancel order "${order.orderNumber}"? This will refund ${formatSOL(order.escrow?.amount || order.total)} SOL to the buyer.`}
        confirmText="Cancel & Refund"
        variant="danger"
        loading={loading}
      />

      {/* Dispute Resolution Modal */}
      {disputeModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-dark-800 border border-white/10 rounded-2xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-xl bg-warning/20">
                <Shield className="w-5 h-5 text-warning" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">
                  {disputeModal.action === 'favor_buyer' && 'Favor Buyer - Full Refund'}
                  {disputeModal.action === 'favor_seller' && 'Favor Seller - Release Payment'}
                  {disputeModal.action === 'partial' && 'Partial Payment Split'}
                </h3>
                <p className="text-sm text-gray-400">
                  {disputeModal.action === 'favor_buyer' && `Refund ${formatSOL(order.escrow?.amount || 0)} SOL to buyer's wallet`}
                  {disputeModal.action === 'favor_seller' && `Release ${formatSOL(order.escrow?.amount || 0)} SOL to seller's wallet`}
                  {disputeModal.action === 'partial' && `Split ${formatSOL(order.escrow?.amount || 0)} SOL between buyer and seller`}
                </p>
              </div>
            </div>

            {disputeModal.action === 'partial' && (
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">Buyer Amount (SOL)</label>
                  <input
                    type="number"
                    step="0.001"
                    value={partialBuyerAmount}
                    onChange={(e) => setPartialBuyerAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 bg-dark-700 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">Seller Amount (SOL)</label>
                  <input
                    type="number"
                    step="0.001"
                    value={partialSellerAmount}
                    onChange={(e) => setPartialSellerAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 bg-dark-700 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                <p className="col-span-2 text-xs text-gray-500">
                  Max: {formatSOL(order.escrow?.amount || 0)} SOL
                </p>
              </div>
            )}

            <div className="mb-4">
              <label className="text-sm text-gray-400 mb-1 block">Resolution Notes</label>
              <textarea
                value={disputeResolution}
                onChange={(e) => setDisputeResolution(e.target.value)}
                rows={3}
                placeholder="Explain the resolution decision..."
                className="w-full px-3 py-2 bg-dark-700 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
              />
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setDisputeModal({ isOpen: false, action: '' })
                  setDisputeResolution('')
                  setPartialBuyerAmount('')
                  setPartialSellerAmount('')
                }}
              >
                Cancel
              </Button>
              <Button
                variant={disputeModal.action === 'favor_buyer' ? 'warning' : 'primary'}
                className="flex-1"
                loading={loading}
                onClick={handleResolveDispute}
              >
                Confirm Resolution
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default OrderDetail
