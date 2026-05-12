import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Image,
  Users,
  Package,
  Award,
  Gavel,
  ArrowLeftRight,
  Settings,
  LogOut,
  X,
  AlertTriangle,
  Wallet,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { cn } from '../../utils/helpers'

const Sidebar = ({ isOpen, onClose, isCollapsed, onToggleCollapse }) => {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const menuItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      path: '/dashboard',
    },
    {
      id: 'nfts',
      label: 'NFT Management',
      icon: Image,
      path: '/nfts',
    },
    {
      id: 'users',
      label: 'User Management',
      icon: Users,
      path: '/users',
    },
    {
      id: 'orders',
      label: 'Order Management',
      icon: Package,
      path: '/orders',
    },
    {
      id: 'grants',
      label: 'Grant Management',
      icon: Award,
      path: '/grants',
    },
    {
      id: 'auctions',
      label: 'Auction Management',
      icon: Gavel,
      path: '/auctions',
    },
    {
      id: 'transactions',
      label: 'Transactions',
      icon: ArrowLeftRight,
      path: '/transactions',
    },
    {
      id: 'wallets',
      label: 'Wallet',
      icon: Wallet,
      path: '/wallets',
    },
  ]

  const bottomMenuItems = [
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      path: '/settings',
    },
  ]

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const getBadgeStyle = (type) => {
    switch (type) {
      case 'warning':
        return 'bg-warning text-dark-900'
      case 'error':
        return 'bg-error text-white'
      default:
        return 'bg-dark-600 text-gray-300'
    }
  }

  const NavItem = ({ item }) => (
    <NavLink
      to={item.path}
      onClick={onClose}
      title={isCollapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group relative',
          isActive
            ? 'bg-primary/20 text-primary'
            : 'text-gray-400 hover:bg-white/5 hover:text-white',
          isCollapsed && 'justify-center px-2'
        )
      }
    >
      <item.icon className={cn('w-5 h-5 flex-shrink-0', isCollapsed && 'w-6 h-6')} />
      {!isCollapsed && (
        <>
          <span className="flex-1 truncate">{item.label}</span>
          {item.badge !== undefined && (
            <span
              className={cn(
                'px-2 py-0.5 text-xs font-semibold rounded-full',
                getBadgeStyle(item.badgeType)
              )}
            >
              {item.badge > 999 ? '999+' : item.badge}
            </span>
          )}
        </>
      )}
      {/* Tooltip for collapsed state */}
      {isCollapsed && (
        <div className="absolute left-full ml-2 px-3 py-2 bg-dark-700 text-white text-sm rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 whitespace-nowrap z-50 shadow-lg border border-white/10">
          {item.label}
          {item.badge !== undefined && (
            <span className={cn('ml-2 px-2 py-0.5 text-xs font-semibold rounded-full', getBadgeStyle(item.badgeType))}>
              {item.badge > 999 ? '999+' : item.badge}
            </span>
          )}
        </div>
      )}
    </NavLink>
  )

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 z-50 h-screen bg-dark-800 border-r border-white/10 flex flex-col transition-all duration-300 ease-in-out',
          'lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          isCollapsed ? 'w-[70px]' : 'w-[260px]'
        )}
      >
        {/* Logo */}
        <div className={cn(
          'flex items-center h-16 border-b border-white/10 flex-shrink-0',
          isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
        )}>
          <div className={cn('flex items-center gap-3', isCollapsed && 'gap-0')}>
            <img src="/logo.png" alt="MaybeArt" className={cn('flex-shrink-0 rounded-xl', isCollapsed ? 'h-10 w-auto' : 'h-12 w-auto')} />
                        {!isCollapsed && (
              <div>
                <p className="text-xs text-gray-500">Admin Panel</p>
              </div>
            )}
          </div>
          {/* Mobile Close Button */}
          <button
            onClick={onClose}
            className={cn('p-1.5 text-gray-400 hover:text-white lg:hidden', isCollapsed && 'hidden')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-2 scrollbar-thin scrollbar-thumb-dark-600">
          <div className="space-y-1">
            {menuItems.map((item) => (
              <NavItem key={item.id} item={item} />
            ))}
          </div>
        </nav>

        {/* Bottom Menu */}
        <div className="border-t border-white/10 p-2 flex-shrink-0">
          <div className="space-y-1">
            {bottomMenuItems.map((item) => (
              <NavItem key={item.id} item={item} />
            ))}
            <button
              onClick={handleLogout}
              title={isCollapsed ? 'Logout' : undefined}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:bg-error/10 hover:text-error transition-all duration-200 w-full group relative',
                isCollapsed && 'justify-center px-2'
              )}
            >
              <LogOut className={cn('w-5 h-5', isCollapsed && 'w-6 h-6')} />
              {!isCollapsed && <span>Logout</span>}
              {/* Tooltip for collapsed state */}
              {isCollapsed && (
                <div className="absolute left-full ml-2 px-3 py-2 bg-dark-700 text-white text-sm rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 whitespace-nowrap z-50 shadow-lg border border-white/10">
                  Logout
                </div>
              )}
            </button>
          </div>
        </div>

        {/* Collapse Toggle Button */}
        <button
          onClick={onToggleCollapse}
          className="hidden lg:flex absolute -right-3 top-20 w-6 h-6 bg-dark-700 border border-white/10 rounded-full items-center justify-center text-gray-400 hover:text-white hover:bg-dark-600 transition-all duration-200 shadow-lg"
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </aside>
    </>
  )
}

export default Sidebar
