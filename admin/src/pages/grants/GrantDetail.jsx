import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  DollarSign,
  Users,
  CheckCircle,
  Clock,
  XCircle,
  Pause,
  Play,
  Award,
  Calendar,
  Edit,
  Trash2,
  AlertTriangle,
  FileText,
  Target,
  Gift,
  ExternalLink,
  Plus,
} from 'lucide-react'
import { toast } from '../../components/ui/Toast'
import { api } from '../../services/api'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Tabs from '../../components/ui/Tabs'
import Input from '../../components/ui/Input'
import Modal from '../../components/ui/Modal'
import { ConfirmModal } from '../../components/shared'
import { useModal } from '../../hooks/useModal'
import { formatDate } from '../../utils/formatters'
import { getImageUrl } from '../../utils/helpers'

// Grant types
const grantTypes = [
  { value: 'funding', label: 'Artist Funding', color: 'primary' },
  { value: 'project', label: 'Project Grant', color: 'secondary' },
  { value: 'innovation', label: 'Innovation', color: 'info' },
  { value: 'research', label: 'Research', color: 'warning' },
  { value: 'impact', label: 'Impact', color: 'success' },
]

// Grant statuses
const grantStatuses = [
  { value: 'active', label: 'Active', color: 'success' },
  { value: 'upcoming', label: 'Upcoming', color: 'info' },
  { value: 'paused', label: 'Paused', color: 'warning' },
  { value: 'completed', label: 'Completed', color: 'default' },
]

// Application statuses
const applicationStatuses = [
  { value: 'pending', label: 'Pending Review', color: 'warning' },
  { value: 'approved', label: 'Approved', color: 'success' },
  { value: 'rejected', label: 'Rejected', color: 'error' },
]

const getGrantTypeColor = (type) => {
  const found = grantTypes.find((t) => t.value === type)
  return found ? found.color : 'default'
}

const getGrantStatusColor = (status) => {
  const found = grantStatuses.find((s) => s.value === status)
  return found ? found.color : 'default'
}

const getGrantTypeLabel = (type) => {
  const found = grantTypes.find((t) => t.value === type)
  return found ? found.label : type
}

const getApplicationStatusColor = (status) => {
  const found = applicationStatuses.find((s) => s.value === status)
  return found ? found.color : 'default'
}

const GrantDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()

  const [grant, setGrant] = useState(null)
  const [applications, setApplications] = useState([])
  const [fetchLoading, setFetchLoading] = useState(true)

  const [activeTab, setActiveTab] = useState('overview')
  const pauseModal = useModal()
  const deleteModal = useModal()
  const approveModal = useModal()
  const rejectModal = useModal()
  const [selectedApplication, setSelectedApplication] = useState(null)
  const [loading, setLoading] = useState(false)
  const createAppModal = useModal()
  const [createAppForm, setCreateAppForm] = useState({ title: '', description: '', fundingPurpose: '', applicantId: '' })
  const [createAppLoading, setCreateAppLoading] = useState(false)
  const [usersList, setUsersList] = useState([])
  const [usersLoading, setUsersLoading] = useState(false)
  const editModal = useModal()
  const [editForm, setEditForm] = useState({ title: '', description: '', fundingAmount: '', status: '' })
  const [editLoading, setEditLoading] = useState(false)

  // Normalize backend grant data to match frontend expectations
  const normalizeGrant = (raw) => {
    if (!raw) return null
    return {
      ...raw,
      id: raw._id || raw.id,
      title: raw.title || 'Untitled',
      description: raw.description || '',
      status: raw.status || 'active',
      type: raw.type || 'funding',
      budget: raw.fundingAmount || raw.budget || 0,
      distributed: raw.fundingAmount ? (raw.fundingAmount - (raw.currentBalance || 0)) : (raw.distributed || 0),
      applicants: raw.totalApplications || raw.applicants || 0,
      approved: raw.approvedCount || raw.approved || 0,
      pending: raw.pendingCount || raw.pending || 0,
      rejected: raw.rejected || 0,
      maxPerArtist: raw.maxPerArtist || 0,
      deadline: raw.applicationEndDate || raw.votingEndDate || raw.deadline,
      startDate: raw.applicationStartDate || raw.startDate || raw.createdAt,
      endDate: raw.votingEndDate || raw.endDate,
      eligibility: raw.eligibility || [],
      benefits: raw.benefits || [],
    }
  }

  // Normalize application data
  const normalizeApplication = (app) => ({
    ...app,
    id: app._id || app.id,
    title: app.title || app.projectTitle || 'Untitled',
    description: app.description || '',
    requestedAmount: app.requestedAmount || 0,
    submittedAt: app.createdAt || app.submittedAt,
    applicant: {
      id: app.applicant?._id || app.applicant?.id || app.user?._id || '',
      name: app.applicant?.displayName || app.applicant?.name || app.user?.displayName || 'Unknown',
      username: app.applicant?.displayName || app.applicant?.username || app.user?.displayName || 'Unknown',
      avatar: getImageUrl(app.applicant?.avatar || app.user?.avatar),
    },
  })

  // Fetch grant data from API
  useEffect(() => {
    const fetchGrant = async () => {
      setFetchLoading(true)
      try {
        const data = await api.grants.getAllRounds()
        const rounds = Array.isArray(data) ? data : data.rounds || data.grants || data.data || []
        const found = rounds.find((g) => (g._id || g.id) === id)
        setGrant(normalizeGrant(found))
      } catch (error) {
        console.error('Failed to fetch grant:', error)
        setGrant(null)
      } finally {
        setFetchLoading(false)
      }
    }
    fetchGrant()
  }, [id])

  // Fetch applications from API
  const fetchApplications = async () => {
    try {
      const data = await api.grants.getAllApplications({ grantId: id })
      const raw = Array.isArray(data) ? data : data.applications || data.data || []
      setApplications(raw.map(normalizeApplication))
    } catch (error) {
      console.error('Failed to fetch applications:', error)
      setApplications([])
    }
  }

  useEffect(() => {
    fetchApplications()
  }, [id])

  // Fetch users for artist picker
  const fetchUsers = async () => {
    setUsersLoading(true)
    try {
      const data = await api.users.getAll({ limit: 100 })
      const raw = Array.isArray(data) ? data : data.users || data.data || []
      setUsersList(raw)
    } catch (error) {
      console.error('Failed to fetch users:', error)
    } finally {
      setUsersLoading(false)
    }
  }

  if (fetchLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="h-10 w-20 bg-dark-700 rounded-xl animate-pulse"></div>
          <div className="h-8 w-48 bg-dark-700 rounded-lg animate-pulse"></div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="bg-dark-800 rounded-2xl border border-white/10 p-6 animate-pulse">
              <div className="h-4 bg-dark-700 rounded w-20 mb-3"></div>
              <div className="h-8 bg-dark-700 rounded w-28"></div>
            </div>
          ))}
        </div>
        <div className="bg-dark-800 rounded-2xl border border-white/10 p-6 animate-pulse">
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="h-4 bg-dark-700 rounded w-full"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (!grant) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-white">Grant not found</h2>
        <p className="text-gray-400 mt-2">The grant you're looking for doesn't exist.</p>
        <Button variant="primary" className="mt-4" onClick={() => navigate('/grants')}>
          Back to Grants
        </Button>
      </div>
    )
  }

  // Calculate recipients count from loaded applications
  const recipientsCount = applications.filter(
    (app) => app.status === 'approved' || app.status === 'funded' || app.status === 'winner'
  ).length

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'applications', label: 'Applications', badge: applications.length || grant.applicants },
  ]

  const formatCurrency = (amount) => {
    return `${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 4 })} SOL`
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-4 h-4" />
      case 'upcoming':
        return <Clock className="w-4 h-4" />
      case 'paused':
        return <Pause className="w-4 h-4" />
      case 'completed':
        return <Award className="w-4 h-4" />
      default:
        return null
    }
  }

  const getAppStatusIcon = (status) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="w-4 h-4" />
      case 'pending':
        return <Clock className="w-4 h-4" />
      case 'rejected':
        return <XCircle className="w-4 h-4" />
      default:
        return null
    }
  }

  const handleClose = async () => {
    setLoading(true)
    try {
      await api.grants.closeRound(grant.id)
      toast.success('Grant round has been closed. Winner selected based on votes!')
      window.location.reload()
    } catch (error) {
      toast.error(error.message || 'Failed to close grant round')
    } finally {
      pauseModal.close()
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    setLoading(true)
    try {
      await api.grants.deleteRound(grant.id)
      toast.success('Grant has been deleted')
      navigate('/grants')
    } catch (error) {
      toast.error(error.message || 'Failed to delete grant')
    } finally {
      deleteModal.close()
      setLoading(false)
    }
  }

  const handleApprove = async () => {
    setLoading(true)
    try {
      await api.grants.updateApplicationStatus(selectedApplication.id, 'approved')
      toast.success(`Application from "${selectedApplication.applicant.name}" has been approved`)
      fetchApplications()
    } catch (error) {
      toast.error(error.message || 'Failed to approve application')
    } finally {
      approveModal.close()
      setSelectedApplication(null)
      setLoading(false)
    }
  }

  const handleReject = async () => {
    setLoading(true)
    try {
      await api.grants.updateApplicationStatus(selectedApplication.id, 'rejected')
      toast.success(`Application from "${selectedApplication.applicant.name}" has been rejected`)
      fetchApplications()
    } catch (error) {
      toast.error(error.message || 'Failed to reject application')
    } finally {
      rejectModal.close()
      setSelectedApplication(null)
      setLoading(false)
    }
  }

  const handleCreateApplication = async (e) => {
    e.preventDefault()
    setCreateAppLoading(true)
    try {
      await api.grants.createApplication({
        roundId: grant.id,
        title: createAppForm.title,
        description: createAppForm.description,
        fundingPurpose: createAppForm.fundingPurpose,
        status: 'approved',
        ...(createAppForm.applicantId && { applicantId: createAppForm.applicantId }),
      })
      toast.success('Application created successfully!')
      createAppModal.close()
      setCreateAppForm({ title: '', description: '', fundingPurpose: '', applicantId: '' })
      fetchApplications()
    } catch (error) {
      toast.error(error.message || 'Failed to create application')
    } finally {
      setCreateAppLoading(false)
    }
  }

  const handleOpenEdit = () => {
    setEditForm({
      title: grant.title || '',
      description: grant.description || '',
      fundingAmount: grant.budget || '',
      status: grant.status || 'active',
    })
    editModal.open()
  }

  const handleEditGrant = async (e) => {
    e.preventDefault()
    setEditLoading(true)
    try {
      await api.grants.updateRound(grant.id, {
        title: editForm.title,
        description: editForm.description,
        fundingAmount: parseFloat(editForm.fundingAmount),
        status: editForm.status,
      })
      toast.success('Grant round updated successfully!')
      editModal.close()
      window.location.reload()
    } catch (error) {
      toast.error(error.message || 'Failed to update grant round')
    } finally {
      setEditLoading(false)
    }
  }

  const remainingBudget = grant.budget - grant.distributed
  const progressPercentage = (grant.distributed / grant.budget) * 100

  const renderOverview = () => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Column */}
      <div className="lg:col-span-2 space-y-6">
        {/* Description */}
        <Card title="Description">
          <p className="text-gray-300">{grant.description}</p>
        </Card>

        {/* Budget Progress */}
        <Card title="Budget Distribution">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Total Budget</span>
              <span className="text-white font-bold">{formatCurrency(grant.budget)}</span>
            </div>
            <div className="h-4 bg-dark-600 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-success">{formatCurrency(grant.distributed)} distributed</span>
              <span className="text-gray-500">{formatCurrency(remainingBudget)} remaining</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Right Column */}
      <div className="space-y-6">
        {/* Stats */}
        <Card title="Statistics">
          <div className="space-y-4">
            <div className="flex items-center justify-between py-2 border-b border-white/5">
              <span className="text-gray-400">Max per Artist</span>
              <span className="text-white font-medium">{formatCurrency(grant.maxPerArtist)}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-white/5">
              <span className="text-gray-400">Total Applicants</span>
              <span className="text-white font-medium">{grant.applicants}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-white/5">
              <span className="text-gray-400">Approved</span>
              <span className="text-success font-medium">{grant.approved}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-white/5">
              <span className="text-gray-400">Pending</span>
              <span className="text-warning font-medium">{grant.pending}</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-gray-400">Rejected</span>
              <span className="text-error font-medium">{grant.rejected}</span>
            </div>
          </div>
        </Card>

        {/* Timeline */}
        <Card title="Timeline" icon={Calendar}>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 mt-2 rounded-full bg-primary" />
              <div>
                <p className="text-sm text-gray-400">Application Deadline</p>
                <p className="text-white">{formatDate(grant.deadline)}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 mt-2 rounded-full bg-secondary" />
              <div>
                <p className="text-sm text-gray-400">Start Date</p>
                <p className="text-white">{formatDate(grant.startDate)}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 mt-2 rounded-full bg-success" />
              <div>
                <p className="text-sm text-gray-400">End Date</p>
                <p className="text-white">{formatDate(grant.endDate)}</p>
              </div>
            </div>
          </div>
        </Card>

        {/* Metadata */}
        <Card title="Metadata">
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b border-white/5">
              <span className="text-gray-400 text-sm">Grant ID</span>
              <span className="text-white text-sm font-mono">{grant.id}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-white/5">
              <span className="text-gray-400 text-sm">Created</span>
              <span className="text-white text-sm">{formatDate(grant.createdAt)}</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="text-gray-400 text-sm">Updated</span>
              <span className="text-white text-sm">{formatDate(grant.updatedAt)}</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )

  const renderApplications = () => (
    <div className="space-y-4">
      {/* Add Application Button */}
      <div className="flex justify-end">
        <Button variant="primary" icon={Plus} onClick={() => { fetchUsers(); createAppModal.open(); }}>
          Add Application
        </Button>
      </div>

      {applications.length === 0 ? (
        <Card>
          <div className="text-center py-8">
            <FileText className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No applications yet</p>
            <p className="text-gray-500 text-sm mt-1">Click "Add Application" above to create one</p>
          </div>
        </Card>
      ) : (
        applications.map((app) => (
          <Card key={app.id}>
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                {getImageUrl(app.applicant.avatar) ? (
                  <img
                    src={getImageUrl(app.applicant.avatar)}
                    alt={app.applicant.name}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                    <span className="text-white font-bold text-lg">{app.applicant.name?.charAt(0) || '?'}</span>
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-white">{app.applicant.name}</p>
                    <Badge variant={getApplicationStatusColor(app.status)} icon={getAppStatusIcon(app.status)}>
                      {(app.status || 'unknown').charAt(0).toUpperCase() + (app.status || 'unknown').slice(1)}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-400">{app.applicant.username}</p>
                  <p className="text-white mt-2">{app.title}</p>
                  <p className="text-sm text-gray-400 mt-1">{app.description}</p>
                  <div className="flex items-center gap-4 mt-3 text-sm">
                    <span className="text-gray-400">
                      Requested: <span className="text-white font-medium">{formatCurrency(app.requestedAmount)}</span>
                    </span>
                    <span className="text-gray-400">
                      Submitted: <span className="text-white">{formatDate(app.submittedAt)}</span>
                    </span>
                  </div>
                  {app.rejectionReason && (
                    <div className="mt-3 p-3 bg-error/10 border border-error/20 rounded-lg">
                      <p className="text-sm text-error">{app.rejectionReason}</p>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {app.status === 'pending' && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={CheckCircle}
                      onClick={() => {
                        setSelectedApplication(app)
                        approveModal.open()
                      }}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={XCircle}
                      onClick={() => {
                        setSelectedApplication(app)
                        rejectModal.open()
                      }}
                    >
                      Reject
                    </Button>
                  </>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  icon={ExternalLink}
                  onClick={() => navigate(`/users/${app.applicant.id}`)}
                >
                  Profile
                </Button>
              </div>
            </div>
          </Card>
        ))
      )}
    </div>
  )

  const renderRecipients = () => {
    const approvedApps = applications.filter((app) => app.status === 'approved')
    return (
      <div className="space-y-4">
        {approvedApps.length === 0 ? (
          <Card>
            <div className="text-center py-8">
              <Award className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400">No recipients yet</p>
            </div>
          </Card>
        ) : (
          approvedApps.map((app) => (
            <Card key={app.id}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {getImageUrl(app.applicant.avatar) ? (
                    <img
                      src={getImageUrl(app.applicant.avatar)}
                      alt={app.applicant.name}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                      <span className="text-white font-bold text-lg">{app.applicant.name?.charAt(0) || '?'}</span>
                    </div>
                  )}
                  <div>
                    <p className="font-medium text-white">{app.applicant.name}</p>
                    <p className="text-sm text-gray-400">{app.title}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-success">{formatCurrency(app.requestedAmount)}</p>
                  <p className="text-sm text-gray-400">Approved {formatDate(app.reviewedAt)}</p>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/grants')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-dark-700 hover:bg-dark-600 text-white rounded-xl transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-white">{grant.title}</h1>
              <Badge variant={getGrantStatusColor(grant.status)} icon={getStatusIcon(grant.status)}>
                {(grant.status || 'unknown').charAt(0).toUpperCase() + (grant.status || 'unknown').slice(1)}
              </Badge>
              <Badge variant={getGrantTypeColor(grant.type)}>
                {getGrantTypeLabel(grant.type)}
              </Badge>
            </div>
            <p className="text-gray-400 mt-1">Grant Program</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <Button variant="outline" icon={Edit} onClick={handleOpenEdit}>
            Edit
          </Button>
          {grant.status !== 'completed' && grant.status !== 'cancelled' && (
            <Button
              variant="warning"
              icon={Pause}
              onClick={() => pauseModal.open()}
            >
              Close Round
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

      {/* Paused Alert */}
      {grant.status === 'paused' && grant.pauseReason && (
        <div className="p-4 rounded-xl border bg-warning/10 border-warning/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 mt-0.5 text-warning" />
            <div>
              <p className="font-medium text-warning">Grant Paused</p>
              <p className="text-sm text-gray-400 mt-1">{grant.pauseReason}</p>
            </div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <DollarSign className="w-5 h-5 text-primary" />
            </div>
          </div>
          <p className="text-2xl font-bold text-white">{formatCurrency(grant.budget)}</p>
          <p className="text-sm text-gray-400">Total Budget</p>
        </Card>
        <Card className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="p-2 bg-success/10 rounded-lg">
              <CheckCircle className="w-5 h-5 text-success" />
            </div>
          </div>
          <p className="text-2xl font-bold text-success">{formatCurrency(grant.distributed)}</p>
          <p className="text-sm text-gray-400">Distributed</p>
        </Card>
        <Card className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="p-2 bg-secondary/10 rounded-lg">
              <Users className="w-5 h-5 text-secondary" />
            </div>
          </div>
          <p className="text-2xl font-bold text-white">{grant.applicants}</p>
          <p className="text-sm text-gray-400">Applicants</p>
        </Card>
        <Card className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="p-2 bg-warning/10 rounded-lg">
              <Clock className="w-5 h-5 text-warning" />
            </div>
          </div>
          <p className="text-2xl font-bold text-warning">{grant.pending}</p>
          <p className="text-sm text-gray-400">Pending Review</p>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Tab Content */}
      {activeTab === 'overview' && renderOverview()}
      {activeTab === 'applications' && renderApplications()}

      {/* Close Round Modal */}
      <ConfirmModal
        isOpen={pauseModal.isOpen}
        onClose={pauseModal.close}
        onConfirm={handleClose}
        title="Close Grant Round"
        message="Are you sure you want to close this round? The application with the most votes will be selected as the winner. This action cannot be undone."
        confirmText="Close Round"
        variant="warning"
        loading={loading}
      />

      {/* Delete Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={deleteModal.close}
        onConfirm={handleDelete}
        title="Delete Grant"
        message="Are you sure you want to delete this grant? This action cannot be undone."
        confirmText="Delete"
        variant="danger"
        loading={loading}
      />

      {/* Approve Modal */}
      <ConfirmModal
        isOpen={approveModal.isOpen}
        onClose={approveModal.close}
        onConfirm={handleApprove}
        title="Approve Application"
        message={`Approve the application from "${selectedApplication?.applicant.name}" for ${formatCurrency(selectedApplication?.requestedAmount || 0)}?`}
        confirmText="Approve"
        variant="success"
        loading={loading}
      />

      {/* Reject Modal */}
      <ConfirmModal
        isOpen={rejectModal.isOpen}
        onClose={rejectModal.close}
        onConfirm={handleReject}
        title="Reject Application"
        message={`Are you sure you want to reject the application from "${selectedApplication?.applicant.name}"?`}
        confirmText="Reject"
        variant="danger"
        loading={loading}
      />

      {/* Edit Grant Modal */}
      <Modal
        isOpen={editModal.isOpen}
        onClose={editModal.close}
        title="Edit Grant Round"
        size="lg"
      >
        <form onSubmit={handleEditGrant} className="space-y-4">
          <Input
            label="Title *"
            value={editForm.title}
            onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
            required
          />
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
            <textarea
              value={editForm.description}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              rows={3}
              className="w-full bg-dark-700 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>
          <Input
            label="Funding Amount (SOL) *"
            type="number"
            value={editForm.fundingAmount}
            onChange={(e) => setEditForm({ ...editForm, fundingAmount: e.target.value })}
            required
          />
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Status</label>
            <select
              value={editForm.status}
              onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
              className="w-full bg-dark-700 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="upcoming">Upcoming</option>
              <option value="active">Active</option>
              <option value="voting">Voting</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button type="button" variant="ghost" onClick={editModal.close}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={editLoading} icon={Edit}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Create Application Modal */}
      <Modal
        isOpen={createAppModal.isOpen}
        onClose={() => {
          createAppModal.close()
          setCreateAppForm({ title: '', description: '', fundingPurpose: '', applicantId: '' })
        }}
        title="Add Application"
        size="lg"
      >
        <form onSubmit={handleCreateApplication} className="space-y-4">
          <p className="text-sm text-gray-400 mb-2">
            Create an application for this grant round. It will be auto-approved and visible on the public grants page for voting.
          </p>

          {/* Artist Picker */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Select Artist *</label>
            {usersLoading ? (
              <p className="text-sm text-gray-500">Loading users...</p>
            ) : (
              <select
                value={createAppForm.applicantId}
                onChange={(e) => setCreateAppForm({ ...createAppForm, applicantId: e.target.value })}
                required
                className="w-full bg-dark-700 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value="">-- Choose an artist --</option>
                {usersList.map((u) => (
                  <option key={u._id || u.id} value={u._id || u.id}>
                    {u.displayName || u.username || 'Unknown'} — {u.walletAddress ? `${u.walletAddress.slice(0, 6)}...${u.walletAddress.slice(-4)}` : 'No wallet'}
                  </option>
                ))}
              </select>
            )}
          </div>

          <Input
            label="Project Title *"
            placeholder="e.g. Art Workshop for Kids"
            value={createAppForm.title}
            onChange={(e) => setCreateAppForm({ ...createAppForm, title: e.target.value })}
            required
          />

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Description *</label>
            <textarea
              placeholder="Describe the project proposal..."
              value={createAppForm.description}
              onChange={(e) => setCreateAppForm({ ...createAppForm, description: e.target.value })}
              required
              rows={3}
              className="w-full bg-dark-700 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Funding Purpose *</label>
            <textarea
              placeholder="How will the funds be used?"
              value={createAppForm.fundingPurpose}
              onChange={(e) => setCreateAppForm({ ...createAppForm, fundingPurpose: e.target.value })}
              required
              rows={2}
              className="w-full bg-dark-700 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                createAppModal.close()
                setCreateAppForm({ title: '', description: '', fundingPurpose: '', applicantId: '' })
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={createAppLoading}
              icon={Plus}
            >
              Create Application
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default GrantDetail
