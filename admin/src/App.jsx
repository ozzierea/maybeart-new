import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'

// Auth Pages
import Login from './pages/auth/Login'

// Main Pages
import Dashboard from './pages/Dashboard'
import NFTList from './pages/nfts/NFTList'
import NFTDetail from './pages/nfts/NFTDetail'
import UserList from './pages/users/UserList'
import UserDetail from './pages/users/UserDetail'
import OrderList from './pages/orders/OrderList'
import OrderDetail from './pages/orders/OrderDetail'
import GrantList from './pages/grants/GrantList'
import GrantDetail from './pages/grants/GrantDetail'
import AuctionList from './pages/auctions/AuctionList'
import AuctionDetail from './pages/auctions/AuctionDetail'
import TransactionList from './pages/transactions/TransactionList'
import TransactionDetail from './pages/transactions/TransactionDetail'
import Wallets from './pages/Wallets'
import Settings from './pages/Settings'

// Layout Components
import AdminLayout from './components/layout/AdminLayout'
import AuthLayout from './components/layout/AuthLayout'

// Protected Route Component
import { useAuth } from './hooks/useAuth'

// Loading Spinner Component
const LoadingScreen = () => (
  <div className="min-h-screen bg-dark-900 flex items-center justify-center">
    <div className="flex flex-col items-center gap-4">
      <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      <p className="text-gray-400 text-sm">Loading...</p>
    </div>
  </div>
)

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth()

  // Show loading screen while checking authentication
  if (isLoading) {
    return <LoadingScreen />
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return children
}

const PublicRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth()

  // Show loading screen while checking authentication
  if (isLoading) {
    return <LoadingScreen />
  }

  // Redirect to dashboard if already authenticated
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}

// Dashboard wrapper that provides welcome message from auth context
const DashboardWrapper = () => {
  const { user } = useAuth()
  return (
    <AdminLayout
      title="Dashboard"
      welcomeMessage={`Welcome Back, ${user?.name || 'Admin'}!`}
      welcomeSubtext="Here's what's happening with your platform today."
    >
      <Dashboard />
    </AdminLayout>
  )
}

function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public Routes */}
        <Route
          path="/login"
          element={
            <PublicRoute>
              <AuthLayout>
                <Login />
              </AuthLayout>
            </PublicRoute>
          }
        />

        {/* Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardWrapper />
            </ProtectedRoute>
          }
        />
        <Route
          path="/nfts"
          element={
            <ProtectedRoute>
              <AdminLayout title="NFT Management">
                <NFTList />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/nfts/:id"
          element={
            <ProtectedRoute>
              <AdminLayout title="NFT Details">
                <NFTDetail />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/users"
          element={
            <ProtectedRoute>
              <AdminLayout title="User Management">
                <UserList />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/users/:id"
          element={
            <ProtectedRoute>
              <AdminLayout title="User Details">
                <UserDetail />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <AdminLayout title="Order Management">
                <OrderList />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders/:id"
          element={
            <ProtectedRoute>
              <AdminLayout title="Order Details">
                <OrderDetail />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/grants"
          element={
            <ProtectedRoute>
              <AdminLayout title="Grant Management">
                <GrantList />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/grants/:id"
          element={
            <ProtectedRoute>
              <AdminLayout title="Grant Details">
                <GrantDetail />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/auctions"
          element={
            <ProtectedRoute>
              <AdminLayout title="Auction Management">
                <AuctionList />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/auctions/:id"
          element={
            <ProtectedRoute>
              <AdminLayout title="Auction Details">
                <AuctionDetail />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/transactions"
          element={
            <ProtectedRoute>
              <AdminLayout title="Transactions">
                <TransactionList />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/transactions/:id"
          element={
            <ProtectedRoute>
              <AdminLayout title="Transaction Details">
                <TransactionDetail />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/wallets"
          element={
            <ProtectedRoute>
              <AdminLayout title="Wallet">
                <Wallets />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <AdminLayout title="Settings">
                <Settings />
              </AdminLayout>
            </ProtectedRoute>
          }
        />

        {/* Redirect analytics to dashboard (removed) */}
        <Route path="/analytics" element={<Navigate to="/dashboard" replace />} />

        {/* Redirect root to dashboard or login */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* 404 - Redirect to dashboard */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthProvider>
  )
}

export default App
