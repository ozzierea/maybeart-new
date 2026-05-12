import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Eye,
  Ban,
  Unlock,
  Trash2,
  Users as UsersIcon,
  RefreshCw,
} from 'lucide-react'
import { toast } from '../../components/ui/Toast'
import { api } from '../../services/api'
import { useTable } from '../../hooks/useTable'
import { useModal } from '../../hooks/useModal'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Tooltip from '../../components/ui/Tooltip'
import { DataTable, BulkActions, ConfirmModal } from '../../components/shared'
import { formatDate, formatSOL } from '../../utils/formatters'
import { getStatusVariant, getImageUrl } from '../../utils/helpers'

const UserList = () => {
  const navigate = useNavigate()
  const deleteModal = useModal()
  const banModal = useModal()
  const [actionLoading, setActionLoading] = useState(false)
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  // Normalize backend user data to match frontend expectations
  const normalizeUser = (user) => ({
    ...user,
    id: user._id || user.id,
    name: user.displayName || 'Unknown',
    username: user.walletAddress ? `${user.walletAddress.slice(0, 4)}...${user.walletAddress.slice(-4)}` : '',
    avatar: getImageUrl(user.avatar),
    verified: user.isVerified || false,
    status: !user.isActive ? 'banned' : 'active',
    role: user.role === 'user' ? 'collector' : user.role,
    stats: {
      nftsCreated: user.stats?.nftsCreated || 0,
      totalSales: user.stats?.totalEarnings || 0,
    },
    joinedAt: user.createdAt,
  })

  // Fetch users from API
  const fetchUsers = async (showToast = false) => {
    if (showToast) setRefreshing(true)
    else setLoading(true)
    try {
      const response = await api.users.getAll()
      const raw = response.data || response || []
      setUsers(Array.isArray(raw) ? raw.map(normalizeUser) : [])
      if (showToast) toast.success('Users refreshed')
    } catch (error) {
      console.error('Failed to fetch users:', error)
      setUsers([])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const {
    paginatedData,
    totalItems,
    totalPages,
    currentPage,
    setCurrentPage,
    itemsPerPage,
    setItemsPerPage,
    sortConfig,
    handleSort,
    selectedRows,
    handleSelectAll,
    handleSelectRow,
    clearSelection,
    isAllSelected,
    isSomeSelected,
  } = useTable(users)

  const handleBan = async () => {
    setActionLoading(true)
    try {
      const response = await api.users.toggleBan(banModal.data?.id, 'Banned by admin')
      if (response.success) {
        toast.success('User banned successfully. They have been logged out and cannot login again.')
        banModal.close()
        fetchUsers()
      }
    } catch (error) {
      toast.error(error.message || 'Failed to ban user')
    } finally {
      setActionLoading(false)
    }
  }

  const handleUnban = async (id) => {
    setActionLoading(true)
    try {
      const response = await api.users.toggleBan(id)
      if (response.success) {
        toast.success('User unbanned')
        fetchUsers()
      }
    } catch (error) {
      toast.error(error.message || 'Failed to unban user')
    } finally {
      setActionLoading(false)
    }
  }

  const handleDelete = async () => {
    setActionLoading(true)
    try {
      const response = await api.users.delete(deleteModal.data?.id)
      if (response.success) {
        toast.success('User and all their data deleted permanently. If they reconnect their wallet, a fresh account will be created.')
        deleteModal.close()
        fetchUsers()
      }
    } catch (error) {
      toast.error(error.message || 'Failed to delete user')
    } finally {
      setActionLoading(false)
    }
  }

  const handleBulkDelete = async () => {
    setActionLoading(true)
    try {
      for (const id of selectedRows) {
        await api.users.delete(id)
      }
      toast.success(`${selectedRows.length} users deleted permanently`)
      clearSelection()
      fetchUsers()
    } catch (error) {
      toast.error(error.message || 'Failed to delete users')
    } finally {
      setActionLoading(false)
    }
  }

  const getRoleVariant = (role) => {
    switch (role) {
      case 'artist':
        return 'primary'
      case 'collector':
        return 'secondary'
      case 'both':
        return 'gold'
      default:
        return 'default'
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'User',
      sortable: true,
      render: (value, row) => (
        <div className="flex items-center gap-3">
          {getImageUrl(row.avatar) ? (
            <img
              src={getImageUrl(row.avatar)}
              alt={row.name}
              className="w-10 h-10 rounded-full object-cover bg-dark-700"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <span className="text-white font-semibold text-sm">{row.name?.charAt(0) || '?'}</span>
            </div>
          )}
          <div>
            <p className="font-medium text-white">{row.name}</p>
            <p className="text-xs text-gray-400">{row.username}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'walletAddress',
      label: 'Wallet',
      render: (value) => (
        <span className="text-sm text-gray-300 font-mono">
          {value ? `${value.slice(0, 6)}...${value.slice(-4)}` : '-'}
        </span>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (value) => (
        <Badge variant={getRoleVariant(value)}>
          {value === 'both' ? 'Artist & Collector' : (value || 'unknown').charAt(0).toUpperCase() + (value || 'unknown').slice(1)}
        </Badge>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (value) => (
        <Badge variant={getStatusVariant(value)} dot>
          {(value || 'unknown').charAt(0).toUpperCase() + (value || 'unknown').slice(1)}
        </Badge>
      ),
    },
    {
      key: 'stats',
      label: 'NFTs / Sales',
      render: (value) => (
        <div className="text-sm">
          <span className="text-white">{value.nftsCreated}</span>
          <span className="text-gray-500 mx-1">/</span>
          <span className="text-success">{formatSOL(value.totalSales)}</span>
        </div>
      ),
    },
    {
      key: 'joinedAt',
      label: 'Joined',
      sortable: true,
      render: (value) => (
        <span className="text-sm text-gray-400">{formatDate(value)}</span>
      ),
    },
    {
      key: 'actions',
      label: '',
      render: (_, row) => (
        <div className="flex items-center gap-1">
          <Tooltip content="View Profile">
            <button
              onClick={(e) => {
                e.stopPropagation()
                navigate(`/users/${row.id}`)
              }}
              className="p-2 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg"
            >
              <Eye className="w-4 h-4" />
            </button>
          </Tooltip>

          {row.status !== 'banned' ? (
            <Tooltip content="Ban User">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  banModal.open(row)
                }}
                className="p-2 text-gray-400 hover:text-error hover:bg-error/10 rounded-lg"
              >
                <Ban className="w-4 h-4" />
              </button>
            </Tooltip>
          ) : (
            <Tooltip content="Unban User">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  handleUnban(row.id)
                }}
                className="p-2 text-gray-400 hover:text-success hover:bg-success/10 rounded-lg"
              >
                <Unlock className="w-4 h-4" />
              </button>
            </Tooltip>
          )}

          <Tooltip content="Delete">
            <button
              onClick={(e) => {
                e.stopPropagation()
                deleteModal.open(row)
              }}
              className="p-2 text-gray-400 hover:text-error hover:bg-error/10 rounded-lg"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </Tooltip>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header with Refresh */}
      <div className="flex items-center justify-end">
        <Button variant="outline" icon={RefreshCw} size="sm" loading={refreshing} onClick={() => fetchUsers(true)}>
          Refresh
        </Button>
      </div>

      {/* Bulk Actions */}
      {selectedRows.length > 0 && (
        <BulkActions
          selectedCount={selectedRows.length}
          onClear={clearSelection}
          actions={[
            {
              label: 'Delete Selected',
              icon: Trash2,
              variant: 'danger',
              onClick: handleBulkDelete,
            },
          ]}
        />
      )}

      {/* Table */}
      <Card padding="none">
        <DataTable
          columns={columns}
          data={paginatedData}
          loading={loading}
          sortConfig={sortConfig}
          onSort={handleSort}
          selectable
          selectedRows={selectedRows}
          onSelectAll={handleSelectAll}
          onSelectRow={handleSelectRow}
          isAllSelected={isAllSelected}
          isSomeSelected={isSomeSelected}
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={setItemsPerPage}
          emptyIcon={UsersIcon}
          emptyTitle="No users found"
          emptyDescription="No users match your search"
        />
      </Card>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={deleteModal.close}
        onConfirm={handleDelete}
        title="Delete User Permanently"
        message={`Are you sure you want to delete "${deleteModal.data?.name}"? All their data (NFTs, orders, transactions) will be permanently removed. If they reconnect their wallet, a fresh account will be created.`}
        confirmText="Delete Permanently"
        variant="danger"
        loading={actionLoading}
      />

      {/* Ban Confirmation Modal */}
      <ConfirmModal
        isOpen={banModal.isOpen}
        onClose={banModal.close}
        onConfirm={handleBan}
        title="Ban User"
        message={`Are you sure you want to ban "${banModal.data?.name}"? They will be immediately logged out and will not be able to login again with their wallet.`}
        confirmText="Ban User"
        variant="danger"
        loading={actionLoading}
      />
    </div>
  )
}

export default UserList
