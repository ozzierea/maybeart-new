import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Menu,
  Search,
  ChevronDown,
  Settings,
  LogOut,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { cn } from '../../utils/helpers'

// Pages where search bar should NOT be shown (includes detail pages with IDs)
const HIDE_SEARCH_PAGES = ['/dashboard', '/settings', '/wallets']

// Check if a path is a detail page (contains an ID segment)
const isDetailPage = (path) => {
  const segments = path.split('/')
  // Detail pages have format like /nfts/:id, /users/:id etc (3+ segments)
  return segments.length >= 3 && segments[2] && segments[2].length > 0
}

// Search placeholder per page
const SEARCH_PLACEHOLDERS = {
  '/nfts': 'Search NFTs by title, creator, category...',
  '/users': 'Search users by name, wallet address...',
  '/orders': 'Search orders by order number, buyer, seller...',
  '/disputes': 'Search disputes by ID, order, buyer, seller...',
  '/grants': 'Search grants by title, description...',
  '/auctions': 'Search auctions by title, creator...',
  '/transactions': 'Search transactions by ID, wallet...',
}

// Dynamic subtitles for each section
const PAGE_SUBTITLES = {
  '/nfts': 'Browse, manage and moderate all NFTs on the platform',
  '/users': 'Manage user accounts, roles and permissions',
  '/orders': 'Track and manage all platform orders and payments',
  '/disputes': 'Review and resolve buyer-seller disputes',
  '/grants': 'Manage artist funding programs and applications',
  '/auctions': 'Monitor and manage all live and past auctions',
  '/transactions': 'View all platform transactions and payments',
  '/wallets': 'Monitor and manage platform wallet balances',
  '/settings': 'Configure your admin account settings',
}

const Header = ({ title, onMenuClick, welcomeMessage, welcomeSubtext }) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const profileRef = useRef(null)

  // Determine if search bar should be shown
  const currentPath = location.pathname
  const showSearch = !HIDE_SEARCH_PAGES.some(p => currentPath.startsWith(p)) && !isDetailPage(currentPath)

  // Get dynamic subtitle for current page
  const getSubtitle = () => {
    for (const [path, subtitle] of Object.entries(PAGE_SUBTITLES)) {
      if (currentPath === path) return subtitle
    }
    return null
  }

  // Get appropriate placeholder
  const getPlaceholder = () => {
    for (const [path, placeholder] of Object.entries(SEARCH_PLACEHOLDERS)) {
      if (currentPath.startsWith(path)) return placeholder
    }
    return 'Search...'
  }

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="h-16 bg-dark-800/80 backdrop-blur-xl border-b border-white/10 sticky top-0 z-30">
      <div className="h-full px-6 flex items-center justify-between gap-4">
        {/* Left Side */}
        <div className="flex items-center gap-4 min-w-0">
          {/* Mobile Menu Button */}
          <button
            onClick={onMenuClick}
            className="p-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg lg:hidden flex-shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Welcome Message or Page Title */}
          {welcomeMessage ? (
            <div className="min-w-0">
              <h1 className="text-lg font-semibold text-white truncate">{welcomeMessage}</h1>
              {welcomeSubtext && (
                <p className="text-xs text-gray-400 truncate">{welcomeSubtext}</p>
              )}
            </div>
          ) : (
            <div className="min-w-0">
              <h1 className="text-xl font-semibold text-white truncate">{title}</h1>
              {getSubtitle() && (
                <p className="text-xs text-gray-400 truncate mt-0.5">{getSubtitle()}</p>
              )}
            </div>
          )}
        </div>

        {/* Center - Search (Desktop) - Only on applicable pages */}
        {showSearch && (
          <div className="hidden md:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder={getPlaceholder()}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-dark-700 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-primary transition-colors"
              />
            </div>
          </div>
        )}

        {/* Right Side */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-3 p-2 hover:bg-white/5 rounded-lg transition-colors"
            >
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-semibold">
                  {user?.name?.charAt(0) || 'A'}
                </span>
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-sm font-medium text-white">{user?.name || 'Admin'}</p>
                <p className="text-xs text-gray-400">{user?.email || 'Admin'}</p>
              </div>
              <ChevronDown className="w-4 h-4 text-gray-400 hidden sm:block" />
            </button>

            {/* Profile Menu */}
            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-dark-700 border border-white/10 rounded-xl shadow-xl overflow-hidden animate-fade-in">
                <div className="px-4 py-3 border-b border-white/10">
                  <p className="text-sm font-medium text-white">{user?.name}</p>
                  <p className="text-xs text-gray-400">{user?.email}</p>
                </div>
                <div className="py-1">
                  <button
                    onClick={() => {
                      setShowProfileMenu(false)
                      navigate('/settings')
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-300 hover:bg-white/5 hover:text-white"
                  >
                    <Settings className="w-4 h-4" />
                    Settings
                  </button>
                </div>
                <div className="border-t border-white/10 py-1">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-error hover:bg-error/10"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header
