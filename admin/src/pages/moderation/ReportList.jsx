import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Eye,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Search,
  Flag,
  Image,
  User,
  MessageSquare,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
} from 'lucide-react'
import { toast } from '../../components/ui/Toast'
import { api } from '../../services/api'
import { useTable } from '../../hooks/useTable'
import Card from '../../components/ui/Card'
import Tabs from '../../components/ui/Tabs'
import Badge from '../../components/ui/Badge'
import Tooltip from '../../components/ui/Tooltip'
import { DataTable } from '../../components/shared'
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

const ReportList = () => {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('all')
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)

  // No dedicated moderation API yet - show empty state with proper loading
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 500)
    return () => clearTimeout(timer)
  }, [])

  // Filter reports based on active tab
  const filteredByTab = useMemo(() => {
    if (activeTab === 'all') return reports
    if (activeTab === 'pending') return reports.filter((r) => r.status === 'pending')
    if (activeTab === 'investigating') return reports.filter((r) => r.status === 'investigating')
    if (activeTab === 'resolved') return reports.filter((r) => r.status === 'resolved')
    if (activeTab === 'dismissed') return reports.filter((r) => r.status === 'dismissed')
    return reports
  }, [activeTab, reports])

  // Compute stats from reports data
  const stats = useMemo(() => {
    const total = reports.length
    const pending = reports.filter((r) => r.status === 'pending').length
    const investigating = reports.filter((r) => r.status === 'investigating').length
    const resolved = reports.filter((r) => r.status === 'resolved').length
    const dismissed = reports.filter((r) => r.status === 'dismissed').length
    const highPriority = reports.filter((r) => r.priority === 'high' && r.status === 'pending').length
    const nftReports = reports.filter((r) => r.type === 'nft').length
    const userReports = reports.filter((r) => r.type === 'user').length

    return { total, pending, investigating, resolved, dismissed, highPriority, nftReports, userReports }
  }, [reports])

  const tabs = [
    { id: 'all', label: 'All Reports', badge: stats.total },
    { id: 'pending', label: 'Pending', badge: stats.pending },
    { id: 'investigating', label: 'Investigating', badge: stats.investigating },
    { id: 'resolved', label: 'Resolved', badge: stats.resolved },
    { id: 'dismissed', label: 'Dismissed', badge: stats.dismissed },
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
    { value: 'nft', label: 'NFT' },
    { value: 'user', label: 'User' },
    { value: 'comment', label: 'Comment' },
  ]

  const priorityOptions = [
    { value: 'all', label: 'All Priorities' },
    { value: 'high', label: 'High' },
    { value: 'medium', label: 'Medium' },
    { value: 'low', label: 'Low' },
  ]

  const reasonOptions = [
    { value: 'all', label: 'All Reasons' },
    ...reportReasons,
  ]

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

  const columns = [
    {
      key: 'id',
      label: 'Report ID',
      sortable: true,
      render: (value, row) => (
        <div>
          <p className="font-medium text-white">{value}</p>
          <p className="text-xs text-gray-400">{formatDate(row.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'type',
      label: 'Type',
      render: (value) => (
        <Badge variant={getReportTypeColor(value)} icon={getTypeIcon(value)}>
          {value.charAt(0).toUpperCase() + value.slice(1)}
        </Badge>
      ),
    },
    {
      key: 'reportedContent',
      label: 'Reported',
      render: (value, row) => (
        <div className="flex items-center gap-3">
          {value?.image ? (
            <img
              src={value.image}
              alt={value.title}
              className="w-10 h-10 rounded-lg object-cover object-top bg-dark-700"
            />
          ) : row.reportedUser?.avatar ? (
            <img
              src={row.reportedUser.avatar}
              alt={row.reportedUser.name}
              className="w-10 h-10 rounded-full object-cover bg-dark-700"
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-dark-700 flex items-center justify-center">
              {getTypeIcon(row.type)}
            </div>
          )}
          <div>
            <p className="text-sm text-white truncate max-w-[150px]">
              {value?.title || row.reportedUser?.name || 'Unknown'}
            </p>
            <p className="text-xs text-gray-400">
              {row.reportedUser?.username || ''}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'reporter',
      label: 'Reporter',
      render: (value) => (
        <div className="flex items-center gap-2">
          <img
            src={value.avatar}
            alt={value.name}
            className="w-6 h-6 rounded-full"
          />
          <span className="text-sm text-gray-300">{value.username}</span>
        </div>
      ),
    },
    {
      key: 'reason',
      label: 'Reason',
      render: (value) => (
        <span className="text-sm text-gray-300">{getReasonLabel(value)}</span>
      ),
    },
    {
      key: 'priority',
      label: 'Priority',
      render: (value) => (
        <Badge variant={getReportPriorityColor(value)} icon={getPriorityIcon(value)}>
          {value.charAt(0).toUpperCase() + value.slice(1)}
        </Badge>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (value) => (
        <Badge variant={getReportStatusColor(value)} icon={getStatusIcon(value)}>
          {value.charAt(0).toUpperCase() + value.slice(1)}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: '',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          <Tooltip content="View Report">
            <button
              onClick={(e) => {
                e.stopPropagation()
                navigate(`/moderation/${row.id}`)
              }}
              className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg"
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
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="p-2 bg-warning/10 rounded-lg">
              <Clock className="w-5 h-5 text-warning" />
            </div>
          </div>
          <p className="text-2xl font-bold text-white">{stats.pending}</p>
          <p className="text-sm text-gray-400">Pending</p>
        </Card>
        <Card className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="p-2 bg-error/10 rounded-lg">
              <ShieldAlert className="w-5 h-5 text-error" />
            </div>
          </div>
          <p className="text-2xl font-bold text-error">{stats.highPriority}</p>
          <p className="text-sm text-gray-400">High Priority</p>
        </Card>
        <Card className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Image className="w-5 h-5 text-primary" />
            </div>
          </div>
          <p className="text-2xl font-bold text-white">{stats.nftReports}</p>
          <p className="text-sm text-gray-400">NFT Reports</p>
        </Card>
        <Card className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="p-2 bg-secondary/10 rounded-lg">
              <User className="w-5 h-5 text-secondary" />
            </div>
          </div>
          <p className="text-2xl font-bold text-white">{stats.userReports}</p>
          <p className="text-sm text-gray-400">User Reports</p>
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
            className="px-4 py-2.5 bg-dark-700 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            {typeOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <select
            value={filters.priority || 'all'}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value === 'all' ? '' : e.target.value })}
            className="px-4 py-2.5 bg-dark-700 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            {priorityOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <select
            value={filters.reason || 'all'}
            onChange={(e) => setFilters({ ...filters, reason: e.target.value === 'all' ? '' : e.target.value })}
            className="px-4 py-2.5 bg-dark-700 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            {reasonOptions.map(opt => (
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
          onRowClick={(row) => navigate(`/moderation/${row.id}`)}
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={setItemsPerPage}
          emptyIcon={Flag}
          emptyTitle="No reports found"
          emptyDescription="Try adjusting your search or filters"
        />
      </Card>
    </div>
  )
}

export default ReportList
