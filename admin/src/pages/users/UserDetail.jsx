import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ExternalLink,
  Copy,
  Ban,
  Unlock,
  Trash2,
  AlertTriangle,
  Mail,
  MapPin,
  Globe,
  Calendar,
  Clock,
  Image,
  DollarSign,
} from 'lucide-react'
import { toast } from '../../components/ui/Toast'
import { api } from '../../services/api'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import { ConfirmModal } from '../../components/shared'
import { useModal } from '../../hooks/useModal'
import { formatDate, formatSOL } from '../../utils/formatters'
import { getStatusVariant, copyToClipboard, getImageUrl } from '../../utils/helpers'

const UserDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [fetchLoading, setFetchLoading] = useState(true)

  const deleteModal = useModal()
  const banModal = useModal()
  const [loading, setLoading] = useState(false)

  // Normalize backend user data to match frontend expectations
  const normalizeUser = (raw) => {
    if (!raw) return null
    return {
      ...raw,
      id: raw._id || raw.id,
      name: raw.displayName || raw.name || 'Unknown',
      username: raw.walletAddress ? `${raw.walletAddress.slice(0, 4)}...${raw.walletAddress.slice(-4)}` : raw.username || '',
      avatar: getImageUrl(raw.avatar),
      verified: raw.isVerified || raw.verified || false,
      status: raw.status || (raw.isBanned || !raw.isActive ? 'banned' : 'active'),
      role: raw.role === 'user' ? 'collector' : (raw.role || 'collector'),
      joinedAt: raw.createdAt || raw.joinedAt,
      lastActive: raw.lastLoginAt || raw.lastActive || raw.updatedAt,
      bio: raw.bio || '',
      email: raw.email || '',
      location: raw.location || '',
      website: raw.website || '',
      socialLinks: {
        twitter: raw.socialLinks?.twitter || '',
        instagram: raw.socialLinks?.instagram || '',
        discord: raw.socialLinks?.discord || '',
      },
      stats: {
        nftsCreated: raw.stats?.nftsCreated || 0,
        nftsSold: raw.stats?.nftsSold || 0,
        totalSales: raw.stats?.totalEarnings || raw.stats?.totalSales || 0,
      },
    }
  }

  // Fetch user data from API
  useEffect(() => {
    const fetchUser = async () => {
      setFetchLoading(true)
      try {
        const response = await api.users.getById(id)
        const raw = response.data || response
        setUser(normalizeUser(raw))
      } catch (error) {
        console.error('Failed to fetch user:', error)
        setUser(null)
      } finally {
        setFetchLoading(false)
      }
    }
    fetchUser()
  }, [id])

  if (fetchLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="h-10 w-20 bg-dark-700 rounded-xl animate-pulse"></div>
          <div className="h-8 w-48 bg-dark-700 rounded-lg animate-pulse"></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-dark-800 rounded-2xl border border-white/10 p-6 animate-pulse">
            <div className="flex flex-col items-center gap-4">
              <div className="w-24 h-24 bg-dark-700 rounded-full"></div>
              <div className="h-5 bg-dark-700 rounded w-32"></div>
              <div className="h-4 bg-dark-700 rounded w-24"></div>
            </div>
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

  if (!user) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-white">User not found</h2>
        <p className="text-gray-400 mt-2">The user you're looking for doesn't exist.</p>
        <Button variant="primary" className="mt-4" onClick={() => navigate('/users')}>
          Back to Users
        </Button>
      </div>
    )
  }

  const handleCopyAddress = async () => {
    const success = await copyToClipboard(user.walletAddress)
    if (success) toast.success('Wallet address copied!')
  }

  const handleBan = async () => {
    setLoading(true)
    try {
      const response = await api.users.toggleBan(id, 'Banned by admin')
      if (response.success) {
        toast.success('User banned. They have been logged out and cannot login again.')
        banModal.close()
        // Refresh user data
        const updated = await api.users.getById(id)
        setUser(normalizeUser(updated.data || updated))
      }
    } catch (error) {
      toast.error(error.message || 'Failed to ban user')
    } finally {
      setLoading(false)
    }
  }

  const handleUnban = async () => {
    setLoading(true)
    try {
      const response = await api.users.toggleBan(id)
      if (response.success) {
        toast.success('User unbanned')
        const updated = await api.users.getById(id)
        setUser(normalizeUser(updated.data || updated))
      }
    } catch (error) {
      toast.error(error.message || 'Failed to unban user')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    setLoading(true)
    try {
      const response = await api.users.delete(id)
      if (response.success) {
        toast.success('User and all their data deleted permanently')
        deleteModal.close()
        navigate('/users')
      }
    } catch (error) {
      toast.error(error.message || 'Failed to delete user')
    } finally {
      setLoading(false)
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/users')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-dark-700 hover:bg-dark-600 text-white rounded-xl transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white">{user.name}</h1>
            <p className="text-gray-400 mt-1">User Profile</p>
          </div>
        </div>

        {/* Action Buttons - Only Ban + Delete */}
        <div className="flex items-center gap-2">
          {user.status !== 'banned' ? (
            <Button
              variant="danger"
              icon={Ban}
              onClick={() => banModal.open()}
            >
              Ban User
            </Button>
          ) : (
            <Button
              variant="outline"
              icon={Unlock}
              onClick={handleUnban}
              loading={loading}
            >
              Unban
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

      {/* Status Alert for Banned */}
      {user.status === 'banned' && (
        <div className="p-4 rounded-xl border bg-error/10 border-error/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 mt-0.5 text-error" />
            <div>
              <p className="font-medium text-error">This user is banned</p>
              <p className="text-sm text-gray-400 mt-1">
                {user.banReason || 'No reason provided'}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Profile Card (No banner background) */}
        <Card className="lg:col-span-1">
          {/* Avatar & Basic Info */}
          <div className="flex flex-col items-center text-center">
            {getImageUrl(user.avatar) ? (
              <img
                src={getImageUrl(user.avatar)}
                alt={user.name}
                className="w-24 h-24 rounded-full border-4 border-dark-700 object-cover"
              />
            ) : (
              <div className="w-24 h-24 rounded-full border-4 border-dark-700 bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                <span className="text-white font-bold text-3xl">{user.name?.charAt(0) || '?'}</span>
              </div>
            )}

            <h3 className="text-lg font-semibold text-white mt-4">{user.name}</h3>
            <p className="text-sm text-gray-400 mb-3">{user.username}</p>

            <Badge variant={getRoleVariant(user.role)}>
              {user.role === 'both' ? 'Artist & Collector' : (user.role || 'unknown').charAt(0).toUpperCase() + (user.role || 'unknown').slice(1)}
            </Badge>

            {user.bio && (
              <p className="text-sm text-gray-300 mt-4">{user.bio}</p>
            )}
          </div>

          {/* Contact Info */}
          <div className="space-y-2 pt-4 mt-4 border-t border-white/10">
            {user.email && (
              <div className="flex items-center gap-2 text-sm">
                <Mail className="w-4 h-4 text-gray-500" />
                <span className="text-gray-300">{user.email}</span>
              </div>
            )}
            {user.location && (
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="w-4 h-4 text-gray-500" />
                <span className="text-gray-300">{user.location}</span>
              </div>
            )}
            {user.website && (
              <div className="flex items-center gap-2 text-sm">
                <Globe className="w-4 h-4 text-gray-500" />
                <a
                  href={user.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  {user.website.replace('https://', '')}
                </a>
              </div>
            )}
            {user.socialLinks?.twitter && (
              <div className="flex items-center gap-2 text-sm">
                <Globe className="w-4 h-4 text-gray-500" />
                <a
                  href={`https://twitter.com/${user.socialLinks.twitter.replace('@', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  @{user.socialLinks.twitter.replace('@', '')}
                </a>
                <span className="text-gray-600 text-xs">Twitter</span>
              </div>
            )}
            {user.socialLinks?.instagram && (
              <div className="flex items-center gap-2 text-sm">
                <Globe className="w-4 h-4 text-gray-500" />
                <a
                  href={`https://instagram.com/${user.socialLinks.instagram.replace('@', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  @{user.socialLinks.instagram.replace('@', '')}
                </a>
                <span className="text-gray-600 text-xs">Instagram</span>
              </div>
            )}
            {user.socialLinks?.discord && (
              <div className="flex items-center gap-2 text-sm">
                <Globe className="w-4 h-4 text-gray-500" />
                <span className="text-gray-300">{user.socialLinks.discord}</span>
                <span className="text-gray-600 text-xs">Discord</span>
              </div>
            )}
          </div>
        </Card>

        {/* Right Column - Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <Card className="text-center">
              <p className="text-2xl font-bold text-white">{user.stats.nftsCreated}</p>
              <p className="text-sm text-gray-400">NFTs Created</p>
            </Card>
            <Card className="text-center">
              <p className="text-2xl font-bold text-white">{user.stats.nftsSold}</p>
              <p className="text-sm text-gray-400">NFTs Sold</p>
            </Card>
            <Card className="text-center">
              <p className="text-2xl font-bold text-success">{formatSOL(user.stats.totalSales)}</p>
              <p className="text-sm text-gray-400">Total Sales</p>
            </Card>
          </div>

          {/* Account Info (removed 2FA) */}
          <Card title="Account Information">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Joined</p>
                <p className="text-white font-medium mt-1 flex items-center gap-1">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  {formatDate(user.joinedAt)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Last Active</p>
                <p className="text-white font-medium mt-1 flex items-center gap-1">
                  <Clock className="w-4 h-4 text-gray-500" />
                  {formatDate(user.lastActive)}
                </p>
              </div>
            </div>
          </Card>

          {/* Wallet Info */}
          <Card title="Wallet Information">
            <div>
              <p className="text-sm text-gray-500 mb-2">Wallet Address</p>
              <div className="flex items-center gap-2">
                <code className="text-sm text-white bg-dark-700 px-3 py-2 rounded-lg flex-1 truncate">
                  {user.walletAddress}
                </code>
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
                  onClick={() => window.open(`https://solscan.io/account/${user.walletAddress}`, '_blank')}
                />
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Delete Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={deleteModal.close}
        onConfirm={handleDelete}
        title="Delete User Permanently"
        message={`Are you sure you want to delete "${user.name}"? All their data (NFTs, orders, transactions) will be permanently removed. If they reconnect their wallet, a fresh account will be created.`}
        confirmText="Delete Permanently"
        variant="danger"
        loading={loading}
      />

      {/* Ban Modal */}
      <ConfirmModal
        isOpen={banModal.isOpen}
        onClose={banModal.close}
        onConfirm={handleBan}
        title="Ban User"
        message={`Are you sure you want to ban "${user.name}"? They will be immediately logged out and will not be able to login again with their wallet.`}
        confirmText="Ban User"
        variant="danger"
        loading={loading}
      />
    </div>
  )
}

export default UserDetail
