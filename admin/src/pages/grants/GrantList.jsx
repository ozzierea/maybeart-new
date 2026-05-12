import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  Eye,
  Plus,
  DollarSign,
  Users,
  CheckCircle,
  Clock,
  Pause,
  Award,
  Calendar,
  TrendingUp,
  MoreVertical,
  Edit,
  Trash2,
  Play,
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
import Input from '../../components/ui/Input'
import Modal from '../../components/ui/Modal'
import { DataTable, ConfirmModal } from '../../components/shared'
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

const initialFormState = {
  title: '',
  description: '',
  fundingAmount: '',
  applicationStartDate: '',
  applicationEndDate: '',
  votingStartDate: '',
  votingEndDate: '',
  status: 'upcoming',
}

const GrantList = () => {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('all')
  const [selectedGrant, setSelectedGrant] = useState(null)
  const [loading, setLoading] = useState(false)
  const [grants, setGrants] = useState([])
  const [fetchLoading, setFetchLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [createForm, setCreateForm] = useState(initialFormState)
  const [createLoading, setCreateLoading] = useState(false)

  const pauseModal = useModal()
  const deleteModal = useModal()
  const createModal = useModal()
  const [openDropdown, setOpenDropdown] = useState(null)
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 })
  const dropdownRef = useRef(null)

  // Close dropdown on outside click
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

  // Normalize backend grant data to match frontend expectations
  const normalizeGrant = (grant) => ({
    ...grant,
    id: grant._id || grant.id,
    budget: grant.fundingAmount || 0,
    distributed: (grant.fundingAmount || 0) - (grant.currentBalance || 0),
    applicants: grant.totalApplications || 0,
    approved: 0,
    pending: grant.totalApplications || 0,
    deadline: grant.applicationEndDate || grant.votingEndDate,
    type: 'funding',
  })

  // Fetch grants from API
  const fetchGrants = async (showToast = false) => {
    if (showToast) setRefreshing(true)
    else setFetchLoading(true)
    try {
      const data = await api.grants.getAllRounds()
      const raw = Array.isArray(data) ? data : data.rounds || data.grants || data.data || []
      setGrants(Array.isArray(raw) ? raw.map(normalizeGrant) : [])
      if (showToast) toast.success('Grants refreshed')
    } catch (error) {
      console.error('Failed to fetch grants:', error)
      setGrants([])
    } finally {
      setFetchLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchGrants()
  }, [])

  // Filter grants based on active tab
  const filteredByTab = useMemo(() => {
    if (activeTab === 'all') return grants
    if (activeTab === 'active') return grants.filter((g) => g.status === 'active')
    if (activeTab === 'upcoming') return grants.filter((g) => g.status === 'upcoming')
    if (activeTab === 'paused') return grants.filter((g) => g.status === 'paused')
    if (activeTab === 'completed') return grants.filter((g) => g.status === 'completed')
    return grants
  }, [activeTab, grants])

  // Compute stats from fetched data
  const stats = useMemo(() => {
    return {
      total: grants.length,
      active: grants.filter((g) => g.status === 'active').length,
      upcoming: grants.filter((g) => g.status === 'upcoming').length,
      paused: grants.filter((g) => g.status === 'paused').length,
      completed: grants.filter((g) => g.status === 'completed').length,
      totalBudget: grants.reduce((sum, g) => sum + (g.budget || 0), 0),
      totalDistributed: grants.reduce((sum, g) => sum + (g.distributed || 0), 0),
      totalApplicants: grants.reduce((sum, g) => sum + (g.applicants || 0), 0),
      totalApproved: grants.reduce((sum, g) => sum + (g.approved || 0), 0),
    }
  }, [grants])

  const tabs = [
    { id: 'all', label: 'All Grants', badge: stats.total },
    { id: 'active', label: 'Active', badge: stats.active },
    { id: 'upcoming', label: 'Upcoming', badge: stats.upcoming },
    { id: 'paused', label: 'Paused', badge: stats.paused },
    { id: 'completed', label: 'Completed', badge: stats.completed },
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
    ...grantTypes,
  ]

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    ...grantStatuses,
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

  const handlePause = async () => {
    setLoading(true)
    try {
      const newStatus = selectedGrant.status === 'paused' ? 'active' : 'paused'
      await api.grants.updateRound(selectedGrant.id, { status: newStatus })
      toast.success(
        selectedGrant.status === 'paused'
          ? `Grant "${selectedGrant.title}" has been resumed`
          : `Grant "${selectedGrant.title}" has been paused`
      )
      fetchGrants()
    } catch (error) {
      toast.error(error.message || 'Failed to update grant status')
    } finally {
      pauseModal.close()
      setSelectedGrant(null)
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    setLoading(true)
    try {
      await api.grants.deleteRound(selectedGrant.id)
      toast.success(`Grant "${selectedGrant.title}" has been deleted`)
      fetchGrants()
    } catch (error) {
      toast.error(error.message || 'Failed to delete grant')
    } finally {
      deleteModal.close()
      setSelectedGrant(null)
      setLoading(false)
    }
  }

  const handleCreateGrant = async (e) => {
    e.preventDefault()
    setCreateLoading(true)
    try {
      await api.grants.createRound({
        title: createForm.title,
        description: createForm.description,
        fundingAmount: parseFloat(createForm.fundingAmount),
        applicationStartDate: new Date(createForm.applicationStartDate).toISOString(),
        applicationEndDate: new Date(createForm.applicationEndDate).toISOString(),
        votingStartDate: new Date(createForm.votingStartDate).toISOString(),
        votingEndDate: new Date(createForm.votingEndDate).toISOString(),
        status: createForm.status,
      })
      toast.success('Grant round created successfully!')
      createModal.close()
      setCreateForm(initialFormState)
      fetchGrants()
    } catch (error) {
      toast.error(error.message || 'Failed to create grant round')
    } finally {
      setCreateLoading(false)
    }
  }

  const columns = [
    {
      key: 'title',
      label: 'Grant',
      sortable: true,
      render: (value, row) => (
        <div>
          <p className="font-medium text-white">{value}</p>
          <p className="text-xs text-gray-400 truncate max-w-[250px]">{row.description}</p>
        </div>
      ),
    },
    {
      key: 'type',
      label: 'Type',
      render: (value) => (
        <Badge variant={getGrantTypeColor(value)}>
          {getGrantTypeLabel(value)}
        </Badge>
      ),
    },
    {
      key: 'budget',
      label: 'Budget',
      sortable: true,
      render: (value, row) => (
        <div>
          <p className="font-medium text-white">{formatCurrency(value)}</p>
          <p className="text-xs text-gray-400">
            {formatCurrency(row.distributed)} distributed
          </p>
        </div>
      ),
    },
    {
      key: 'applicants',
      label: 'Applications',
      render: (value, row) => (
        <div className="text-center">
          <p className="font-medium text-white">{value}</p>
          <p className="text-xs text-gray-400">
            {row.approved} approved / {row.pending} pending
          </p>
        </div>
      ),
    },
    {
      key: 'deadline',
      label: 'Deadline',
      sortable: true,
      render: (value) => (
        <div>
          <p className="text-sm text-white">{formatDate(value)}</p>
          {new Date(value) > new Date() && (
            <p className="text-xs text-gray-500">
              {Math.ceil((new Date(value) - new Date()) / (1000 * 60 * 60 * 24))} days left
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (value) => (
        <Badge variant={getGrantStatusColor(value)} icon={getStatusIcon(value)}>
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
                navigate(`/grants/${row.id}`)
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
                setDropdownPos({ top: rect.bottom + 4, left: rect.right - 160 })
                toggleDropdown(row.id, e)
              }}
              className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
            {openDropdown === row.id && createPortal(
              <div
                ref={dropdownRef}
                className="fixed w-40 bg-dark-700 rounded-xl shadow-xl border border-white/10"
                style={{ top: dropdownPos.top, left: dropdownPos.left, zIndex: 9999 }}
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setOpenDropdown(null)
                    navigate(`/grants/${row.id}`)
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-white/5 rounded-t-xl flex items-center gap-2"
                >
                  <Edit className="w-4 h-4" />
                  Edit
                </button>
                {row.status !== 'completed' && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setOpenDropdown(null)
                      setSelectedGrant(row)
                      pauseModal.open()
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-white/5 flex items-center gap-2"
                  >
                    {row.status === 'paused' ? (
                      <>
                        <Play className="w-4 h-4" />
                        Resume
                      </>
                    ) : (
                      <>
                        <Pause className="w-4 h-4" />
                        Pause
                      </>
                    )}
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setOpenDropdown(null)
                    setSelectedGrant(row)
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
          <h1 className="text-2xl font-bold text-white">Grants</h1>
          <p className="text-gray-400 mt-1">Manage artist funding programs</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" icon={RefreshCw} size="sm" loading={refreshing} onClick={() => fetchGrants(true)}>
            Refresh
          </Button>
          <Button variant="primary" icon={Plus} onClick={createModal.open}>
            Create Grant
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Budget</p>
              <p className="text-2xl font-bold text-white mt-1">
                {formatCurrency(stats.totalBudget)}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Across {stats.total} grants
              </p>
            </div>
            <div className="p-3 rounded-xl bg-primary/10">
              <DollarSign className="w-6 h-6 text-primary" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Distributed</p>
              <p className="text-2xl font-bold text-success mt-1">
                {formatCurrency(stats.totalDistributed)}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {stats.totalBudget > 0 ? Math.round((stats.totalDistributed / stats.totalBudget) * 100) : 0}% of budget
              </p>
            </div>
            <div className="p-3 rounded-xl bg-success/10">
              <TrendingUp className="w-6 h-6 text-success" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Applicants</p>
              <p className="text-2xl font-bold text-white mt-1">{stats.totalApplicants}</p>
              <p className="text-sm text-gray-500 mt-1">
                {stats.totalApproved} approved
              </p>
            </div>
            <div className="p-3 rounded-xl bg-secondary/10">
              <Users className="w-6 h-6 text-secondary" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-400">Active Grants</p>
              <p className="text-2xl font-bold text-white mt-1">{stats.active}</p>
              <p className="text-sm text-warning mt-1">
                {stats.upcoming} upcoming
              </p>
            </div>
            <div className="p-3 rounded-xl bg-warning/10">
              <Award className="w-6 h-6 text-warning" />
            </div>
          </div>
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
            value={filters.status || 'all'}
            onChange={(e) => setFilters({ ...filters, status: e.target.value === 'all' ? '' : e.target.value })}
            className="px-4 py-2.5 bg-dark-700 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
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
          sortConfig={sortConfig}
          onSort={handleSort}
          onRowClick={(row) => navigate(`/grants/${row.id}`)}
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={setItemsPerPage}
          emptyIcon={Award}
          emptyTitle="No grants found"
          emptyDescription="Try adjusting your search or filters"
          loading={fetchLoading}
        />
      </Card>

      {/* Pause Modal */}
      <ConfirmModal
        isOpen={pauseModal.isOpen}
        onClose={pauseModal.close}
        onConfirm={handlePause}
        title={selectedGrant?.status === 'paused' ? 'Resume Grant' : 'Pause Grant'}
        message={
          selectedGrant?.status === 'paused'
            ? `Are you sure you want to resume "${selectedGrant?.title}"? Applications will be accepted again.`
            : `Are you sure you want to pause "${selectedGrant?.title}"? No new applications will be accepted.`
        }
        confirmText={selectedGrant?.status === 'paused' ? 'Resume' : 'Pause'}
        variant={selectedGrant?.status === 'paused' ? 'primary' : 'warning'}
        loading={loading}
      />

      {/* Delete Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={deleteModal.close}
        onConfirm={handleDelete}
        title="Delete Grant"
        message={`Are you sure you want to delete "${selectedGrant?.title}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
        loading={loading}
      />

      {/* Create Grant Modal */}
      <Modal
        isOpen={createModal.isOpen}
        onClose={() => {
          createModal.close()
          setCreateForm(initialFormState)
        }}
        title="Create Grant Round"
        size="lg"
      >
        <form onSubmit={handleCreateGrant} className="space-y-4">
          <Input
            label="Title *"
            placeholder="e.g. Art Grant Round #1"
            value={createForm.title}
            onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
            required
          />

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Description *</label>
            <textarea
              placeholder="Describe this grant round..."
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              required
              rows={3}
              className="w-full bg-dark-700 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          <Input
            label="Funding Amount (SOL) *"
            type="number"
            placeholder="e.g. 0.5"
            value={createForm.fundingAmount}
            onChange={(e) => setCreateForm({ ...createForm, fundingAmount: e.target.value })}
            required
            min="0"
            step="any"
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Application Start *"
              type="datetime-local"
              value={createForm.applicationStartDate}
              onChange={(e) => setCreateForm({ ...createForm, applicationStartDate: e.target.value })}
              required
            />
            <Input
              label="Application End *"
              type="datetime-local"
              value={createForm.applicationEndDate}
              onChange={(e) => setCreateForm({ ...createForm, applicationEndDate: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Voting Start *"
              type="datetime-local"
              value={createForm.votingStartDate}
              onChange={(e) => setCreateForm({ ...createForm, votingStartDate: e.target.value })}
              required
            />
            <Input
              label="Voting End *"
              type="datetime-local"
              value={createForm.votingEndDate}
              onChange={(e) => setCreateForm({ ...createForm, votingEndDate: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Initial Status</label>
            <select
              value={createForm.status}
              onChange={(e) => setCreateForm({ ...createForm, status: e.target.value })}
              className="w-full bg-dark-700 border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="upcoming">Upcoming</option>
              <option value="active">Active (Applications Open)</option>
              <option value="voting">Voting (Voting Open)</option>
            </select>
            <p className="mt-1 text-xs text-gray-500">
              Set to "Voting" to immediately enable community voting on this round.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                createModal.close()
                setCreateForm(initialFormState)
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={createLoading}
              icon={Plus}
            >
              Create Grant Round
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default GrantList
