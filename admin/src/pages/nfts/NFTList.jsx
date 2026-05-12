import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Eye,
  EyeOff,
  Trash2,
  CheckCircle,
  Image as ImageIcon,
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
import { DataTable, BulkActions, ConfirmModal } from '../../components/shared'
import { formatDate, formatCurrency, formatSOL } from '../../utils/formatters'
import { getStatusVariant, getImageUrl } from '../../utils/helpers'

const NFTList = () => {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('all')
  const deleteModal = useModal()
  const hideModal = useModal()
  const [actionLoading, setActionLoading] = useState(false)
  const [nfts, setNfts] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [hideReason, setHideReason] = useState('')

  // Normalize backend NFT data to match frontend expectations
  const normalizeNFT = (nft) => ({
    ...nft,
    id: nft._id || nft.id,
    image: getImageUrl(nft.image),
    status: nft.isSold ? 'sold' : !nft.isActive ? 'hidden' : nft.isListed ? 'active' : 'draft',
    creator: nft.creator ? {
      name: nft.creator.displayName || 'Unknown',
      username: nft.creator.displayName || 'Unknown',
      avatar: getImageUrl(nft.creator.avatar),
      verified: false,
    } : { name: 'Unknown', username: 'Unknown', avatar: '', verified: false },
    currency: 'SOL',
  })

  // Fetch NFTs from API
  const fetchNFTs = async (showToast = false) => {
    if (showToast) setRefreshing(true)
    else setLoading(true)
    try {
      const response = await api.nfts.getAll()
      const raw = response.data || response.nfts || response || []
      setNfts(Array.isArray(raw) ? raw.map(normalizeNFT) : [])
      if (showToast) toast.success('NFTs refreshed')
    } catch (error) {
      console.error('Failed to fetch NFTs:', error)
      setNfts([])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchNFTs()
  }, [])

  // Filter NFTs based on active tab
  const filteredByTab = useMemo(() => {
    const data = Array.isArray(nfts) ? nfts : []
    if (activeTab === 'all') return data
    if (activeTab === 'digital') return data.filter((n) => n.type === 'digital')
    if (activeTab === 'physical') return data.filter((n) => n.type === 'physical')
    if (activeTab === 'minted') return data.filter((n) => n.isMinted)
    if (activeTab === 'database') return data.filter((n) => !n.isMinted)
    return data
  }, [activeTab, nfts])

  // Compute stats from fetched data
  const stats = useMemo(() => {
    const data = Array.isArray(nfts) ? nfts : []
    return {
      total: data.length,
      digital: data.filter((n) => n.type === 'digital').length,
      physical: data.filter((n) => n.type === 'physical').length,
      minted: data.filter((n) => n.isMinted).length,
      database: data.filter((n) => !n.isMinted).length,
    }
  }, [nfts])

  // Tabs
  const tabs = [
    { id: 'all', label: 'All NFTs', badge: stats.total },
    { id: 'digital', label: 'Digital', badge: stats.digital },
    { id: 'physical', label: 'Physical', badge: stats.physical },
    { id: 'minted', label: 'Minted', badge: stats.minted },
    { id: 'database', label: 'Database Only', badge: stats.database },
  ]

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
  } = useTable(filteredByTab)

  const handleHideWithNote = async () => {
    if (!hideReason.trim()) {
      toast.error('Please enter a reason for hiding this NFT')
      return
    }
    setActionLoading(true)
    try {
      const response = await api.nfts.toggleActive(hideModal.data?.id, hideReason.trim())
      if (response.success) {
        toast.success('NFT hidden. Creator will be notified with 24hr warning.')
        hideModal.close()
        setHideReason('')
        fetchNFTs()
      }
    } catch (error) {
      toast.error(error.message || 'Failed to hide NFT')
    } finally {
      setActionLoading(false)
    }
  }

  const handleUnhide = async (id) => {
    try {
      const response = await api.nfts.toggleActive(id)
      if (response.success) {
        toast.success('NFT restored and visible again')
        fetchNFTs()
      }
    } catch (error) {
      toast.error(error.message || 'Failed to unhide NFT')
    }
  }

  const handleDelete = async () => {
    setActionLoading(true)
    try {
      const response = await api.nfts.delete(deleteModal.data?.id)
      if (response.success) {
        toast.success('NFT deleted permanently')
        deleteModal.close()
        fetchNFTs()
      }
    } catch (error) {
      toast.error(error.message || 'Failed to delete NFT')
    } finally {
      setActionLoading(false)
    }
  }

  const handleBulkDelete = async () => {
    setActionLoading(true)
    try {
      for (const id of selectedRows) {
        await api.nfts.delete(id)
      }
      toast.success(`${selectedRows.length} NFTs deleted permanently`)
      clearSelection()
      fetchNFTs()
    } catch (error) {
      toast.error(error.message || 'Failed to delete NFTs')
    } finally {
      setActionLoading(false)
    }
  }

  const columns = [
    {
      key: 'title',
      label: 'NFT',
      sortable: true,
      render: (value, row) => (
        <div className="flex items-center gap-3">
          <img
            src={row.image}
            alt={row.title}
            className="w-12 h-12 rounded-lg object-cover object-top bg-dark-700"
          />
          <div>
            <p className="font-medium text-white">{row.title}</p>
            <p className="text-xs text-gray-400">{row.category}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'type',
      label: 'Type',
      render: (value) => (
        <Badge variant={value === 'digital' ? 'primary' : 'secondary'}>
          {value === 'digital' ? 'Digital' : 'Physical'}
        </Badge>
      ),
    },
    {
      key: 'creator',
      label: 'Creator',
      render: (value) => (
        <div className="flex items-center gap-2">
          {getImageUrl(value.avatar) ? (
            <img
              src={getImageUrl(value.avatar)}
              alt={value.name}
              className="w-6 h-6 rounded-full object-cover"
            />
          ) : (
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <span className="text-white font-semibold text-xs">{value.name?.charAt(0) || '?'}</span>
            </div>
          )}
          <span className="text-sm text-gray-300">{value.username}</span>
          {value.verified && (
            <CheckCircle className="w-4 h-4 text-primary" />
          )}
        </div>
      ),
    },
    {
      key: 'price',
      label: 'Price',
      sortable: true,
      render: (value, row) => (
        <span className="font-medium text-white">
          {row.currency === 'SOL' ? formatSOL(value) : formatCurrency(value)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (value) => (
        <Badge variant={getStatusVariant(value)} dot>
          {value.charAt(0).toUpperCase() + value.slice(1)}
        </Badge>
      ),
    },
    {
      key: 'isMinted',
      label: 'Chain',
      render: (value) => (
        <Badge variant={value ? 'success' : 'default'} size="sm">
          {value ? 'Minted' : 'DB Only'}
        </Badge>
      ),
    },
    {
      key: 'createdAt',
      label: 'Created',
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
          <Tooltip content="View Details">
            <button
              onClick={(e) => {
                e.stopPropagation()
                navigate(`/nfts/${row.id}`)
              }}
              className="p-2 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg"
            >
              <Eye className="w-4 h-4" />
            </button>
          </Tooltip>
          {row.status === 'active' && (
            <Tooltip content="Hide">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  hideModal.open(row)
                }}
                className="p-2 text-gray-400 hover:text-warning hover:bg-warning/10 rounded-lg"
              >
                <EyeOff className="w-4 h-4" />
              </button>
            </Tooltip>
          )}
          {row.status === 'hidden' && (
            <Tooltip content="Unhide">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  handleUnhide(row.id)
                }}
                className="p-2 text-gray-400 hover:text-success hover:bg-success/10 rounded-lg"
              >
                <Eye className="w-4 h-4" />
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
      <div className="flex items-center justify-between">
        <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
        <Button variant="outline" icon={RefreshCw} size="sm" loading={refreshing} onClick={() => fetchNFTs(true)}>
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
          emptyIcon={ImageIcon}
          emptyTitle="No NFTs found"
          emptyDescription="No NFTs match your current filters"
        />
      </Card>

      {/* Hide NFT Modal with Reason */}
      {hideModal.isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-dark-800 border border-white/10 rounded-2xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-white mb-2">Hide NFT</h3>
            <p className="text-sm text-gray-400 mb-4">
              Hiding "{hideModal.data?.title}" will make it invisible to users. The creator will be warned and given 24 hours to fix the issue before permanent deletion.
            </p>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Reason / Admin Note *
            </label>
            <textarea
              value={hideReason}
              onChange={(e) => setHideReason(e.target.value)}
              placeholder="Enter the reason for hiding this NFT..."
              rows={3}
              className="w-full bg-dark-700 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
            />
            <div className="flex items-center justify-end gap-3 mt-4">
              <Button
                variant="outline"
                onClick={() => {
                  hideModal.close()
                  setHideReason('')
                }}
              >
                Cancel
              </Button>
              <Button
                variant="warning"
                onClick={handleHideWithNote}
                loading={actionLoading}
              >
                Hide NFT
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={deleteModal.close}
        onConfirm={handleDelete}
        title="Delete NFT Permanently"
        message={`Are you sure you want to delete "${deleteModal.data?.title}"? This will permanently remove it from the database and user side. This action cannot be undone.`}
        confirmText="Delete Permanently"
        variant="danger"
        loading={actionLoading}
      />
    </div>
  )
}

export default NFTList
