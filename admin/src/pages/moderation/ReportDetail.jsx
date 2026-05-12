import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft,
  ExternalLink,
  Flag,
  Image,
  User,
  MessageSquare,
  Clock,
  Search,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Ban,
  Trash2,
  Eye,
  EyeOff,
  FileText,
  Calendar,
  Link as LinkIcon,
} from 'lucide-react'
import { toast } from '../../components/ui/Toast'
import { api } from '../../services/api'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import { ConfirmModal } from '../../components/shared'
import { useModal } from '../../hooks/useModal'
import { formatDate } from '../../utils/formatters'

// Report reason options (moved inline from dummyReports)
const reportReasons = [
  { value: 'copyright', label: 'Copyright Infringement' },
  { value: 'counterfeit', label: 'Counterfeit/Fake' },
  { value: 'fraud', label: 'Fraud/Scam' },
  { value: 'inappropriate', label: 'Inappropriate Content' },
  { value: 'harassment', label: 'Harassment/Abuse' },
  { value: 'impersonation', label: 'Impersonation' },
  { value: 'spam', label: 'Spam' },
  { value: 'misleading', label: 'Misleading Information' },
  { value: 'other', label: 'Other' },
]

// Helper functions (moved inline from dummyReports)
const getReportStatusColor = (status) => {
  switch (status) {
    case 'pending':
      return 'warning'
    case 'investigating':
      return 'info'
    case 'resolved':
      return 'success'
    case 'dismissed':
      return 'default'
    default:
      return 'default'
  }
}

const getReportPriorityColor = (priority) => {
  switch (priority) {
    case 'high':
      return 'error'
    case 'medium':
      return 'warning'
    case 'low':
      return 'default'
    default:
      return 'default'
  }
}

const getReportTypeColor = (type) => {
  switch (type) {
    case 'nft':
      return 'primary'
    case 'user':
      return 'secondary'
    case 'comment':
      return 'info'
    default:
      return 'default'
  }
}

const ReportDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [adminNotes, setAdminNotes] = useState('')

  const resolveModal = useModal()
  const dismissModal = useModal()
  const removeContentModal = useModal()
  const banUserModal = useModal()

  // Load report - no API endpoint available yet, show empty state
  useEffect(() => {
    setLoading(false)
  }, [id])

  if (loading) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-400">Loading report...</p>
      </div>
    )
  }

  if (!report) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-white">Report not found</h2>
        <p className="text-gray-400 mt-2">The report you're looking for doesn't exist.</p>
        <Button variant="primary" className="mt-4" onClick={() => navigate('/moderation')}>
          Back to Reports
        </Button>
      </div>
    )
  }

  const getTypeIcon = (type) => {
    switch (type) {
      case 'nft':
        return <Image className="w-4 h-4" />
      case 'user':
        return <User className="w-4 h-4" />
      case 'comment':
        return <MessageSquare className="w-4 h-4" />
      default:
        return <Flag className="w-4 h-4" />
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4" />
      case 'investigating':
        return <Search className="w-4 h-4" />
      case 'resolved':
        return <CheckCircle className="w-4 h-4" />
      case 'dismissed':
        return <XCircle className="w-4 h-4" />
      default:
        return null
    }
  }

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'high':
        return <ShieldAlert className="w-4 h-4" />
      case 'medium':
        return <Shield className="w-4 h-4" />
      case 'low':
        return <ShieldCheck className="w-4 h-4" />
      default:
        return <Shield className="w-4 h-4" />
    }
  }

  const getReasonLabel = (reasonValue) => {
    const reason = reportReasons.find((r) => r.value === reasonValue)
    return reason ? reason.label : reasonValue
  }

  const handleStartInvestigation = async () => {
    setLoading(true)
    await new Promise((r) => setTimeout(r, 1000))
    toast.success('Investigation started')
    setLoading(false)
  }

  const handleResolve = async () => {
    setLoading(true)
    await new Promise((r) => setTimeout(r, 1000))
    toast.success('Report resolved successfully')
    resolveModal.close()
    setLoading(false)
  }

  const handleDismiss = async () => {
    setLoading(true)
    await new Promise((r) => setTimeout(r, 1000))
    toast.success('Report dismissed')
    dismissModal.close()
    setLoading(false)
  }

  const handleRemoveContent = async () => {
    setLoading(true)
    await new Promise((r) => setTimeout(r, 1000))
    toast.success('Content removed successfully')
    removeContentModal.close()
    setLoading(false)
  }

  const handleBanUser = async () => {
    setLoading(true)
    await new Promise((r) => setTimeout(r, 1000))
    toast.success('User banned successfully')
    banUserModal.close()
    setLoading(false)
  }

  const handleWarnUser = async () => {
    setLoading(true)
    await new Promise((r) => setTimeout(r, 1000))
    toast.success('Warning sent to user')
    setLoading(false)
  }

  const handleSaveNotes = async () => {
    setLoading(true)
    await new Promise((r) => setTimeout(r, 1000))
    toast.success('Notes saved')
    setLoading(false)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            icon={ArrowLeft}
            onClick={() => navigate('/moderation')}
          >
            Back
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-white">{report.id}</h1>
              <Badge variant={getReportStatusColor(report.status)} icon={getStatusIcon(report.status)}>
                {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
              </Badge>
            </div>
            <p className="text-gray-400 mt-1">Content Moderation Report</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {report.status === 'pending' && (
            <Button
              variant="outline"
              icon={Search}
              onClick={handleStartInvestigation}
              loading={loading}
            >
              Start Investigation
            </Button>
          )}

          {(report.status === 'pending' || report.status === 'investigating') && (
            <>
              <Button
                variant="primary"
                icon={CheckCircle}
                onClick={() => resolveModal.open()}
              >
                Resolve
              </Button>
              <Button
                variant="outline"
                icon={XCircle}
                onClick={() => dismissModal.open()}
              >
                Dismiss
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Priority Alert for High Priority */}
      {report.priority === 'high' && report.status === 'pending' && (
        <div className="p-4 rounded-xl border bg-error/10 border-error/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 mt-0.5 text-error" />
            <div>
              <p className="font-medium text-error">High Priority Report</p>
              <p className="text-sm text-gray-400 mt-1">
                This report requires immediate attention. Please review and take action as soon as possible.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Report Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Report Info */}
          <Card title="Report Information">
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Type</p>
                  <Badge variant={getReportTypeColor(report.type)} icon={getTypeIcon(report.type)} className="mt-1">
                    {report.type.charAt(0).toUpperCase() + report.type.slice(1)}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Priority</p>
                  <Badge variant={getReportPriorityColor(report.priority)} icon={getPriorityIcon(report.priority)} className="mt-1">
                    {report.priority.charAt(0).toUpperCase() + report.priority.slice(1)}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Reason</p>
                  <p className="text-white font-medium mt-1">{getReasonLabel(report.reason)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Created</p>
                  <p className="text-white font-medium mt-1 flex items-center gap-1">
                    <Calendar className="w-4 h-4 text-gray-500" />
                    {formatDate(report.createdAt)}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10">
                <p className="text-sm text-gray-500 mb-2">Description</p>
                <p className="text-gray-300">{report.description}</p>
              </div>

              {/* Evidence */}
              {report.evidence && report.evidence.length > 0 && (
                <div className="pt-4 border-t border-white/10">
                  <p className="text-sm text-gray-500 mb-2">Evidence Provided</p>
                  <div className="space-y-2">
                    {report.evidence.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-2 p-2 bg-white/5 rounded-lg"
                      >
                        <LinkIcon className="w-4 h-4 text-gray-500" />
                        <span className="text-sm text-gray-300">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Reported Content */}
          {report.reportedContent && (
            <Card title="Reported Content">
              <div className="flex items-start gap-4">
                {report.reportedContent.image && (
                  <img
                    src={report.reportedContent.image}
                    alt={report.reportedContent.title}
                    className="w-32 h-32 rounded-xl object-cover object-top bg-dark-700"
                  />
                )}
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white">{report.reportedContent.title}</h3>
                  <Badge variant={getReportTypeColor(report.reportedContent.type)} className="mt-2">
                    {report.reportedContent.type.charAt(0).toUpperCase() + report.reportedContent.type.slice(1)}
                  </Badge>
                  {report.reportedContent.text && (
                    <p className="text-gray-400 mt-3 text-sm italic">"{report.reportedContent.text}"</p>
                  )}
                  <div className="flex items-center gap-2 mt-4">
                    {report.type === 'nft' && (
                      <Button
                        variant="outline"
                        size="sm"
                        icon={Eye}
                        onClick={() => navigate(`/nfts/${report.reportedContent.id}`)}
                      >
                        View NFT
                      </Button>
                    )}
                    <Button
                      variant="danger"
                      size="sm"
                      icon={EyeOff}
                      onClick={() => removeContentModal.open()}
                    >
                      Hide Content
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      icon={Trash2}
                      onClick={() => removeContentModal.open()}
                    >
                      Remove Content
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Admin Notes */}
          <Card title="Admin Notes">
            <div className="space-y-4">
              <textarea
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Add internal notes about this report..."
                className="w-full h-32 bg-dark-700 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary resize-none"
              />
              <div className="flex justify-end">
                <Button
                  variant="primary"
                  icon={FileText}
                  onClick={handleSaveNotes}
                  loading={loading}
                >
                  Save Notes
                </Button>
              </div>
            </div>
          </Card>

          {/* Resolution Details (if resolved) */}
          {report.resolution && (
            <Card title="Resolution">
              <div className="p-4 bg-success/10 border border-success/20 rounded-xl">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 mt-0.5 text-success" />
                  <div>
                    <p className="font-medium text-success">
                      {report.resolution.action === 'content_removed' && 'Content Removed'}
                      {report.resolution.action === 'warning_issued' && 'Warning Issued'}
                      {report.resolution.action === 'user_banned' && 'User Banned'}
                      {report.resolution.action === 'dismissed' && 'Report Dismissed'}
                    </p>
                    <p className="text-sm text-gray-400 mt-1">
                      Resolved by {report.resolution.resolvedBy} on {formatDate(report.resolution.resolvedAt)}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Right Column - Users Involved */}
        <div className="space-y-6">
          {/* Reporter */}
          <Card title="Reporter">
            <div className="flex items-center gap-3">
              <img
                src={report.reporter.avatar}
                alt={report.reporter.name}
                className="w-12 h-12 rounded-full object-cover"
              />
              <div>
                <p className="font-medium text-white">{report.reporter.name}</p>
                <p className="text-sm text-gray-400">{report.reporter.username}</p>
              </div>
            </div>
            <div className="mt-4">
              <Button
                variant="outline"
                size="sm"
                icon={ExternalLink}
                className="w-full"
                onClick={() => navigate(`/users/${report.reporter.id}`)}
              >
                View Profile
              </Button>
            </div>
          </Card>

          {/* Reported User */}
          <Card title="Reported User">
            <div className="flex items-center gap-3">
              <img
                src={report.reportedUser.avatar}
                alt={report.reportedUser.name}
                className="w-12 h-12 rounded-full object-cover"
              />
              <div>
                <p className="font-medium text-white">{report.reportedUser.name}</p>
                <p className="text-sm text-gray-400">{report.reportedUser.username}</p>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <Button
                variant="outline"
                size="sm"
                icon={ExternalLink}
                className="w-full"
                onClick={() => navigate(`/users/${report.reportedUser.id}`)}
              >
                View Profile
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={AlertTriangle}
                className="w-full"
                onClick={handleWarnUser}
                loading={loading}
              >
                Send Warning
              </Button>
              <Button
                variant="danger"
                size="sm"
                icon={Ban}
                className="w-full"
                onClick={() => banUserModal.open()}
              >
                Ban User
              </Button>
            </div>
          </Card>

          {/* Quick Actions */}
          <Card title="Quick Actions">
            <div className="space-y-2">
              {report.status === 'pending' && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={Search}
                  className="w-full"
                  onClick={handleStartInvestigation}
                  loading={loading}
                >
                  Start Investigation
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                icon={CheckCircle}
                className="w-full"
                onClick={() => resolveModal.open()}
                disabled={report.status === 'resolved' || report.status === 'dismissed'}
              >
                Mark as Resolved
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={XCircle}
                className="w-full"
                onClick={() => dismissModal.open()}
                disabled={report.status === 'resolved' || report.status === 'dismissed'}
              >
                Dismiss Report
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Resolve Modal */}
      <ConfirmModal
        isOpen={resolveModal.isOpen}
        onClose={resolveModal.close}
        onConfirm={handleResolve}
        title="Resolve Report"
        message="Are you sure you want to mark this report as resolved? This action indicates that appropriate action has been taken."
        confirmText="Resolve"
        variant="success"
        loading={loading}
      />

      {/* Dismiss Modal */}
      <ConfirmModal
        isOpen={dismissModal.isOpen}
        onClose={dismissModal.close}
        onConfirm={handleDismiss}
        title="Dismiss Report"
        message="Are you sure you want to dismiss this report? This indicates the report was reviewed and no action was necessary."
        confirmText="Dismiss"
        variant="default"
        loading={loading}
      />

      {/* Remove Content Modal */}
      <ConfirmModal
        isOpen={removeContentModal.isOpen}
        onClose={removeContentModal.close}
        onConfirm={handleRemoveContent}
        title="Remove Content"
        message="Are you sure you want to remove this content? This action will hide the content from all users and notify the content owner."
        confirmText="Remove Content"
        variant="danger"
        loading={loading}
      />

      {/* Ban User Modal */}
      <ConfirmModal
        isOpen={banUserModal.isOpen}
        onClose={banUserModal.close}
        onConfirm={handleBanUser}
        title="Ban User"
        message={`Are you sure you want to ban "${report.reportedUser.name}"? They will lose access to their account and all their listings will be hidden.`}
        confirmText="Ban User"
        variant="danger"
        loading={loading}
      />
    </div>
  )
}

export default ReportDetail
