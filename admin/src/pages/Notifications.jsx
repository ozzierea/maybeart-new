import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Bell,
  CheckCircle,
  ShoppingCart,
  Flag,
  UserPlus,
  DollarSign,
  AlertTriangle,
  Image,
  Gavel,
  Gift,
  Check,
  CheckCheck,
  Trash2,
  Filter,
  Clock,
} from 'lucide-react'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import { formatRelativeTime } from '../utils/formatters'

const Notifications = () => {
  const [notifications, setNotifications] = useState([])
  const [filter, setFilter] = useState('all') // all, unread
  const [showAll, setShowAll] = useState(false)

  const getNotificationIcon = (type) => {
    const icons = {
      order: ShoppingCart,
      user: UserPlus,
      report: Flag,
      dispute: AlertTriangle,
      transaction: DollarSign,
      auction: Gavel,
      grant: Gift,
      nft: Image,
    }
    return icons[type] || Bell
  }

  const getNotificationColor = (type) => {
    const colors = {
      order: 'bg-primary/20 text-primary',
      user: 'bg-success/20 text-success',
      report: 'bg-error/20 text-error',
      dispute: 'bg-warning/20 text-warning',
      transaction: 'bg-info/20 text-info',
      auction: 'bg-purple-500/20 text-purple-400',
      grant: 'bg-pink-500/20 text-pink-400',
      nft: 'bg-cyan-500/20 text-cyan-400',
    }
    return colors[type] || 'bg-gray-500/20 text-gray-400'
  }

  const filteredNotifications = useMemo(() => {
    let result = notifications
    if (filter === 'unread') {
      result = notifications.filter((n) => !n.read)
    }
    if (!showAll) {
      result = result.slice(0, 5)
    }
    return result
  }, [notifications, filter, showAll])

  const unreadCount = notifications.filter((n) => !n.read).length

  const markAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    )
  }

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  const deleteNotification = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id))
  }

  const clearAll = () => {
    setNotifications([])
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Notifications</h1>
          <p className="text-gray-400 mt-1">
            {unreadCount > 0 ? `You have ${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}` : 'All caught up!'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" icon={CheckCheck} onClick={markAllAsRead}>
              Mark All Read
            </Button>
          )}
          {notifications.length > 0 && (
            <Button variant="ghost" size="sm" icon={Trash2} onClick={clearAll}>
              Clear All
            </Button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="!p-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
              <Bell className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{notifications.length}</p>
              <p className="text-sm text-gray-400">Total Notifications</p>
            </div>
          </div>
        </Card>
        <Card className="!p-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-warning/20 flex items-center justify-center">
              <Clock className="w-6 h-6 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{unreadCount}</p>
              <p className="text-sm text-gray-400">Unread</p>
            </div>
          </div>
        </Card>
        <Card className="!p-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-success/20 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{notifications.length - unreadCount}</p>
              <p className="text-sm text-gray-400">Read</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-3">
        <Filter className="w-5 h-5 text-gray-400" />
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'all'
                ? 'bg-primary text-white'
                : 'bg-dark-700 text-gray-400 hover:text-white'
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'unread'
                ? 'bg-primary text-white'
                : 'bg-dark-700 text-gray-400 hover:text-white'
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <Card>
        {filteredNotifications.length > 0 ? (
          <div className="divide-y divide-white/5">
            {filteredNotifications.map((notification) => {
              const Icon = getNotificationIcon(notification.type)
              return (
                <div
                  key={notification.id}
                  className={`flex items-start gap-4 p-4 hover:bg-white/5 transition-colors ${
                    !notification.read ? 'bg-primary/5' : ''
                  }`}
                >
                  {/* Icon */}
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${getNotificationColor(notification.type)}`}>
                    <Icon className="w-5 h-5" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={`font-medium ${!notification.read ? 'text-white' : 'text-gray-300'}`}>
                          {notification.title}
                          {!notification.read && (
                            <span className="ml-2 inline-block w-2 h-2 bg-primary rounded-full" />
                          )}
                        </p>
                        <p className="text-sm text-gray-400 mt-1">{notification.message}</p>
                      </div>
                      <span className="text-xs text-gray-500 whitespace-nowrap">
                        {formatRelativeTime(notification.createdAt)}
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-3 mt-3">
                      <Link
                        to={notification.link}
                        className="text-sm text-primary hover:text-primary/80 transition-colors"
                      >
                        View Details
                      </Link>
                      {!notification.read && (
                        <button
                          onClick={() => markAsRead(notification.id)}
                          className="text-sm text-gray-400 hover:text-white transition-colors flex items-center gap-1"
                        >
                          <Check className="w-4 h-4" />
                          Mark as Read
                        </button>
                      )}
                      <button
                        onClick={() => deleteNotification(notification.id)}
                        className="text-sm text-gray-400 hover:text-error transition-colors flex items-center gap-1"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <Bell className="w-12 h-12 text-gray-500 mx-auto mb-4" />
            <p className="text-gray-400">
              {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            </p>
          </div>
        )}

        {/* View All */}
        {!showAll && (filter === 'all' ? notifications.length : unreadCount) > 5 && (
          <div className="p-4 border-t border-white/5">
            <button
              onClick={() => setShowAll(true)}
              className="w-full py-3 text-center text-primary hover:text-primary/80 font-medium transition-colors"
            >
              View All Notifications ({filter === 'all' ? notifications.length : unreadCount})
            </button>
          </div>
        )}

        {showAll && (
          <div className="p-4 border-t border-white/5">
            <button
              onClick={() => setShowAll(false)}
              className="w-full py-3 text-center text-gray-400 hover:text-white font-medium transition-colors"
            >
              Show Less
            </button>
          </div>
        )}
      </Card>
    </div>
  )
}

export default Notifications
