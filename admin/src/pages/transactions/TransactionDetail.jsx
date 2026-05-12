import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ExternalLink,
  Copy,
  Wallet,
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  ArrowUpRight,
  ArrowDownLeft,
  Coins,
  Hash,
  Globe,
  Calendar,
  AlertTriangle,
  Image,
} from 'lucide-react'
import { toast } from '../../components/ui/Toast'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import { ConfirmModal } from '../../components/shared'
import { useModal } from '../../hooks/useModal'
import { formatDate } from '../../utils/formatters'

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

const TransactionDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [transaction, setTransaction] = useState(null)
  const [loading, setLoading] = useState(true)

  const retryModal = useModal()
  const refundModal = useModal()
  const [actionLoading, setActionLoading] = useState(false)

  // Load transaction (no API endpoint yet - will show not found)
  useEffect(() => {
    setLoading(false)
  }, [id])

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

  const handleCopy = (text, label) => {
    navigator.clipboard.writeText(text)
    toast.success(`${label} copied to clipboard`)
  }

  const handleRetry = async () => {
    setActionLoading(true)
    await new Promise((r) => setTimeout(r, 1500))
    toast.success('Transaction retry initiated')
    retryModal.close()
    setActionLoading(false)
  }

  const handleRefund = async () => {
    setActionLoading(true)
    await new Promise((r) => setTimeout(r, 1500))
    toast.success('Refund initiated successfully')
    refundModal.close()
    setActionLoading(false)
  }

  const InfoRow = ({ icon: Icon, label, value, copyable = false, mono = false }) => (
    <div className="flex items-start justify-between py-3 border-b border-white/5 last:border-0">
      <div className="flex items-center gap-2 text-gray-400">
        <Icon className="w-4 h-4" />
        <span>{label}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className={`text-white ${mono ? 'font-mono text-sm' : ''}`}>{value}</span>
        {copyable && (
          <button
            onClick={() => handleCopy(value, label)}
            className="p-1 text-gray-500 hover:text-white rounded"
          >
            <Copy className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  )

  if (loading) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-400">Loading transaction...</p>
      </div>
    )
  }

  if (!transaction) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-white">Transaction not found</h2>
        <p className="text-gray-400 mt-2">The transaction you're looking for doesn't exist.</p>
        <Button variant="primary" className="mt-4" onClick={() => navigate('/transactions')}>
          Back to Transactions
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/transactions')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-dark-700 hover:bg-dark-600 text-white rounded-xl transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-white">{transaction.id}</h1>
              <Badge
                variant={getTransactionStatusColor(transaction.status)}
                icon={getStatusIcon(transaction.status)}
              >
                {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
              </Badge>
            </div>
            <p className="text-gray-400 mt-1">Transaction Details</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {transaction.status === 'failed' && (
            <Button
              variant="outline"
              icon={RefreshCw}
              onClick={() => retryModal.open()}
            >
              Retry
            </Button>
          )}
          {transaction.status === 'completed' && transaction.type === 'sale' && (
            <Button
              variant="outline"
              icon={RefreshCw}
              onClick={() => refundModal.open()}
            >
              Refund
            </Button>
          )}
          {transaction.txHash && (
            <Button variant="outline" icon={ExternalLink}>
              View on Explorer
            </Button>
          )}
        </div>
      </div>

      {/* Failed Transaction Alert */}
      {transaction.status === 'failed' && transaction.failReason && (
        <div className="p-4 rounded-xl border bg-error/10 border-error/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 mt-0.5 text-error" />
            <div>
              <p className="font-medium text-error">Transaction Failed</p>
              <p className="text-sm text-gray-400 mt-1">{transaction.failReason}</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Transaction Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Amount Summary */}
          <Card>
            <div className="grid grid-cols-3 gap-6">
              <div className="text-center p-4 bg-white/5 rounded-xl">
                <p className="text-sm text-gray-400">Amount</p>
                <p className="text-2xl font-bold text-white mt-1">
                  {transaction.amount} {transaction.currency}
                </p>
                <p className="text-sm text-gray-500">{formatCurrency(transaction.usdValue)}</p>
              </div>
              <div className="text-center p-4 bg-white/5 rounded-xl">
                <p className="text-sm text-gray-400">Fee</p>
                <p className="text-2xl font-bold text-warning mt-1">
                  {transaction.fee} {transaction.currency}
                </p>
                <p className="text-sm text-gray-500">{formatCurrency(transaction.feeUsd)}</p>
              </div>
              <div className="text-center p-4 bg-white/5 rounded-xl">
                <p className="text-sm text-gray-400">Net Amount</p>
                <p className="text-2xl font-bold text-success mt-1">
                  {transaction.netAmount} {transaction.currency}
                </p>
                <p className="text-sm text-gray-500">{formatCurrency(transaction.netUsd)}</p>
              </div>
            </div>
          </Card>

          {/* Transaction Info */}
          <Card title="Transaction Information">
            <div className="space-y-0">
              <InfoRow
                icon={Hash}
                label="Transaction ID"
                value={transaction.id}
                copyable
              />
              <InfoRow
                icon={DollarSign}
                label="Type"
                value={
                  <Badge variant={getTransactionTypeColor(transaction.type)} icon={getTypeIcon(transaction.type)}>
                    {getTransactionTypeLabel(transaction.type)}
                  </Badge>
                }
              />
              <InfoRow
                icon={Globe}
                label="Network"
                value={transaction.network}
              />
              {transaction.txHash && (
                <InfoRow
                  icon={Hash}
                  label="Transaction Hash"
                  value={transaction.txHash}
                  copyable
                  mono
                />
              )}
              {transaction.blockNumber && (
                <InfoRow
                  icon={Hash}
                  label="Block Number"
                  value={transaction.blockNumber.toLocaleString()}
                />
              )}
              <InfoRow
                icon={Calendar}
                label="Created At"
                value={formatDate(transaction.createdAt)}
              />
              {transaction.completedAt && (
                <InfoRow
                  icon={CheckCircle}
                  label="Completed At"
                  value={formatDate(transaction.completedAt)}
                />
              )}
            </div>
          </Card>

          {/* Related Item */}
          {transaction.item && (
            <Card title="Related Item">
              <div className="flex items-center gap-4">
                {transaction.item.image ? (
                  <img
                    src={transaction.item.image}
                    alt={transaction.item.title}
                    className="w-20 h-20 rounded-xl object-cover object-top bg-dark-700"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-xl bg-dark-700 flex items-center justify-center">
                    <Image className="w-8 h-8 text-gray-500" />
                  </div>
                )}
                <div>
                  <p className="text-lg font-semibold text-white">{transaction.item.title}</p>
                  <p className="text-sm text-gray-400 mt-1">ID: {transaction.item.id}</p>
                  <Badge variant="default" className="mt-2">
                    {transaction.item.type.charAt(0).toUpperCase() + transaction.item.type.slice(1)}
                  </Badge>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Right Column - Parties */}
        <div className="space-y-6">
          {/* From */}
          <Card title="From">
            <div className="flex items-center gap-4">
              {transaction.from.avatar ? (
                <img
                  src={transaction.from.avatar}
                  alt={transaction.from.name}
                  className="w-14 h-14 rounded-full object-cover"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-primary/20 flex items-center justify-center">
                  <Wallet className="w-6 h-6 text-primary" />
                </div>
              )}
              <div>
                <p className="font-medium text-white">{transaction.from.name}</p>
                {transaction.from.username && (
                  <p className="text-sm text-gray-400">{transaction.from.username}</p>
                )}
              </div>
            </div>
            <div className="mt-4 p-3 bg-white/5 rounded-xl">
              <p className="text-xs text-gray-500 mb-1">Wallet Address</p>
              <div className="flex items-center justify-between">
                <p className="text-sm font-mono text-white">{transaction.from.wallet}</p>
                <button
                  onClick={() => handleCopy(transaction.from.wallet, 'Wallet address')}
                  className="p-1 text-gray-500 hover:text-white rounded"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>
            {transaction.from.id !== 'PLATFORM' && transaction.from.id.startsWith('USR') && (
              <Button
                variant="outline"
                size="sm"
                icon={ExternalLink}
                className="w-full mt-4"
                onClick={() => navigate(`/users/${transaction.from.id}`)}
              >
                View Profile
              </Button>
            )}
          </Card>

          {/* To */}
          <Card title="To">
            <div className="flex items-center gap-4">
              {transaction.to.avatar ? (
                <img
                  src={transaction.to.avatar}
                  alt={transaction.to.name}
                  className="w-14 h-14 rounded-full object-cover"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-secondary/20 flex items-center justify-center">
                  <Wallet className="w-6 h-6 text-secondary" />
                </div>
              )}
              <div>
                <p className="font-medium text-white">{transaction.to.name}</p>
                {transaction.to.username && (
                  <p className="text-sm text-gray-400">{transaction.to.username}</p>
                )}
              </div>
            </div>
            <div className="mt-4 p-3 bg-white/5 rounded-xl">
              <p className="text-xs text-gray-500 mb-1">Wallet Address</p>
              <div className="flex items-center justify-between">
                <p className="text-sm font-mono text-white">{transaction.to.wallet}</p>
                <button
                  onClick={() => handleCopy(transaction.to.wallet, 'Wallet address')}
                  className="p-1 text-gray-500 hover:text-white rounded"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>
            {transaction.to.id !== 'PLATFORM' && transaction.to.id.startsWith('USR') && (
              <Button
                variant="outline"
                size="sm"
                icon={ExternalLink}
                className="w-full mt-4"
                onClick={() => navigate(`/users/${transaction.to.id}`)}
              >
                View Profile
              </Button>
            )}
          </Card>

          {/* Quick Actions */}
          <Card title="Quick Actions">
            <div className="space-y-2">
              {transaction.txHash && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={ExternalLink}
                  className="w-full"
                >
                  View on Solana Explorer
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                icon={Copy}
                className="w-full"
                onClick={() => handleCopy(transaction.id, 'Transaction ID')}
              >
                Copy Transaction ID
              </Button>
              {transaction.status === 'pending' && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={XCircle}
                  className="w-full text-error hover:bg-error/10"
                >
                  Cancel Transaction
                </Button>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Retry Modal */}
      <ConfirmModal
        isOpen={retryModal.isOpen}
        onClose={retryModal.close}
        onConfirm={handleRetry}
        title="Retry Transaction"
        message="Are you sure you want to retry this transaction? This will create a new transaction attempt with the same parameters."
        confirmText="Retry"
        variant="primary"
        loading={actionLoading}
      />

      {/* Refund Modal */}
      <ConfirmModal
        isOpen={refundModal.isOpen}
        onClose={refundModal.close}
        onConfirm={handleRefund}
        title="Initiate Refund"
        message={`Are you sure you want to refund ${transaction.amount} ${transaction.currency} (${formatCurrency(transaction.usdValue)}) to ${transaction.from.name}?`}
        confirmText="Refund"
        variant="warning"
        loading={actionLoading}
      />
    </div>
  )
}

export default TransactionDetail
